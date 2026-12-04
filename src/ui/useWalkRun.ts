import { useEffect, useRef, useState } from 'react';
import { cueFor, WALK_DONE_CUE } from '@/lib/walk';
import { postWalkCue } from '@/lib/walkCue';
import { useWakeLock } from '@/lib/wakeLock';
import { useStore } from '@/store/useStore';

/**
 * Keeps the walk's clock alive until the walk is over, whichever screen is open.
 *
 * The cues have to outlive the run screen. Leaving it to check a message, or locking the
 * phone and coming back, must still land on the part the overall time says you are in, and
 * must still announce that part. The screen is held awake for the same reason a plank is:
 * a locked phone suspends the page, and a notification promised for ten minutes later does
 * not arrive.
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
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);

  useEffect(() => {
    if (!active) {
      cued.current = null;
      startedAt.current = null;
      return;
    }
    if (startedAt.current !== active.startedAt) {
      startedAt.current = active.startedAt;
      cued.current = null;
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
