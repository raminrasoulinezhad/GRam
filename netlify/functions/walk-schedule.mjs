import { getStore } from '@netlify/blobs';

const STORE = 'walk-cues';
// Longer than any walk the editor can build. Rows further out are refused: the sender stays
// awake until the last row, and that time is billed.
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
 * Accepts a walk and hands the waiting to the background function.
 *
 * What arrives is the phone's push address and, for each row, a time and a message the phone
 * already encrypted to itself. The site never gets the keys, so it cannot read the rows.
 * Each walk has its own random id: walks from different people run side by side.
 *
 * The background function answers 202 before it has looked at anything, so the phone would
 * think the rows were scheduled even when the site has no key. This one answers for real.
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

  // Strong: the delivery loop reads back what was just written. Eventual reads lag up to a
  // minute, and a stale read made it skip the row it had just claimed.
  const store = getStore({ name: STORE, consistency: 'strong' });
  if (body.cancel === true) {
    const current = await store.get(id, { type: 'json' });
    if (current) await store.setJSON(id, { ...current, cancelled: true });
    return new Response('cancelled');
  }

  if (!process.env.WALK_VAPID_PRIVATE_KEY) {
    return new Response('unconfigured', { status: 503 });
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

  const url = siteUrl();
  if (url) {
    await fetch(`${url}/.netlify/functions/walk-schedule-background`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id }),
    });
  }
  return new Response('ok');
};
