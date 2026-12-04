import { beep, primeBeep, type BeepKind } from './beep';

/**
 * The buzz the notification itself carries, so the phone vibrates when another app is in
 * front. A page calling Vibration.vibrate is suspended with the page; the notification is
 * delivered by the OS.
 */
const NOTE_VIBRATE = [90, 60, 90];

/**
 * Quiet loop that keeps this page from being frozen when the user switches apps.
 *
 * A hidden page's timers stop, which is why a walk used to go silent the moment something
 * else was on screen. There is no shipped way to schedule a local notification for later
 * without a server. What does keep working is a page the OS still considers to be playing
 * audio: its clock keeps running, and it can raise the notification — sound and vibration —
 * at the minute the treadmill should change.
 *
 * shortcut: iOS can still suspend a home-screen app despite the loop. Nothing client-side
 * schedules a notification after that. Replace this when a browser can.
 */
let alive: { audio: HTMLAudioElement; url: string } | null = null;
const ticks = new Set<() => void>();

/** Fires while the keep-alive audio is playing, which is the clock that still runs in the background. */
export function onWalkTick(tick: () => void): () => void {
  ticks.add(tick);
  return () => {
    ticks.delete(tick);
  };
}

export function holdWalkAlive(): void {
  if (alive) {
    void alive.audio.play().catch(() => undefined);
    return;
  }
  if (typeof Audio !== 'function') return;
  try {
    primeBeep();
    const url = quietNoiseUrl();
    const audio = new Audio(url);
    audio.loop = true;
    // Loud enough that the OS counts it as playback, quiet enough not to hear on a treadmill.
    audio.volume = 0.02;
    audio.ontimeupdate = () => {
      for (const tick of ticks) tick();
    };
    void audio.play().catch(() => undefined);
    alive = { audio, url };
  } catch {
    alive = null;
  }
}

export function releaseWalkAlive(): void {
  if (!alive) return;
  try {
    alive.audio.pause();
    URL.revokeObjectURL(alive.url);
  } catch {
    // Already stopped.
  }
  alive = null;
}

/**
 * Tells the phone, out loud and in the shade, what to set the treadmill to.
 *
 * The service worker notification is what shows when this app is not the one on screen.
 * `new Notification` is dropped in that case. The vibrate pattern rides on the notification
 * because the page's own motor call does not run in the background.
 */
export function postWalkCue(body: string, kind: BeepKind): void {
  beep(kind);
  void showWalkNotification(body);
}

/** Asks once, from the tap that starts the walk. A refusal leaves the on-screen cue in place. */
export function askWalkNotifications(): void {
  const Notify = notificationCtor();
  if (Notify === null || Notify.permission !== 'default') return;
  void Notify.requestPermission().catch(() => undefined);
}

async function showWalkNotification(body: string): Promise<void> {
  const Notify = notificationCtor();
  if (Notify === null || Notify.permission !== 'granted') return;
  const options = {
    body,
    tag: 'gram-walk',
    vibrate: NOTE_VIBRATE,
    // Re-alert a notification that already has this tag, or the second part is silent.
    renotify: true,
  } as NotificationOptions;
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    if (reg) {
      await reg.showNotification('Weird walking', options);
      return;
    }
  } catch {
    // Some browsers reject the vibrate field. Try once more without it.
    try {
      const reg = await navigator.serviceWorker?.getRegistration?.();
      if (reg) {
        await reg.showNotification('Weird walking', {
          body,
          tag: 'gram-walk',
          renotify: true,
        } as NotificationOptions);
        return;
      }
    } catch {
      // Fall through to the page notification.
    }
  }
  try {
    new Notify('Weird walking', { body, tag: 'gram-walk' });
  } catch {
    // The on-screen line still says the same thing.
  }
}

function notificationCtor(): (typeof Notification) | null {
  const ctor = (globalThis as { Notification?: typeof Notification }).Notification;
  return typeof ctor === 'function' ? ctor : null;
}

/** One second of near-silent noise, so the audio session is real without a hiss. */
function quietNoiseUrl(): string {
  const rate = 8000;
  const samples = rate;
  const bytes = 44 + samples * 2;
  const buffer = new ArrayBuffer(bytes);
  const view = new DataView(buffer);
  const text = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  text(0, 'RIFF');
  view.setUint32(4, bytes - 8, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, samples * 2, true);
  // A slow wobble at a tiny amplitude. Digital silence is ignored and the page gets frozen.
  for (let i = 0; i < samples; i++) {
    view.setInt16(44 + i * 2, Math.round(Math.sin(i / 80) * 40), true);
  }
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}
