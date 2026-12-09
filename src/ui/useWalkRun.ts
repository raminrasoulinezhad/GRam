import { useEffect, useRef, useState } from 'react';
import { cueFor, WALK_DONE_CUE } from '@/lib/walk';
import { postWalkCue } from '@/lib/walkCue';
import { cancelWalkPush, walkPushArmed } from '@/lib/walkPush';
import { useWakeLock } from '@/lib/wakeLock';
import { useStore } from '@/store/useStore';

/**
 * Keeps the walk's clock alive until the walk is over, whichever screen is open.
 *
 * The cues have to outlive the run screen. While GRam is in front each part beeps at its own
 * minute; in the background the site's push delivers it. Opening the app later does not replay
 * the ones that already passed: the start time is what the clock continues from.
 */
export function useWalkRun(): void {
  const active = useStore((s) => s.activeWalk);
  const finishWalk = useStore((s) => s.finishWalk);
  useWakeLock(active !== null);

  const [now, setNow] = useState(() => Date.now());
  const cued = useRef<number | null>(null);
  const startedAt = useRef<number | null>(null);
  const posting = useRef(false);
  const tries = useRef(0);
  const triedIndex = useRef<number | null>(null);

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);

  useEffect(() => {
    if (!active) {
      const id = startedAt.current;
      cued.current = null;
      startedAt.current = null;
      posting.current = false;
      tries.current = 0;
      triedIndex.current = null;
      if (id !== null) cancelWalkPush();
      return;
    }
    if (startedAt.current !== active.startedAt) {
      startedAt.current = active.startedAt;
      cued.current = null;
    }
    const elapsed = Math.max(0, Math.floor((Date.now() - active.startedAt) / 1000));
    const cue = cueFor(active.parts, elapsed, cued.current);
    if (!cue || posting.current) return;
    if (cue.kind === 'quiet') {
      cued.current = cue.index;
      finishWalk();
      return;
    }
    if (triedIndex.current !== cue.index) {
      triedIndex.current = cue.index;
      tries.current = 0;
    }
    // A few tries covers a phone that was busy. Asking every second is what made it refuse
    // every notification after the first.
    if (tries.current >= 3) return;
    tries.current += 1;
    const body = cue.kind === 'done' ? WALK_DONE_CUE : cue.body;
    const kind = cue.kind === 'done' ? 'done' : 'go';
    const tag = `gram-walk-${cue.index}`;
    // The site is already going to deliver this row. A second banner from the page is what
    // made the phone refuse the ones after it.
    if (walkPushArmed() && elapsed > 3) {
      cued.current = cue.index;
      const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
      if (!hidden) void postWalkCue(body, kind, { soundOnly: true, tag });
      if (cue.kind === 'done') finishWalk();
      return;
    }
    posting.current = true;
    const sent = postWalkCue(body, kind, { tag });
    void Promise.resolve(sent).then((ok) => {
      posting.current = false;
      if (ok === false) return;
      cued.current = cue.index;
      if (cue.kind === 'done') finishWalk();
    });
  }, [active, now, finishWalk]);
}
