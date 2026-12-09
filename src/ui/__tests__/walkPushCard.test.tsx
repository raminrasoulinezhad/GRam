import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '@/test-utils';
import { WalkPushCard } from '@/ui/WalkPushCard';

const realFetch = global.fetch;
afterEach(() => {
  global.fetch = realFetch;
});

it('shows yes or no for the site key, and nothing more', async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ configured: true, keyMatches: false, privateKey: 'never shown' }),
  }) as unknown as typeof fetch;
  await renderScreen(<WalkPushCard />);
  await fireEvent.press(screen.getByTestId('walk-push-check'));

  expect(await screen.findByText('Push key set: yes')).toBeTruthy();
  expect(screen.getByText('Matches the app: no')).toBeTruthy();
  expect(screen.queryByText(/never shown/)).toBeNull();
});
