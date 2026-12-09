import type { WalkPart } from '@/store/types';
import { base64UrlToBytes, bytesToBase64Url, encryptPushPayload } from './pushCrypto';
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

/**
 * Why the site is not going to deliver this walk's rows, or null when it is (or has not been
 * asked yet). Shown on the walk screen: falling back quietly is how background rows went
 * missing without anyone knowing why.
 */
export type WalkPushProblem = 'unsupported' | 'denied' | 'subscribe' | 'unconfigured' | 'server' | 'network';
let problem: WalkPushProblem | null = null;

let problemDetail = '';

export function walkPushProblem(): WalkPushProblem | null {
  return problem;
}

/** What the site said when it turned the walk down, word for word, for working out why. */
export function walkPushProblemDetail(): string {
  return problem ? problemDetail : '';
}

export const WALK_PUSH_PROBLEM_TEXT: Record<WalkPushProblem, string> = {
  unsupported:
    'This browser cannot get alerts in the background. On iPhone, open GRam from its Home Screen icon (iOS 16.4 or later).',
  denied: 'Notifications are off for GRam. Turn them on in the iPhone Settings app, under Notifications, then GRam.',
  subscribe: 'The phone did not let GRam sign up for background alerts. Finish the walk and start it again.',
  unconfigured: 'The site is missing a setting, so it cannot send alerts.',
  server: 'The site turned the walk down, so alerts only show while GRam is open.',
  network: 'Could not reach the site, so alerts only show while GRam is open.',
};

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
  problem = null;
  return askForSubscription().then((subscription) => {
    if (!subscription && problem === null) problem = 'subscribe';
    return subscription;
  });
}

function askForSubscription(): Promise<WalkSubscription | null> {
  try {
    const Notify = (globalThis as { Notification?: { permission: string; requestPermission?: () => Promise<string> } })
      .Notification;
    if (!Notify) {
      problem = 'unsupported';
      return Promise.resolve(null);
    }
    if (Notify.permission === 'denied') {
      problem = 'denied';
      return Promise.resolve(null);
    }
    const subscribe = (): Promise<WalkSubscription | null> => {
      const key = base64UrlToBytes(WALK_VAPID_PUBLIC_KEY);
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
      if (!ready || typeof ready.then !== 'function') {
        problem = 'unsupported';
        return Promise.resolve(null);
      }
      return ready
        .then((reg) => {
          registration = reg as PushReg;
          return once(registration?.pushManager);
        })
        .catch(() => null);
    };
    if (Notify.permission === 'granted') return subscribe();
    if (typeof Notify.requestPermission !== 'function') {
      problem = 'unsupported';
      return Promise.resolve(null);
    }
    return Promise.resolve(Notify.requestPermission())
      .then((permission) => {
        if (permission === 'granted') return subscribe();
        problem = 'denied';
        return null;
      })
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
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!json.endpoint || !p256dh || !auth) {
    problem = 'subscribe';
    armed = false;
    return false;
  }
  let cues: { at: number; tag: string; payload: string }[];
  try {
    const navigate = `${globalThis.location?.origin ?? ''}/walk-run`;
    cues = await Promise.all(
      futureWalkCues(parts, startedAt).map(async (cue) => ({
        at: cue.at,
        tag: cue.tag,
        payload: bytesToBase64Url(
          await encryptPushPayload(JSON.stringify(walkPushMessage(cue.body, navigate)), p256dh, auth),
        ),
      })),
    );
  } catch {
    problem = 'unsupported';
    armed = false;
    return false;
  }
  // A walk resumed from My week publishes again. The old copy on the site must not send too.
  if (savedWalkPushId()) cancelWalkPush();
  const id = newWalkPushId();
  try {
    // The push address only. The keys stay on the phone, so the site cannot open the rows.
    const response = await fetch('/.netlify/functions/walk-schedule', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id, endpoint: json.endpoint, cues }),
    });
    problem = response.ok ? null : response.status === 503 ? 'unconfigured' : 'server';
    problemDetail = response.ok ? '' : `${response.status}: ${(await response.text().catch(() => '')).slice(0, 400)}`;
    armed = response.ok;
  } catch (error) {
    problem = 'network';
    problemDetail = error instanceof Error ? error.message : String(error);
    armed = false;
  }
  return armed;
}

/**
 * The banner, as iOS 18.4+ shows it straight from the push without waking GRam. No `tag`: a
 * tagged banner replaces the last one silently, which is how the second row used to vanish.
 */
export function walkPushMessage(body: string, navigate: string) {
  return {
    web_push: 8030,
    notification: { title: 'Weird walking', lang: 'en', body, navigate, silent: false },
  };
}

/**
 * A random id for this walk on the site, kept on the phone so Finish can cancel it later, even
 * after a reload. Random rather than the start time, so nobody else can guess it and cancel
 * someone's walk.
 */
const PUSH_ID_KEY = 'gram-walk-push-id';

function newWalkPushId(): string {
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  try {
    globalThis.localStorage?.setItem(PUSH_ID_KEY, id);
  } catch {
    // Private mode: Finish in this launch still has it below.
  }
  lastId = id;
  return id;
}

let lastId: string | null = null;

function savedWalkPushId(): string | null {
  try {
    return globalThis.localStorage?.getItem(PUSH_ID_KEY) ?? lastId;
  } catch {
    return lastId;
  }
}

/** Drops rows that have not been sent yet. A row that is due right now is still delivered. */
export function cancelWalkPush(): void {
  armed = false;
  const id = savedWalkPushId();
  if (!id) return;
  try {
    globalThis.localStorage?.removeItem(PUSH_ID_KEY);
  } catch {
    // Nothing to forget.
  }
  lastId = null;
  void fetch('/.netlify/functions/walk-schedule', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ cancel: true, id }),
  }).catch(() => undefined);
}
