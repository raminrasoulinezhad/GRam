import { beep, type BeepKind } from './beep';

/**
 * Cues the phone at the minute the treadmill should change.
 *
 * Asked from the page, a notification waits until GRam is in front again. The service worker
 * is what actually shows it, so the banner appears while another app is open. `soundOnly` is a
 * cue the phone is already going to show on its own; beeping again while GRam is in front is enough.
 */
export async function postWalkCue(
  body: string,
  kind: BeepKind,
  opts?: { soundOnly?: boolean; tag?: string },
): Promise<boolean> {
  const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
  if (!hidden) beep(kind);
  if (opts?.soundOnly) return true;
  return showWalkNotification(body, opts?.tag ?? 'gram-walk');
}

/** Asks once, from the tap that starts the walk. A refusal leaves the on-screen cue in place. */
export function askWalkNotifications(): void {
  const Notify = notificationCtor();
  if (Notify === null || Notify.permission !== 'default') return;
  void Notify.requestPermission().catch(() => undefined);
}

async function showWalkNotification(body: string, tag: string): Promise<boolean> {
  const Notify = notificationCtor();
  if (Notify === null || Notify.permission !== 'granted') return false;
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    // The worker shows it. A second call from the page at the same time is what made the
    // iPhone stop accepting later rows.
    if (reg?.active) return askWorker(reg.active, body, tag);
    if (reg) {
      await reg.showNotification('Weird walking', { body, tag, icon: '/icons/icon-192.png' });
      return true;
    }
  } catch {
    return false;
  }
  try {
    new Notify('Weird walking', { body, tag });
    return true;
  } catch {
    return false;
  }
}

/** The worker replies once the phone has accepted the banner. No reply means it did not. */
function askWorker(worker: ServiceWorker, body: string, tag: string): Promise<boolean> {
  return new Promise((resolve) => {
    let channel: MessageChannel;
    try {
      channel = new MessageChannel();
    } catch {
      resolve(false);
      return;
    }
    const finish = (ok: boolean) => {
      clearTimeout(timer);
      channel.port1.onmessage = null;
      channel.port1.close();
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), 1000);
    if (typeof timer === 'object' && timer !== null && 'unref' in timer) timer.unref();
    channel.port1.onmessage = (event: MessageEvent<{ ok?: boolean }>) => {
      finish(event.data?.ok === true);
    };
    try {
      worker.postMessage({ type: 'gram-walk-cue', body, tag }, [channel.port2]);
    } catch {
      finish(false);
    }
  });
}

function notificationCtor(): (typeof Notification) | null {
  const ctor = (globalThis as { Notification?: typeof Notification }).Notification;
  return typeof ctor === 'function' ? ctor : null;
}
