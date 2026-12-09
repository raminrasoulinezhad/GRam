import { getStore } from '@netlify/blobs';
import { deliverWalk } from './deliverCues.mjs';

const STORE = 'walk-cues';
const BUDGET_MS = 12 * 60 * 1000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function siteUrl() {
  return process.env.URL || process.env.DEPLOY_PRIME_URL || '';
}

async function chain(id) {
  const url = siteUrl();
  if (!url) return;
  await fetch(`${url}/.netlify/functions/walk-schedule-background`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id }),
  });
}

/**
 * Waits out the walk and sends each row when its minute arrives.
 *
 * One invocation can stay up for about fifteen minutes. A longer walk continues in a fresh
 * invocation, reading the same saved rows, so finishing the walk still cancels the rest.
 */
export default async (req) => {
  let body;
  try {
    body = await req.json();
  } catch {
    return;
  }
  const id = typeof body.id === 'string' ? body.id : '';
  if (!/^[a-f0-9]{32}$/.test(id)) return;

  const store = getStore({ name: STORE, consistency: 'strong' });
  const started = Date.now();
  while (Date.now() - started < BUDGET_MS) {
    const state = await store.get(id, { type: 'json' });
    if (!state || !Array.isArray(state.cues)) return;
    const now = Date.now();
    const next = state.cues.filter((cue) => !cue.sent).sort((a, b) => a.at - b.at)[0];
    // Finished or cancelled: nothing of this walk is kept. A row due right now still goes first.
    if (!next || (state.cancelled && next.at > now + 15000)) {
      await store.delete(id);
      return;
    }
    if (next.at <= now + 1000) {
      await deliverWalk(store, id);
      await sleep(1000);
      continue;
    }
    const until = next.at - Date.now();
    const room = BUDGET_MS - (Date.now() - started);
    if (until > room) {
      await sleep(Math.max(0, room - 1000));
      await chain(id);
      return;
    }
    await sleep(Math.min(Math.max(until, 0), 15000));
  }
  const state = await store.get(id, { type: 'json' });
  if (state && !state.cancelled && state.cues?.some((cue) => !cue.sent)) await chain(id);
};
