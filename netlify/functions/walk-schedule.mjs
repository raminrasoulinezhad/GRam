import { getStore } from '@netlify/blobs';

const STORE = 'walk-cues';
// Longer than any walk the editor can build, and well inside QStash's 7-day limit.
const MAX_AHEAD_MS = 6 * 60 * 60 * 1000;
// Apple refuses push bodies over 4 KB. Base64url makes 4 KB about 5.5 K characters.
const MAX_PAYLOAD_CHARS = 5600;

function siteUrl() {
  return process.env.URL || process.env.DEPLOY_PRIME_URL || '';
}

function validCue(cue, now) {
  return (
    cue &&
    typeof cue.at === 'number' &&
    cue.at > now - 60_000 &&
    cue.at < now + MAX_AHEAD_MS &&
    typeof cue.tag === 'string' &&
    cue.tag.length <= 40 &&
    typeof cue.payload === 'string' &&
    cue.payload.length <= MAX_PAYLOAD_CHARS &&
    /^[A-Za-z0-9_-]+$/.test(cue.payload)
  );
}

/**
 * Hands one row to QStash, which calls walk-deliver at the row's second. Nothing on Netlify
 * stays awake in between, so a walk costs a few seconds of function time, not its length.
 */
async function publish(id, cue) {
  const base = process.env.QSTASH_URL || 'https://qstash.upstash.io';
  let res;
  try {
    res = await fetch(`${base}/v2/publish/${siteUrl()}/.netlify/functions/walk-deliver`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${process.env.QSTASH_TOKEN}`,
        'content-type': 'application/json',
        // Seconds, rounded up: a row may be up to a second late, never early.
        'upstash-not-before': String(Math.ceil(cue.at / 1000)),
        // Each attempt counts against the free plan's daily messages; one retry is plenty.
        'upstash-retries': '1',
      },
      body: JSON.stringify({ id, tag: cue.tag }),
    });
  } catch {
    // Never the error's own text: fetch puts the URL in it, and a misfiled secret would ride out.
    throw new Error('Could not reach QStash at QSTASH_URL');
  }
  if (!res.ok) throw new Error(`QStash answered ${res.status}: ${(await res.text().catch(() => '')).slice(0, 300)}`);
}

/**
 * Accepts a walk and schedules each row with QStash.
 *
 * What arrives is the phone's push address and, for each row, a time and a message the phone
 * already encrypted to itself. The site never gets the keys, so it cannot read the rows.
 * Each walk has its own random id: walks from different people run side by side.
 *
 * It answers for real: a missing key or token, or a QStash failure, reaches the walk screen as
 * a "Background alerts are off" warning instead of rows that silently never come.
 */
export default async (req) => {
  if (req.method !== 'POST') return new Response('method', { status: 405 });
  let body;
  try {
    body = await req.json();
  } catch {
    return new Response('bad', { status: 400 });
  }
  const id = typeof body.id === 'string' && /^[a-f0-9]{32}$/.test(body.id) ? body.id : '';
  if (!id) return new Response('bad', { status: 400 });

  // Strong: walk-deliver must see a cancel made seconds earlier. Eventual reads lag up to a minute.
  const store = getStore({ name: STORE, consistency: 'strong' });
  if (body.cancel === true) {
    const current = await store.get(id, { type: 'json' });
    if (current) await store.setJSON(id, { ...current, cancelled: true, cancelledAt: Date.now() });
    return new Response('cancelled');
  }

  // Names what is missing, never a value: the walk screen shows this text to help set it up.
  const missing = [
    !process.env.WALK_VAPID_PRIVATE_KEY && 'WALK_VAPID_PRIVATE_KEY',
    !process.env.QSTASH_TOKEN && 'QSTASH_TOKEN',
    !siteUrl() && 'URL',
  ].filter(Boolean);
  // Checked by shape only, and never echoed: a token pasted here by mistake must not leak.
  if (process.env.QSTASH_URL && !/^https:\/\/[a-z0-9.-]+\/?$/.test(process.env.QSTASH_URL)) {
    missing.push('QSTASH_URL (not an https://…upstash.io address)');
  }
  if (missing.length > 0) {
    return new Response(`Missing in Netlify: ${missing.join(', ')}`, { status: 503 });
  }
  let endpoint = '';
  try {
    const url = new URL(body.endpoint);
    if (url.protocol === 'https:') endpoint = url.href;
  } catch {
    endpoint = '';
  }
  const now = Date.now();
  const cues = Array.isArray(body.cues) ? body.cues : null;
  if (!endpoint || !cues || cues.length === 0 || cues.length > 64 || !cues.every((cue) => validCue(cue, now))) {
    return new Response('bad', { status: 400 });
  }
  const clean = cues.map(({ at, tag, payload }) => ({ at, tag, payload }));

  // onlyIfNew: an id is used once, so nobody can overwrite someone else's walk with their own.
  const { modified } = await store.setJSON(id, { endpoint, cues: clean, cancelled: false }, { onlyIfNew: true });
  if (!modified) return new Response('taken', { status: 409 });

  try {
    await Promise.all(clean.map((cue) => publish(id, cue)));
  } catch (error) {
    // Some rows may be queued already; marking the walk cancelled makes walk-deliver drop them.
    await store.setJSON(id, { endpoint, cues: clean, cancelled: true, cancelledAt: 0 });
    const reason = error instanceof Error ? error.message : String(error);
    console.error('walk-schedule:', reason);
    return new Response(reason, { status: 502 });
  }
  return new Response('ok');
};
