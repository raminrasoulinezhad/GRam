import type { WalkPart } from '@/store/types';
import { walkCuePlan } from './walk';

/**
 * Public half of the key the site uses to send a walk cue.
 * The private half lives only in the host's environment, never in the app.
 */
export const WALK_VAPID_PUBLIC_KEY =
  'BIUVH7FZPOojlu2Het618UdUDvbOC0bqwqwBzIkosyZiwZWFuVKp6VBAo-0E7fHpx0v44Z57IH7psqqqlpGiT54';

export type ScheduledCue = { at: number; body: string; tag: string };

/**
 * Rows the phone still has to hear.
 *
 * The row that is due as the user taps Start is shown by the page, because the app is in front.
 * Everything later is sent by the site: a frozen page cannot create a banner.
 */
export function futureWalkCues(
  parts: readonly WalkPart[],
  startedAt: number,
  now = Date.now(),
): ScheduledCue[] {
  return walkCuePlan(parts, startedAt)
    .map((cue, index) => ({ at: cue.at, body: cue.body, tag: `gram-walk-${index}` }))
    .filter((cue) => cue.at > now + 3000)
    .slice(0, 64);
}

type WalkSubscription = {
  endpoint?: string;
  keys?: { p256dh?: string; auth?: string };
  toJSON?: () => WalkSubscription;
};

type PushManagerLike = {
  subscribe: (options: {
    userVisibleOnly: boolean;
    applicationServerKey: ArrayBuffer;
  }) => Promise<WalkSubscription>;
};

type PushReg = {
  pushManager?: PushManagerLike;
};

let registration: PushReg | null = null;
let armed = false;

function watchRegistration(): void {
  try {
    const ready = globalThis.navigator?.serviceWorker?.ready;
    if (!ready || typeof ready.then !== 'function') return;
    void ready
      .then((reg) => {
        registration = reg as PushReg;
      })
      .catch(() => undefined);
  } catch {
    registration = null;
  }
}

if (typeof process === 'undefined' || process.env.NODE_ENV !== 'test') watchRegistration();

function urlBase64ToBytes(value: string): Uint8Array {
  const pad = '='.repeat((4 - (value.length % 4)) % 4);
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const raw = globalThis.atob(padded);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** True once the site accepted this walk's later rows. The page then stays quiet about them. */
export function walkPushArmed(): boolean {
  return armed;
}

/**
 * Starts the push subscription inside the tap that starts the walk.
 *
 * iOS only allows this from a user gesture, and only in the installed app. Called before any
 * await so the gesture is still the one the phone is willing to trust.
 */
export function prepareWalkPush(): Promise<WalkSubscription | null> {
  try {
    const Notify = (globalThis as { Notification?: { permission: string; requestPermission?: () => Promise<string> } })
      .Notification;
    if (!Notify || Notify.permission === 'denied') return Promise.resolve(null);
    const subscribe = (): Promise<WalkSubscription | null> => {
      const key = urlBase64ToBytes(WALK_VAPID_PUBLIC_KEY);
      const applicationServerKey = key.buffer.slice(key.byteOffset, key.byteOffset + key.byteLength) as ArrayBuffer;
      const once = (manager: PushManagerLike | undefined): Promise<WalkSubscription | null> => {
        if (!manager) return Promise.resolve(null);
        // Called in this turn, before any await. iOS rejects the call otherwise, and then
        // no later row can be delivered once the app is frozen.
        return manager.subscribe({ userVisibleOnly: true, applicationServerKey }).catch(() => null);
      };
      const direct = (globalThis as { pushManager?: PushManagerLike }).pushManager;
      if (direct?.subscribe) return once(direct);
      if (registration?.pushManager) return once(registration.pushManager);
      const ready = globalThis.navigator?.serviceWorker?.ready;
      if (!ready || typeof ready.then !== 'function') return Promise.resolve(null);
      return ready
        .then((reg) => {
          registration = reg as PushReg;
          return once(registration?.pushManager);
        })
        .catch(() => null);
    };
    if (Notify.permission === 'granted') return subscribe();
    if (typeof Notify.requestPermission !== 'function') return Promise.resolve(null);
    return Promise.resolve(Notify.requestPermission())
      .then((permission) => (permission === 'granted' ? subscribe() : null))
      .catch(() => null);
  } catch {
    return Promise.resolve(null);
  }
}

/** Hands the phone's subscription and the remaining rows to the site. */
export async function publishWalkPush(
  subscription: WalkSubscription,
  parts: readonly WalkPart[],
  startedAt: number,
): Promise<boolean> {
  const json = subscription.toJSON ? subscription.toJSON() : subscription;
  if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) {
    armed = false;
    return false;
  }
  try {
    const response = await fetch('/.netlify/functions/walk-schedule', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: String(startedAt),
        subscription: { endpoint: json.endpoint, keys: json.keys },
        cues: futureWalkCues(parts, startedAt),
      }),
    });
    armed = response.ok;
    return armed;
  } catch {
    armed = false;
    return false;
  }
}

/** Drops rows that have not been sent yet. A row that is due right now is still delivered. */
export function cancelWalkPush(startedAt: number): void {
  armed = false;
  void fetch('/.netlify/functions/walk-schedule', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ cancel: true, id: String(startedAt) }),
  }).catch(() => undefined);
}
