import { getStore } from '@netlify/blobs';

const STORE = 'walk-cues';

function siteUrl() {
  return process.env.URL || process.env.DEPLOY_PRIME_URL || '';
}

/**
 * Accepts a walk and hands the waiting to the background function.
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
  const id = typeof body.id === 'string' && /^\d+$/.test(body.id) ? body.id : '';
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
  const subscription = body.subscription;
  const cues = Array.isArray(body.cues) ? body.cues.slice(0, 64) : null;
  if (!subscription?.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth || !cues) {
    return new Response('bad', { status: 400 });
  }
  const clean = cues.filter(
    (cue) => cue && typeof cue.at === 'number' && typeof cue.body === 'string' && typeof cue.tag === 'string',
  );

  if (body.test === true) {
    // A test from Profile: one row, ten seconds out, sent the same way as a walk row.
    // It must not replace the walk that is running.
    clean.splice(0, clean.length, {
      at: Date.now() + 10_000,
      body: 'Test: background alerts work. Your walk rows will arrive like this.',
      tag: 'gram-walk-test',
    });
    await store.setJSON(id, { subscription, cues: clean, cancelled: false });
  } else {
    const previous = await store.get('current', { type: 'text' });
    if (previous && previous !== id) {
      const old = await store.get(previous, { type: 'json' });
      if (old) await store.setJSON(previous, { ...old, cancelled: true });
    }
    await store.setJSON(id, { subscription, cues: clean, cancelled: false });
    await store.set('current', id);
  }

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
