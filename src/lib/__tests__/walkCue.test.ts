import { postWalkCue } from '@/lib/walkCue';

describe('a walk cue while another app is open', () => {
  const previous = globalThis.Notification;

  afterEach(() => {
    if (previous === undefined) {
      delete (globalThis as { Notification?: unknown }).Notification;
    } else {
      globalThis.Notification = previous;
    }
  });

  it('asks the service worker to show it, so a hidden page does not hold the banner', async () => {
    const postMessage = jest.fn();
    function Notify(this: unknown) {
      return undefined;
    }
    Object.defineProperty(Notify, 'permission', { value: 'granted' });
    Object.defineProperty(Notify, 'requestPermission', { value: jest.fn() });
    globalThis.Notification = Notify as unknown as typeof Notification;
    const nav = globalThis.navigator as Navigator & {
      serviceWorker?: { getRegistration?: () => Promise<{ active: { postMessage: typeof postMessage } }> };
    };
    const had = Object.prototype.hasOwnProperty.call(nav, 'serviceWorker');
    const prior = nav.serviceWorker;
    Object.defineProperty(nav, 'serviceWorker', {
      configurable: true,
      value: { getRegistration: () => Promise.resolve({ active: { postMessage } }) },
    });

    postWalkCue('0–10 min. Set incline to 0° and speed to 3.0 mph.', 'go');
    await Promise.resolve();
    await Promise.resolve();

    expect(postMessage.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        type: 'gram-walk-cue',
        body: '0–10 min. Set incline to 0° and speed to 3.0 mph.',
      }),
    );

    if (had) {
      Object.defineProperty(nav, 'serviceWorker', { configurable: true, value: prior });
    } else {
      delete (nav as { serviceWorker?: unknown }).serviceWorker;
    }
  });
});