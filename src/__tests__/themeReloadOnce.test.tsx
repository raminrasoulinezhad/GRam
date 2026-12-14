import { useRef } from 'react';
import { Platform, type ScrollView } from 'react-native';
import { render } from '@testing-library/react-native';

/**
 * Settings mounts again on every visit. Only the first visit after a theme change may reopen the
 * picker; without this it popped open every time, until the app was restarted.
 */
it('uses up the theme-change note on the first visit', async () => {
  const os = Platform.OS;
  Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
  const note = JSON.stringify({ y: 300, at: Date.now(), picker: true });
  Object.defineProperty(globalThis, 'sessionStorage', {
    value: { getItem: () => note, setItem: () => undefined, removeItem: () => undefined },
    configurable: true,
  });
  // Required here because the note is read once, at import.
  const reload = require('@/ui/themeReload') as typeof import('@/ui/themeReload');
  function Page() {
    reload.useKeepScrollAcrossThemeChange(useRef<ScrollView>(null));
    return null;
  }

  expect(reload.wasPickerOpen()).toBe(true);
  await render(<Page />);
  expect(reload.wasPickerOpen()).toBe(false);
  // The splash still has to know this launch was a theme change.
  expect(reload.isThemeReload()).toBe(true);

  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
  delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
});
