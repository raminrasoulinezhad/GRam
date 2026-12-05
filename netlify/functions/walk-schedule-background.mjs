import { getStore } from '@netlify/blobs';
import { sendWalkPush } from './pushSend.mjs';

const STORE = 'walk-cues';
const BUDGET_MS = 12 * 60 * 1000;
const LATE_MS = 2 * 60 * 1000;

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
  if (!/^\d+$/.test(id)) return;

  const store = getStore(STORE);
  const started = Date.now();
  while (Date.now() - started < BUDGET_MS) {
    const state = await store.get(id, { type: 'json' });
    if (!state || !Array.isArray(state.cues)) return;
    const now = Date.now();
    let changed = false;
    for (const cue of state.cues) {
      if (cue.sent) continue;
      if (now - cue.at > LATE_MS) {
        cue.sent = true;
        changed = true;
        continue;
      }
      if (cue.at > now + 1000) continue;
      if (state.cancelled && now - cue.at > 20000) {
        cue.sent = true;
        changed = true;
        continue;
      }
      try {
        const status = await sendWalkPush(state.subscription, cue.body, cue.tag);
        if (status === 404 || status === 410) state.cancelled = true;
        if (status !== 429 && status !== 500 && status !== 503) {
          cue.sent = true;
          changed = true;
        }
      } catch {
        // Tried once this pass. The next slice tries again until the row is too late.
      }
    }
    if (changed) {
      const latest = await store.get(id, { type: 'json' });
      if (latest?.cancelled) state.cancelled = true;
      await store.setJSON(id, state);
    }
    if (state.cancelled) return;
    const next = state.cues.filter((cue) => !cue.sent).sort((a, b) => a.at - b.at)[0];
    if (!next) return;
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
