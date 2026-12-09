import { sendWalkPush } from './pushSend.mjs';

const LATE_MS = 2 * 60 * 1000;

/**
 * Sends every row that is due, once.
 *
 * The long wait and the once-a-minute check both call this. The claim is what keeps a row
 * from being sent twice when they overlap.
 */
export async function deliverWalk(store, id) {
  const state = await store.get(id, { type: 'json' });
  if (!state || !Array.isArray(state.cues)) return;
  const now = Date.now();
  const due = [];
  let changed = false;
  for (const cue of state.cues) {
    if (cue.sent) continue;
    if (typeof cue.claim === 'string' && now - Number(cue.claim.split(':')[0]) < 30000) continue;
    if (now - cue.at > LATE_MS) {
      cue.sent = true;
      changed = true;
      continue;
    }
    // A finished walk drops rows that are still in the future. The row whose minute just
    // arrived is the one the phone is waiting for, so a cancel must not eat it.
    if (state.cancelled && cue.at > now + 15000) {
      cue.sent = true;
      changed = true;
      continue;
    }
    if (cue.at > now + 1000) continue;
    cue.claim = `${now}:${Math.random().toString(36).slice(2)}`;
    due.push(cue);
    changed = true;
  }
  if (!changed) return;
  await store.setJSON(id, state);

  const latest = await store.get(id, { type: 'json' });
  if (!latest || !Array.isArray(latest.cues)) return;
  let write = false;
  for (const cue of due) {
    const current = latest.cues.find((item) => item.tag === cue.tag);
    if (!current || current.sent || current.claim !== cue.claim) continue;
    let status = 0;
    try {
      status = await sendWalkPush(latest.subscription, current.body);
    } catch {
      status = 0;
    }
    if (status === 404 || status === 410) {
      latest.cancelled = true;
      current.sent = true;
      write = true;
    } else if (status >= 200 && status < 300) {
      current.sent = true;
      write = true;
    } else {
      current.claim = '';
      write = true;
    }
  }
  if (write) await store.setJSON(id, latest);
}

export async function deliverDueWalks(store) {
  const listed = await store.list();
  const blobs = listed && listed.blobs ? listed.blobs : [];
  for (const blob of blobs) {
    if (!blob || !/^\d+$/.test(blob.key)) continue;
    await deliverWalk(store, blob.key);
  }
}
