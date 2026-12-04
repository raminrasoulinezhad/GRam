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

  it('asks the service worker to show it, with a vibration the page itself cannot make', async () => {
    const showNotification = jest.fn().mockResolvedValue(undefined);
    function Notify(this: unknown) {
      return undefined;
    }
    Object.defineProperty(Notify, 'permission', { value: 'granted' });
    Object.defineProperty(Notify, 'requestPermission', { value: jest.fn() });
    globalThis.Notification = Notify as unknown as typeof Notification;
    const nav = globalThis.navigator as Navigator & {
      serviceWorker?: { getRegistration?: () => Promise<{ showNotification: typeof showNotification }> };
    };
    const had = Object.prototype.hasOwnProperty.call(nav, 'serviceWorker');
    const prior = nav.serviceWorker;
    Object.defineProperty(nav, 'serviceWorker', {
      configurable: true,
      value: { getRegistration: () => Promise.resolve({ showNotification }) },
    });

    postWalkCue('0–10 min. Set incline to 0° and speed to 3.0 mph.', 'go');
    await Promise.resolve();
    await Promise.resolve();

    expect(showNotification).toHaveBeenCalledWith(
      'Weird walking',
      expect.objectContaining({
        body: '0–10 min. Set incline to 0° and speed to 3.0 mph.',
        tag: 'gram-walk',
        vibrate: [90, 60, 90],
      }),
    );

    if (had) {
      Object.defineProperty(nav, 'serviceWorker', { configurable: true, value: prior });
    } else {
      delete (nav as { serviceWorker?: unknown }).serviceWorker;
    }
  });
});