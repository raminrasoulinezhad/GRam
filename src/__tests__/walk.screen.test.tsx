import { fireEvent, screen } from '@testing-library/react-native';
import { cancelDialog, confirmDialog, renderScreen } from '@/test-utils';
import { useStore } from '@/store/useStore';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };

jest.mock('expo-router', () => ({
  router: mockRouter,
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({}),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const PlansScreen = require('../../app/(tabs)/index').default;
// eslint-disable-next-line @typescript-eslint/no-var-requires
const WalkEditor = require('../../app/walk').default;

const store = () => useStore.getState();

beforeEach(() => {
  jest.clearAllMocks();
  store().resetAll();
});

describe('Weird walking on My week', () => {
  it('stays off the week until it is added, then sits there with a start', async () => {
    await renderScreen(<PlansScreen />);
    expect(screen.queryByText('Weird walking')).toBeNull();
    await fireEvent.press(screen.getByTestId('add-to-week'));
    await fireEvent.press(screen.getByTestId('add-walk-button'));
    expect(store().walk?.parts).toHaveLength(1);
    expect(mockRouter.push).toHaveBeenCalledWith('/walk');
  });

  it('asks for the treadmill timer before the clock starts, and waits if you decline', async () => {
    store().addWalk();
    await renderScreen(<WalkEditor />);
    expect(screen.getAllByText('0–10 min').length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByTestId('start-walk'));
    expect(screen.getByText(/at least 10 minutes/)).toBeTruthy();
    await cancelDialog();
    expect(store().activeWalk).toBeNull();
    expect(mockRouter.push).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('start-walk'));
    await confirmDialog();
    expect(store().activeWalk?.parts[0].minutes).toBe(10);
    expect(store().activeWalk?.startedAt).toEqual(expect.any(Number));
    expect(mockRouter.push).toHaveBeenCalledWith('/walk-run');
  });
});

describe('a walk whose rows the site will not deliver', () => {
  it('says so on the run screen instead of going quiet', async () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const WalkRun = require('../../app/walk-run').default;
    const { publishWalkPush } = jest.requireActual('@/lib/walkPush');
    const realFetch = global.fetch;
    global.fetch = jest
      .fn()
      .mockResolvedValue({ ok: false, status: 503, text: async () => 'Missing in Netlify: QSTASH_TOKEN' }) as unknown as typeof fetch;
    try {
      store().addWalk();
      store().startWalk();
      const walk = store().activeWalk!;
      // Real keys: the rows are encrypted on the phone before the site is asked.
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const nodeCrypto = require('node:crypto');
      const phone = nodeCrypto.createECDH('prime256v1');
      phone.generateKeys();
      const keys = {
        p256dh: phone.getPublicKey().toString('base64url'),
        auth: nodeCrypto.randomBytes(16).toString('base64url'),
      };
      await publishWalkPush({ endpoint: 'https://p/x', keys }, walk.parts, walk.startedAt);
      await renderScreen(<WalkRun />);
      expect(screen.getByTestId('walk-push-problem')).toBeTruthy();
      expect(screen.getByText(/missing a setting/)).toBeTruthy();
      // The site's own reason, so it can be fixed from what the phone shows.
      expect(screen.getByTestId('walk-push-detail')).toHaveTextContent('503: Missing in Netlify: QSTASH_TOKEN');
    } finally {
      global.fetch = realFetch;
    }
  });
});
