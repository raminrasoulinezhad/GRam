import { screen } from '@testing-library/react-native';
import { confirmDialog, dialogOpen, renderScreen } from '@/test-utils';
import { useStore } from '@/store/useStore';
import { compareVersions, NOTICES, pendingNotice, WhatsNew } from '@/ui/WhatsNew';

const seen = (...versions: string[]) => versions.map((version) => ({ version, firstSeenAt: 0 }));
const notices = [
  { version: '1.2.0', title: 'old', message: '' },
  { version: '1.10.0', title: 'new', message: '' },
];

describe('compareVersions', () => {
  it('compares number by number, not as text', () => {
    expect(compareVersions('1.9.0', '1.10.0')).toBe(-1);
    expect(compareVersions('1.10.0', '1.10.0')).toBe(0);
    expect(compareVersions('2.0.0', '1.99.99')).toBe(1);
  });
});

describe('pendingNotice', () => {
  it('shows the newest notice to someone who was here before it', () => {
    expect(pendingNotice(seen('1.1.0', '1.10.0'), null, notices)?.title).toBe('new');
  });

  it('shows nothing once that notice is dismissed', () => {
    expect(pendingNotice(seen('1.1.0'), '1.10.0', notices)).toBeNull();
  });

  it('shows nothing to a fresh install of that version or later', () => {
    expect(pendingNotice(seen('1.10.0'), null, notices)).toBeNull();
  });

  it('shows nothing before the store has loaded', () => {
    expect(pendingNotice([], null, notices)).toBeNull();
  });
});

describe('WhatsNew', () => {
  beforeEach(() => useStore.getState().resetAll());

  it('pops once, and never again after the button is pressed', async () => {
    const latest = NOTICES[NOTICES.length - 1];
    useStore.setState({ versionHistory: seen('1.0.0') });
    await renderScreen(<WhatsNew />);
    expect(screen.getByText(latest.title)).toBeTruthy();

    await confirmDialog();
    expect(useStore.getState().settings.seenNotice).toBe(latest.version);
    expect(dialogOpen()).toBe(false);

    screen.unmount();
    await renderScreen(<WhatsNew />);
    expect(dialogOpen()).toBe(false);
  });
});
