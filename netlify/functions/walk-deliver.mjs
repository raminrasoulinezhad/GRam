import { getStore } from '@netlify/blobs';
import { sendWalkPush } from './pushSend.mjs';

// QStash runs late under load; a row this stale would only confuse the walker.
const LATE_MS = 2 * 60 * 1000;
// QStash never calls early, so anything well ahead of its row is not QStash.
const EARLY_MS = 5000;

/**
 * Sends one walk row. QStash calls this at the row's second with `{ id, tag }`.
 *
 * Answers 200 to everything except a failed send, so QStash retries only what might succeed.
 * The walk's record is deleted when its last row comes through, sent or not.
 *
 * shortcut: no QStash signature check. A caller would need the walk's random 32-hex id, and the
 * most it could do is send that walk's own row to its own phone at its own minute. Verify
 * `Upstash-Signature` if the endpoint ever does more.
 */
export default async (req) => {
  let body;
  try {
    body = await req.json();
  } catch {
    return new Response('bad', { status: 400 });
  }
  const id = typeof body.id === 'string' && /^[a-f0-9]{32}$/.test(body.id) ? body.id : '';
  if (!id) return new Response('bad', { status: 400 });

  const store = getStore({ name: 'walk-cues', consistency: 'strong' });
  const walk = await store.get(id, { type: 'json' });
  const cue = walk?.cues?.find((c) => c.tag === body.tag);
  if (!cue) return new Response('gone');

  const now = Date.now();
  if (cue.at - now > EARLY_MS) return new Response('early');
  // A finished walk drops later rows, but the row whose minute had just arrived still goes.
  const dropped = walk.cancelled && cue.at > (walk.cancelledAt ?? 0) + 15000;
  if (!dropped && now - cue.at <= LATE_MS) {
    let status = 0;
    try {
      status = await sendWalkPush(walk.endpoint, cue.payload);
    } catch {
      status = 0;
    }
    if (status === 404 || status === 410) {
      // The phone unsubscribed: the rest of this walk has nowhere to go.
      await store.setJSON(id, { ...walk, cancelled: true, cancelledAt: 0 });
    } else if (status < 200 || status >= 300) {
      return new Response('retry', { status: 502 });
    }
  }
  if (cue.at === Math.max(...walk.cues.map((c) => c.at))) await store.delete(id);
  return new Response('ok');
};
