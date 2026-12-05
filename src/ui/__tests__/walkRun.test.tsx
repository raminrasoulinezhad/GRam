import { act, render } from '@testing-library/react-native';
import { useStore } from '@/store/useStore';
import { useWalkRun } from '@/ui/useWalkRun';
import { postWalkCue } from '@/lib/walkCue';

jest.mock('@/lib/walkCue', () => ({
  postWalkCue: jest.fn(),
  holdWalkAlive: jest.fn(),
  releaseWalkAlive: jest.fn(),
  armWalkCues: jest.fn(),
  cancelWalkCues: jest.fn(),
  cueCoveredByOs: () => false,
  onWalkTick: () => () => undefined,
}));

const store = () => useStore.getState();
const cue = postWalkCue as jest.Mock;

function Probe() {
  useWalkRun();
  return null;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  store().resetAll();
});

afterEach(() => {
  jest.useRealTimers();
});

it('announces from the overall clock until the walk is over', async () => {
  store().addWalk();
  store().startWalk();
  await render(<Probe />);

  expect(cue).toHaveBeenCalledWith(expect.stringContaining('0°'), 'go', { tag: 'gram-walk-0' });
  expect(cue.mock.calls[0][0]).toContain('3.0 mph');

  await act(async () => {
    jest.advanceTimersByTime(10 * 60 * 1000);
  });

  expect(cue).toHaveBeenLastCalledWith(expect.stringContaining('Walk finished'), 'done', {
    tag: 'gram-walk-1',
  });
  expect(store().activeWalk).toBeNull();
  expect(store().walkLog).toHaveLength(1);
});

it('gives every row its own notification', async () => {
  store().addWalk();
  store().addWalkPart();
  store().startWalk();
  await render(<Probe />);

  await act(async () => {
    jest.advanceTimersByTime(10 * 60 * 1000);
  });
  await act(async () => {
    jest.advanceTimersByTime(10 * 60 * 1000);
  });

  expect(cue.mock.calls.map((call) => call[2]?.tag)).toEqual([
    'gram-walk-0',
    'gram-walk-1',
    'gram-walk-2',
  ]);
  expect(cue).toHaveBeenLastCalledWith(expect.stringContaining('Walk finished'), 'done', {
    tag: 'gram-walk-2',
  });
});

it('still says the current incline when the app is opened mid-part', async () => {
  store().addWalk();
  store().startWalk();
  const live = store().activeWalk!;
  useStore.setState({ activeWalk: { ...live, startedAt: Date.now() - 5 * 60 * 1000 } });

  await render(<Probe />);

  expect(cue).toHaveBeenCalledTimes(1);
  expect(cue.mock.calls[0][0]).toContain('0°');
  expect(store().activeWalk).not.toBeNull();
  expect(store().walkLog).toHaveLength(0);
});

it('does not announce a walk that finished long before the app opened', async () => {
  store().addWalk();
  store().startWalk();
  const live = store().activeWalk!;
  useStore.setState({ activeWalk: { ...live, startedAt: Date.now() - 60 * 60 * 1000 } });

  await render(<Probe />);

  expect(cue).not.toHaveBeenCalled();
  expect(store().activeWalk).toBeNull();
  expect(store().walkLog).toHaveLength(1);
});
