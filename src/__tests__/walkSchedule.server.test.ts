/**
 * The walk scheduler on the site: what it accepts, and that walks from different people do not
 * touch each other. The blob store is an in-memory stand-in.
 */
const mockBlobs = new Map<string, unknown>();
jest.mock('@netlify/blobs', () => ({
  getStore: () => ({
    get: async (key: string) => mockBlobs.get(key) ?? null,
    setJSON: async (key: string, value: unknown, options?: { onlyIfNew?: boolean }) => {
      if (options?.onlyIfNew && mockBlobs.has(key)) return { modified: false };
      mockBlobs.set(key, value);
      return { modified: true };
    },
    delete: async (key: string) => void mockBlobs.delete(key),
  }),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const schedule = require('../../netlify/functions/walk-schedule.mjs').default;

const id = (c: string) => c.repeat(32);
const cue = (at: number) => ({ at, tag: 'gram-walk-1', payload: 'AbC-_9' });
const post = (body: unknown) =>
  schedule({ method: 'POST', json: async () => body }) as Promise<Response>;

const realFetch = global.fetch;
beforeEach(() => {
  mockBlobs.clear();
  process.env.WALK_VAPID_PRIVATE_KEY = 'set';
  delete process.env.URL;
  global.fetch = jest.fn() as unknown as typeof fetch;
});
afterAll(() => {
  global.fetch = realFetch;
  delete process.env.WALK_VAPID_PRIVATE_KEY;
});

it('keeps a walk: the push address and the encrypted rows, nothing else', async () => {
  const res = await post({ id: id('a'), endpoint: 'https://push.example/x', cues: [{ ...cue(Date.now() + 60_000), extra: 'x' }] });
  expect(res.status).toBe(200);
  const saved = mockBlobs.get(id('a')) as { endpoint: string; cues: object[] };
  expect(Object.keys(saved).sort()).toEqual(['cancelled', 'cues', 'endpoint']);
  expect(Object.keys(saved.cues[0]).sort()).toEqual(['at', 'payload', 'tag']);
});

it('refuses a row more than six hours out, so nothing stays awake for it', async () => {
  const res = await post({ id: id('a'), endpoint: 'https://push.example/x', cues: [cue(Date.now() + 7 * 3600_000)] });
  expect(res.status).toBe(400);
  expect(mockBlobs.size).toBe(0);
});

it.each([
  ['a guessable id', { id: '1700000000000' }],
  ['a plain-http address', { endpoint: 'http://push.example/x' }],
  ['a payload that is not base64url', { cues: [{ ...cue(Date.now() + 60_000), payload: '<script>' }] }],
  ['no rows', { cues: [] }],
])('refuses %s', async (_name, change) => {
  const res = await post({ id: id('a'), endpoint: 'https://push.example/x', cues: [cue(Date.now() + 60_000)], ...change });
  expect(res.status).toBe(400);
});

it("runs two people's walks side by side, and will not let one overwrite the other", async () => {
  const at = Date.now() + 60_000;
  expect((await post({ id: id('a'), endpoint: 'https://push.example/a', cues: [cue(at)] })).status).toBe(200);
  expect((await post({ id: id('b'), endpoint: 'https://push.example/b', cues: [cue(at)] })).status).toBe(200);
  expect((mockBlobs.get(id('a')) as { cancelled: boolean }).cancelled).toBe(false);
  expect((await post({ id: id('a'), endpoint: 'https://push.example/evil', cues: [cue(at)] })).status).toBe(409);
  expect((mockBlobs.get(id('a')) as { endpoint: string }).endpoint).toBe('https://push.example/a');
});

describe('the background sender', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const sender = require('../../netlify/functions/walk-schedule-background.mjs').default;
  const run = (walkId: string) => sender({ json: async () => ({ id: walkId }) });

  it('deletes a finished walk instead of keeping it', async () => {
    mockBlobs.set(id('c'), { endpoint: 'https://push.example/x', cancelled: false, cues: [{ ...cue(Date.now() - 1000), sent: true }] });
    await run(id('c'));
    expect(mockBlobs.has(id('c'))).toBe(false);
  });

  it('deletes a cancelled walk without sending its later rows', async () => {
    mockBlobs.set(id('d'), { endpoint: 'https://push.example/x', cancelled: true, cues: [cue(Date.now() + 10 * 60_000)] });
    await run(id('d'));
    expect(mockBlobs.has(id('d'))).toBe(false);
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
