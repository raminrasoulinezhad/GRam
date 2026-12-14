// The native module the root view installs, which does not exist under Jest.
import 'react-native-gesture-handler/jestSetup';
import type { ReactNode } from 'react';
import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useStore } from '@/store/useStore';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), navigate: jest.fn() };
let mockParams: Record<string, string> = {};

jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  const Stack = () => <Text>the app</Text>;
  Stack.Screen = () => null;
  // Only the part of the tab navigator this project fills in: the buttons in its header.
  const Tabs = ({ screenOptions }: { screenOptions: { headerRight: () => ReactNode } }) =>
    screenOptions.headerRight();
  Tabs.Screen = () => null;
  return {
    router: mockRouter,
    Stack,
    Tabs,
    Redirect: ({ href }: { href: string }) => <Text>{`redirect ${href}`}</Text>,
    useLocalSearchParams: () => mockParams,
  };
});

const APP = join(__dirname, '../../app');
const routes = (readdirSync(APP, { recursive: true }) as string[])
  .filter((f) => f.endsWith('.tsx'))
  .map((f) => relative(APP, join(APP, f)));

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  useStore.getState().resetAll();
});

/**
 * A route that throws while loading, or exports no component, is a blank screen with no message.
 * That has shipped twice.
 */
it.each(routes)('app/%s loads and exports a screen', (file) => {
  expect(typeof require(join(APP, file)).default).toBe('function');
});

it('draws the root layout', async () => {
  const { default: RootLayout, unstable_settings } = require('../../app/_layout');
  await render(<RootLayout />);
  expect(screen.getByText('the app')).toBeTruthy();
  // What gives a page the app was reloaded on a way back to the tabs.
  expect(unstable_settings.anchor).toBe('(tabs)');
});

it('puts the bell and the gear on every tab', async () => {
  const TabsLayout = require('../../app/(tabs)/_layout').default;
  await render(<TabsLayout />);
  await fireEvent.press(screen.getByLabelText('Notifications'));
  expect(mockRouter.push).toHaveBeenLastCalledWith('/notifications');
  await fireEvent.press(screen.getByLabelText('Settings'));
  expect(mockRouter.push).toHaveBeenLastCalledWith('/settings');
});

it('sends the old Profile address to its section', async () => {
  const Profile = require('../../app/profile').default;
  await render(<Profile />);
  expect(screen.getByText('redirect /settings?open=profile')).toBeTruthy();
});

it('offers a way back when Dropbox sign-in is refused', async () => {
  mockParams = { error: 'access_denied' };
  const Dropbox = require('../../app/dropbox').default;
  await render(<Dropbox />);
  await act(async () => {});
  await fireEvent.press(screen.getByText('Back to settings'));
  expect(mockRouter.replace).toHaveBeenCalledWith('/settings?open=backup');
});
