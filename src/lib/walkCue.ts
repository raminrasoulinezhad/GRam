import { beep, type BeepKind } from './beep';

/**
 * Tells the phone, out loud and in the shade, what to set the treadmill to.
 *
 * The clock that decides *when* lives with the walk, not here. This only delivers one cue.
 * A service worker notification is preferred because `new Notification` is dropped while a
 * home-screen app is in front, which is exactly when the phone is sitting on the console.
 * The beep and the buzz go with it: a gym is loud, and the banner is easy to miss face up.
 */
export function postWalkCue(body: string, kind: BeepKind): void {
  beep(kind);
  const Notify = notificationCtor();
  if (Notify === null || Notify.permission !== 'granted') return;

  const options = { body, tag: 'gram-walk', renotify: true };
  try {
    const registration = navigator.serviceWorker?.getRegistration?.();
    if (registration) {
      void registration
        .then((reg) => {
          if (reg) void reg.showNotification('Weird walking', options);
          else new Notify('Weird walking', options);
        })
        .catch(() => {
          try {
            new Notify('Weird walking', options);
          } catch {
            // The screen still shows the same line.
          }
        });
      return;
    }
    new Notify('Weird walking', options);
  } catch {
    // Permission can flip between the check and the call. The beep already went out.
  }
}

/** Asks once, from the tap that starts the walk. A refusal leaves the on-screen cue in place. */
export function askWalkNotifications(): void {
  const Notify = notificationCtor();
  if (Notify === null || Notify.permission !== 'default') return;
  void Notify.requestPermission().catch(() => undefined);
}

function notificationCtor(): (typeof Notification) | null {
  const ctor = (globalThis as { Notification?: typeof Notification }).Notification;
  return typeof ctor === 'function' ? ctor : null;
}
