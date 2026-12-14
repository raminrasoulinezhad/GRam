import { fireEvent, screen } from '@testing-library/react-native';
import {
  cancelDialog,
  confirmDialog,
  dialogOpen,
  renderScreen,
  typeConfirmation,
} from '@/test-utils';
import { useStore } from '@/store/useStore';

/*
 * The address, as far as this page uses it: which section is open lives there, so the mock has
 * to redraw when it changes.
 */
let mockParams: { open?: string } = {};
let mockRedraw: () => void = () => {};
jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    setParams: (next: { open?: string }) => {
      mockParams = { ...mockParams, ...next };
      mockRedraw();
    },
  },
  useLocalSearchParams: () => {
    const [, redraw] = jest.requireActual('react').useReducer((n: number) => n + 1, 0);
    mockRedraw = redraw;
    return mockParams;
  },
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const SettingsScreen = require('../../app/settings').default;

const BENCH = 'Barbell_Bench_Press_-_Medium_Grip';
const store = () => useStore.getState();

const toggle = (id: string) => fireEvent.press(screen.getByTestId(`section-${id}`));

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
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
  it('starts closed, with every section named', async () => {
    await renderScreen(<SettingsScreen />);
    for (const id of ['profile', 'units', 'media', 'rest', 'theme', 'backup', 'feedback', 'about']) {
      expect(screen.getByTestId(`section-${id}`)).toBeTruthy();
      // Found only when visible: the queries skip anything hidden.
      expect(screen.queryByTestId(`section-${id}-body`)).toBeNull();
    }
  });

  it('closes the open section when another is opened', async () => {
    await renderScreen(<SettingsScreen />);
    await toggle('profile');
    expect(screen.getByTestId('profile-name')).toBeTruthy();

    await toggle('units');
    expect(screen.getByTestId('unit-kg')).toBeTruthy();
    expect(screen.queryByTestId('profile-name')).toBeNull();

    await toggle('units');
    expect(screen.queryByTestId('unit-kg')).toBeNull();
  });

  it('opens on the section the address names', async () => {
    mockParams = { open: 'backup' };
    await renderScreen(<SettingsScreen />);
    expect(screen.getByTestId('export-backup')).toBeTruthy();
  });

  it('keeps a half-written note while another section is looked at', async () => {
    await renderScreen(<SettingsScreen />);
    await toggle('feedback');
    await fireEvent.changeText(screen.getByTestId('feedback-message'), 'the timer');
    await toggle('about');
    await toggle('feedback');
    expect(screen.getByTestId('feedback-message').props.value).toBe('the timer');
  });

  it('puts the quick settings first and the chores last', async () => {
    await renderScreen(<SettingsScreen />);
    const order = textInOrder();
    const at = (label: string) => order.indexOf(label);

    expect(at('Units')).toBeGreaterThan(-1);
    expect(at('Units')).toBeLessThan(at('Rest timer'));
    expect(at('Rest timer')).toBeLessThan(at('Theme'));
    // The theme picker sits directly before backup, which is where it was asked for.
    expect(at('Theme')).toBeLessThan(at('Backup and transfer'));
    expect(at('Backup and transfer')).toBeLessThan(at('About'));
  });
});

describe('the rest timer setting', () => {
  it('offers three presets and a stepper, not a menu of five', async () => {
    await renderScreen(<SettingsScreen />);
    await toggle('rest');
    for (const sec of [45, 60, 90]) expect(screen.getByTestId(`rest-${sec}`)).toBeTruthy();
    expect(screen.queryByTestId('rest-120')).toBeNull();
    expect(screen.queryByTestId('rest-180')).toBeNull();
    expect(screen.getByTestId('rest-seconds')).toBeTruthy();
  });

  it('sets the default from a preset', async () => {
    await renderScreen(<SettingsScreen />);
    await toggle('rest');
    await fireEvent.press(screen.getByTestId('rest-45'));
    expect(store().settings.defaultRestSec).toBe(45);
  });

  it('retimes plans you have already written', async () => {
    // The whole reason this lives in Settings rather than per plan. A default that only applied
    // to future plans would leave a week of old ones on the old timer with no way to see it.
    const planId = store().createPlan('monday');
    store().addPlanItem(planId, BENCH);
    await renderScreen(<SettingsScreen />);
    await toggle('rest');

    await fireEvent.press(screen.getByTestId('rest-45'));
    expect(store().plans[0].items.every((i) => i.restSec === 45)).toBe(true);
  });

  it('takes a custom length from the stepper', async () => {
    await renderScreen(<SettingsScreen />);
    await toggle('rest');
    await fireEvent.changeText(screen.getByTestId('rest-seconds'), '150');
    expect(store().settings.defaultRestSec).toBe(150);
  });

  it('accepts zero, which turns the timer off', async () => {
    await renderScreen(<SettingsScreen />);
    await toggle('rest');
    await fireEvent.changeText(screen.getByTestId('rest-seconds'), '0');
    expect(store().settings.defaultRestSec).toBe(0);
  });
});

describe('units', () => {
  it('switches what weights are read in without touching what is stored', async () => {
    // Everything is kept in kilograms. If changing the display unit rewrote the data, a lifter
    // toggling this twice would watch their history drift.
    store().updateProfile({ weightKg: 80 });
    await renderScreen(<SettingsScreen />);
    await toggle('units');

    await fireEvent.press(screen.getByTestId('unit-lb'));
    expect(store().settings.unit).toBe('lb');
    expect(store().profile.weightKg).toBe(80);
  });
});

describe('About', () => {
  it('says which build this is, and nothing else', async () => {
    await renderScreen(<SettingsScreen />);
    await toggle('about');
    expect(screen.getByTestId('about-version')).toBeTruthy();
    expect(screen.queryByText('Data format')).toBeNull();
    expect(screen.queryByText('Exercises')).toBeNull();
  });
});

describe('erasing everything', () => {
  function someHistory() {
    const planId = store().createPlan('monday');
    store().addPlanItem(planId, BENCH);
    const sessionId = store().startSession(planId)!;
    const session = store().sessions.find((s) => s.id === sessionId)!;
    for (const entry of session.entries) {
      for (const set of entry.sets) store().toggleSetLogged(sessionId, entry.id, set.id);
    }
    store().endSession(sessionId);
  }

  it('sits in the backup section, out of reach until that is opened', async () => {
    await renderScreen(<SettingsScreen />);
    expect(screen.queryByTestId('erase')).toBeNull();
    await toggle('backup');
    expect(screen.getByTestId('erase')).toBeTruthy();
  });

  it('asks before doing anything', async () => {
    someHistory();
    await renderScreen(<SettingsScreen />);
    await toggle('backup');

    await fireEvent.press(screen.getByTestId('erase'));
    expect(dialogOpen()).toBe(true);
    expect(store().sessions).toHaveLength(1);
  });

  it('leaves everything alone if you decline', async () => {
    // The one action in the app that cannot be undone, so backing out has to actually back out.
    someHistory();
    await renderScreen(<SettingsScreen />);
    await toggle('backup');

    await fireEvent.press(screen.getByTestId('erase'));
    await cancelDialog();

    expect(store().plans).toHaveLength(1);
    expect(store().sessions).toHaveLength(1);
  });

  it('will not erase until the name is typed', async () => {
    /*
     * Two buttons stop a mistap; they do not stop three careless seconds, and there is no undo.
     * Pressing Erase with the box empty has to do nothing at all.
     */
    someHistory();
    store().updateProfile({ displayName: 'Sam' });
    await renderScreen(<SettingsScreen />);
    await toggle('backup');

    await fireEvent.press(screen.getByTestId('erase'));
    await confirmDialog();

    expect(dialogOpen()).toBe(true);
    expect(store().sessions).toHaveLength(1);
  });

  it('will not erase on a name that is not yours', async () => {
    someHistory();
    store().updateProfile({ displayName: 'Sam' });
    await renderScreen(<SettingsScreen />);
    await toggle('backup');

    await fireEvent.press(screen.getByTestId('erase'));
    await typeConfirmation('Sammy');
    await confirmDialog();

    expect(store().sessions).toHaveLength(1);
  });

  it('asks for ERASE when no name has been entered', async () => {
    // The name is optional above. A gate that vanishes when a field is blank is not a gate.
    someHistory();
    await renderScreen(<SettingsScreen />);
    await toggle('backup');

    await fireEvent.press(screen.getByTestId('erase'));
    expect(screen.getByText('Type ERASE to confirm')).toBeTruthy();

    await typeConfirmation('erase');
    await confirmDialog();

    expect(store().sessions).toHaveLength(0);
  });

  it('disconnects Dropbox, so the empty app is not saved over the backup there', async () => {
    const dropbox = jest.requireActual('@/lib/dropbox');
    const connected = jest.spyOn(dropbox, 'isDropboxConnected').mockReturnValue(true);
    const disconnect = jest.spyOn(dropbox, 'disconnectDropbox').mockImplementation(() => {});
    someHistory();
    await renderScreen(<SettingsScreen />);
    await toggle('backup');

    await fireEvent.press(screen.getByTestId('erase'));
    await cancelDialog();
    expect(disconnect).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('erase'));
    await typeConfirmation('ERASE');
    await confirmDialog();
    expect(disconnect).toHaveBeenCalled();
    disconnect.mockRestore();
    connected.mockRestore();
  });

  it('erases plans, workouts and the profile on confirmation', async () => {
    someHistory();
    store().updateProfile({ displayName: 'Sam', birthDate: '1990-06-14' });
    await renderScreen(<SettingsScreen />);
    await toggle('backup');

    await fireEvent.press(screen.getByTestId('erase'));
    // Case and stray spaces do not matter. Proving it was deliberate does.
    await typeConfirmation('  sam ');
    await confirmDialog();

    expect(store().plans).toHaveLength(0);
    expect(store().sessions).toHaveLength(0);
    expect(store().profile.displayName).toBe('');
    expect(store().profile.birthDate).toBeNull();
    expect(store().activeSessionId).toBeNull();
  });
});
