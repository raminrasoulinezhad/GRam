/**
 * The site's delivery rules for walk rows: each due row once, a failed send tried again, a late
 * row dropped, and a walk stopped when the phone has unsubscribed.
 */
const mockSend = jest.fn();
jest.mock('../../netlify/functions/pushSend.mjs', () => ({
  sendWalkPush: (...args: unknown[]) => mockSend(...args),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { deliverWalk } = require('../../netlify/functions/deliverCues.mjs');

type Cue = { at: number; tag: string; payload: string; sent?: boolean; claim?: string };
type Walk = { endpoint: string; cancelled: boolean; cues: Cue[] };

/** Stores copies, as the real blob store does, so nothing passes by reference. */
function memoryStore(walk: Walk) {
  let saved = JSON.stringify(walk);
  return {
    get: async () => JSON.parse(saved) as Walk,
    setJSON: async (_key: string, value: Walk) => {
      saved = JSON.stringify(value);
    },
    read: () => JSON.parse(saved) as Walk,
  };
}

const walk = (...cues: Cue[]): Walk => ({ endpoint: 'https://push.example/x', cancelled: false, cues });
const due = (tag: string, msAgo = 0): Cue => ({ at: Date.now() - msAgo, tag, payload: `p-${tag}` });

beforeEach(() => mockSend.mockReset());

it('sends a due row once, and leaves a future one alone', async () => {
  mockSend.mockResolvedValue(201);
  const store = memoryStore(walk(due('a'), { at: Date.now() + 60_000, tag: 'b', payload: 'p-b' }));
  await deliverWalk(store, 'id');
  await deliverWalk(store, 'id');
  expect(mockSend).toHaveBeenCalledTimes(1);
  expect(mockSend).toHaveBeenCalledWith('https://push.example/x', 'p-a');
  expect(store.read().cues.map((c) => c.sent === true)).toEqual([true, false]);
});

it('tries a row again after the push service fails', async () => {
  mockSend.mockResolvedValueOnce(500).mockResolvedValueOnce(201);
  const store = memoryStore(walk(due('a')));
  await deliverWalk(store, 'id');
  expect(store.read().cues[0].sent).toBeUndefined();
  await deliverWalk(store, 'id');
  expect(mockSend).toHaveBeenCalledTimes(2);
  expect(store.read().cues[0].sent).toBe(true);
});

it('drops a row more than two minutes late instead of alerting at the wrong time', async () => {
  const store = memoryStore(walk(due('a', 3 * 60_000)));
  await deliverWalk(store, 'id');
  expect(mockSend).not.toHaveBeenCalled();
  expect(store.read().cues[0].sent).toBe(true);
});

it('stops the walk when the phone has unsubscribed', async () => {
  mockSend.mockResolvedValue(410);
  const store = memoryStore(walk(due('a')));
  await deliverWalk(store, 'id');
  expect(store.read().cancelled).toBe(true);
});
