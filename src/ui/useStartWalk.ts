import { router, type Href } from 'expo-router';
import { askWalkNotifications, holdWalkAlive, releaseWalkAlive } from '@/lib/walkCue';
import { walkMinutes } from '@/lib/walk';
import { useStore } from '@/store/useStore';
import { useConfirm } from './confirm';

/**
 * Starts the walk only after the treadmill's own timer is long enough.
 *
 * A walking pad stops when its timer hits zero. If that is shorter than this walk, the belt
 * stops in the middle and the rest of the script is a notification about a machine that has
 * already quit. The confirm is the check. Cancelling leaves the clock unstarted.
 */
export function useStartWalk(): () => Promise<void> {
  const confirm = useConfirm();
  const walk = useStore((s) => s.walk);
  const active = useStore((s) => s.activeWalk);
  const startWalk = useStore((s) => s.startWalk);

  return async () => {
    if (active) {
      // Same tap that brings the walk back. The loop has to start here, in the gesture,
      // or the phone will not keep the page alive once another app is opened.
      holdWalkAlive();
      router.push('/walk-run' as Href);
      return;
    }
    if (!walk || walk.parts.length === 0) return;
    const minutes = walkMinutes(walk.parts);
    // Before the dialog awaits. play() only counts if it happens on the tap itself.
    holdWalkAlive();
    const ok = await confirm({
      title: 'Set the treadmill first',
      message: `This walk is ${minutes} minute${minutes === 1 ? '' : 's'}. Set the walking pad or treadmill timer to at least ${minutes} minute${minutes === 1 ? '' : 's'}, so the belt does not stop in the middle.`,
      confirmLabel: 'The treadmill is set',
      cancelLabel: 'Not yet',
    });
    if (!ok) {
      releaseWalkAlive();
      return;
    }
    askWalkNotifications();
    startWalk();
    router.push('/walk-run' as Href);
  };
}
