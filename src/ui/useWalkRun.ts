import { useEffect, useRef, useState } from 'react';
import { cueFor, WALK_DONE_CUE } from '@/lib/walk';
import { holdWalkAlive, onWalkTick, postWalkCue, releaseWalkAlive } from '@/lib/walkCue';
import { useWakeLock } from '@/lib/wakeLock';
import { useStore } from '@/store/useStore';

/**
 * Keeps the walk's clock alive until the walk is over, whichever screen is open.
 *
 * The cues have to outlive the run screen, and they have to survive another app being open.
 * The page is kept playing a near-silent loop from the tap that started the walk, which is
 * what stops the phone from freezing the clock. Each part then raises a real notification,
 * with its own vibration, whether or not this app is the one on screen.
 */
export function useWalkRun(): void {
  const active = useStore((s) => s.activeWalk);
  const finishWalk = useStore((s) => s.finishWalk);
  useWakeLock(active !== null);

  const [now, setNow] = useState(() => Date.now());
  const cued = useRef<number | null>(null);
  const startedAt = useRef<number | null>(null);

  useEffect(() => {
    if (!active) return;
    // The interval is what a hidden page freezes. The audio tick is what keeps running.
    const stop = onWalkTick(() => setNow(Date.now()));
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      stop();
      clearInterval(id);
    };
  }, [active]);

  useEffect(() => {
    if (!active) {
      cued.current = null;
      startedAt.current = null;
      releaseWalkAlive();
      return;
    }
    if (startedAt.current !== active.startedAt) {
      startedAt.current = active.startedAt;
      cued.current = null;
      // A reload mid-walk has no tap to start the loop from. Browsers that still allow it
      // keep the clock; the rest keep it only while this app is the one on screen.
      holdWalkAlive();
    }
    const elapsed = Math.max(0, Math.floor((Date.now() - active.startedAt) / 1000));
    const cue = cueFor(active.parts, elapsed, cued.current);
    if (!cue) return;
    cued.current = cue.index;
    if (cue.kind === 'quiet') {
      finishWalk();
      return;
    }
    postWalkCue(cue.kind === 'done' ? WALK_DONE_CUE : cue.body, cue.kind === 'done' ? 'done' : 'go');
    if (cue.kind === 'done') finishWalk();
  }, [active, now, finishWalk]);
}
