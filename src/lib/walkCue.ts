import type { WalkPart } from '@/store/types';
import { beep, primeBeep, type BeepKind } from './beep';
import { walkCuePlan } from './walk';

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
 * shortcut: a force-quit ends the loop, and iOS may still suspend a home-screen app. The start
 * time is saved either way. Browsers that can schedule a notification (TimestampTrigger) get the
 * rest of the cues from the OS; the others get them only while this loop is still playing.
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
    audio.setAttribute('playsinline', '');
    // A near-silent file is treated as nothing playing, and the phone then freezes the clock.
    // This tick is the quietest signal that still counts as audio.
    audio.volume = 0.4;
    audio.ontimeupdate = () => {
      for (const tick of ticks) tick();
    };
    // The shade's pause button would stop the clock. The walk is still going, so resume.
    audio.onpause = () => {
      if (alive?.audio === audio) void audio.play().catch(() => undefined);
    };
    document.body?.appendChild(audio);
    claimMediaSession();
    void audio.play().catch(() => undefined);
    alive = { audio, url };
  } catch {
    alive = null;
  }
}

export function releaseWalkAlive(): void {
  if (!alive) return;
  const { audio, url } = alive;
  alive = null;
  try {
    audio.onpause = null;
    audio.pause();
    audio.remove();
    URL.revokeObjectURL(url);
    if (navigator.mediaSession) navigator.mediaSession.playbackState = 'none';
  } catch {
    // Already stopped.
  }
}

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
  opts?: { soundOnly?: boolean },
): Promise<boolean> {
  const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
  if (!hidden) beep(kind);
  if (opts?.soundOnly) return true;
  return showWalkNotification(body);
}

/** Future cues, handed to the OS when the browser can show one at a chosen time. */
let coveredAfter = Number.POSITIVE_INFINITY;

export async function armWalkCues(parts: readonly WalkPart[], startedAt: number): Promise<void> {
  coveredAfter = Number.POSITIVE_INFINITY;
  const Trigger = triggerCtor();
  const Notify = notificationCtor();
  if (!Trigger || !Notify || !('showTrigger' in Notify.prototype) || Notify.permission !== 'granted') {
    return;
  }
  const plan = walkCuePlan(parts, startedAt).filter((c) => c.at > Date.now() + 500);
  if (plan.length === 0) return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    if (!reg) return;
    await Promise.all(
      plan.map((c) =>
        reg.showNotification('Weird walking', {
          body: c.body,
          tag: `gram-walk-${c.at}`,
          vibrate: NOTE_VIBRATE,
          showTrigger: new Trigger(c.at),
        } as NotificationOptions),
      ),
    );
    coveredAfter = plan[0].at;
  } catch {
    coveredAfter = Number.POSITIVE_INFINITY;
  }
}

export function cueCoveredByOs(
  parts: readonly WalkPart[],
  startedAt: number,
  index: number,
): boolean {
  const cue = walkCuePlan(parts, startedAt)[index];
  return cue !== undefined && cue.at >= coveredAfter;
}

export async function cancelWalkCues(): Promise<void> {
  coveredAfter = Number.POSITIVE_INFINITY;
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    const list = await reg?.getNotifications({ includeTriggered: true } as NotificationOptions);
    list?.forEach((note) => {
      if (note.tag.startsWith('gram-walk')) note.close();
    });
  } catch {
    // Nothing scheduled, or this browser has no notification list.
  }
}

/** Asks once, from the tap that starts the walk. A refusal leaves the on-screen cue in place. */
export function askWalkNotifications(): void {
  const Notify = notificationCtor();
  if (Notify === null || Notify.permission !== 'default') return;
  void Notify.requestPermission().catch(() => undefined);
}

async function showWalkNotification(body: string): Promise<boolean> {
  const Notify = notificationCtor();
  if (Notify === null || Notify.permission !== 'granted') return false;
  const tag = `gram-walk-${Date.now()}`;
  const plain = { body, tag, icon: '/icons/icon-192.png' };
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    // Pull the worker that knows how to show a banner. An old one ignores the message.
    void reg?.update?.();
    if (reg?.active) {
      const shown = await askWorker(reg.active, body, tag);
      if (shown) return true;
    }
    if (reg) {
      try {
        await reg.showNotification('Weird walking', plain);
      } catch {
        await reg.showNotification('Weird walking', { body, tag });
      }
      return true;
    }
  } catch {
    // The page notification below only appears while GRam is the app in front.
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

function triggerCtor(): (new (timestamp: number) => unknown) | null {
  const ctor = (globalThis as { TimestampTrigger?: new (timestamp: number) => unknown }).TimestampTrigger;
  return typeof ctor === 'function' ? ctor : null;
}

function claimMediaSession(): void {
  const session = navigator.mediaSession;
  if (!session) return;
  try {
    session.metadata = new MediaMetadata({ title: 'Weird walking', artist: 'GRam' });
    session.playbackState = 'playing';
  } catch {
    // The audio still plays without a shade entry.
  }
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
  // One short tick per second. The rest is quiet; a fully quiet file does not keep the page awake.
  const tick = Math.floor(rate * 0.04);
  for (let i = 0; i < tick; i++) {
    view.setInt16(44 + i * 2, Math.round(Math.sin(i / 8) * 7000), true);
  }
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}
