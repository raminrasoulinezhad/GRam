import { screen, within } from '@testing-library/react-native';
import { renderScreen } from '@/test-utils';
import { useStore } from '@/store/useStore';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({}),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const ProfileScreen = require('../../app/profile').default;

const store = () => useStore.getState();

beforeEach(() => {
  jest.clearAllMocks();
  store().resetAll();
});

/**
 * Every string rendered on the page, in layout order.
 *
 * Walks the rendered tree rather than querying, because the point of these assertions is the
 * order things appear in - and a query returns matches, not positions.
 */
function textInOrder(): string[] {
  const out: string[] = [];
  const walk = (node: unknown) => {
    if (typeof node === 'string') out.push(node);
    else if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === 'object') walk((node as { children?: unknown }).children);
  };
  walk(screen.toJSON());
  return out;
}

describe('the shape of the page', () => {
  it('asks about you once, not across two cards', async () => {
    await renderScreen(<ProfileScreen />);

    // The "Body" heading is what used to divide them. If it comes back, so has the split.
    expect(screen.queryByText('Body')).toBeNull();

    const you = screen.getByTestId('profile-you');
    for (const id of ['profile-name', 'profile-birthdate', 'profile-height', 'profile-weight']) {
      expect([id, within(you).queryByTestId(id) !== null]).toEqual([id, true]);
    }
  });

  it('answers where the body measurements end up', async () => {
    // The question someone actually has when an app asks for their weight.
    await renderScreen(<ProfileScreen />);
    expect(screen.getByText('They stay on this machine. Nowhere else.')).toBeTruthy();
  });
});

it('counts a finished walk as a workout', async () => {
  store().addWalk();
  store().startWalk();
  store().finishWalk();
  await renderScreen(<ProfileScreen />);
  const text = textInOrder();
  // A stat is its number then its label.
  expect(text[text.indexOf('workouts') - 1]).toBe('1');
});
