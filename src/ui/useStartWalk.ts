import { router, type Href } from 'expo-router';
import { askWalkNotifications, holdWalkAlive, releaseWalkAlive } from '@/lib/walkCue';
import { prepareWalkPush, publishWalkPush } from '@/lib/walkPush';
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
      // Same tap that brings the walk back. The loop and the push subscription both have
      // to start here, in the gesture, or the phone will not deliver a later row.
      holdWalkAlive();
      const live = active;
      void prepareWalkPush().then((subscription) => {
        if (subscription) return publishWalkPush(subscription, live.parts, live.startedAt);
      });
      router.push('/walk-run' as Href);
      return;
    }
    if (!walk || walk.parts.length === 0) return;
    const minutes = walkMinutes(walk.parts);
    // Before the dialog awaits. play() and subscribe() only count if they happen on the tap itself.
    holdWalkAlive();
    const pushReady = prepareWalkPush();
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
    const started = useStore.getState().activeWalk;
    router.push('/walk-run' as Href);
    if (started) {
      void pushReady.then((subscription) => {
        if (subscription) return publishWalkPush(subscription, started.parts, started.startedAt);
      });
    }
  };
}
