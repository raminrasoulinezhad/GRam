/**
 * The walk's two functions on the site: walk-schedule accepts a walk and queues each row with
 * QStash; walk-deliver sends one row when QStash calls back. Walks from different people must
 * not touch each other. The blob store is an in-memory stand-in and fetch is QStash.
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

const mockSend = jest.fn();
jest.mock('../../netlify/functions/pushSend.mjs', () => ({
  sendWalkPush: (...args: unknown[]) => mockSend(...args),
}));

const realFetch = global.fetch;
const qstash = jest.fn();
beforeEach(() => {
  mockBlobs.clear();
  mockSend.mockReset();
  qstash.mockReset().mockResolvedValue({ ok: true, status: 200 });
  process.env.WALK_VAPID_PRIVATE_KEY = 'set';
  process.env.QSTASH_TOKEN = 'qs-token';
  process.env.URL = 'https://gram.example';
  global.fetch = qstash as unknown as typeof fetch;
});
afterAll(() => {
  global.fetch = realFetch;
  delete process.env.WALK_VAPID_PRIVATE_KEY;
  delete process.env.QSTASH_TOKEN;
  delete process.env.URL;
});

it('keeps a walk: the push address and the encrypted rows, nothing else', async () => {
  const res = await post({ id: id('a'), endpoint: 'https://push.example/x', cues: [{ ...cue(Date.now() + 60_000), extra: 'x' }] });
  expect(res.status).toBe(200);
  const saved = mockBlobs.get(id('a')) as { endpoint: string; cues: object[] };
  expect(Object.keys(saved).sort()).toEqual(['cancelled', 'cues', 'endpoint']);
  expect(Object.keys(saved.cues[0]).sort()).toEqual(['at', 'payload', 'tag']);
});

it('refuses a row more than six hours out, the longest walk the editor builds', async () => {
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

it('queues each row with QStash for its own second, naming only the walk and the row', async () => {
  const at = Date.now() + 60_500;
  const res = await post({ id: id('a'), endpoint: 'https://push.example/x', cues: [cue(at)] });
  expect(res.status).toBe(200);
  expect(qstash).toHaveBeenCalledTimes(1);
  const [url, init] = qstash.mock.calls[0];
  expect(url).toBe('https://qstash.upstash.io/v2/publish/https://gram.example/.netlify/functions/walk-deliver');
  expect(init.headers.authorization).toBe('Bearer qs-token');
  expect(init.headers['upstash-not-before']).toBe(String(Math.ceil(at / 1000)));
  // The ciphertext stays on Netlify; QStash only ever sees the ids.
  expect(JSON.parse(init.body)).toEqual({ id: id('a'), tag: 'gram-walk-1' });
});

it('says so when QStash is not set up, instead of pretending the rows are queued', async () => {
  delete process.env.QSTASH_TOKEN;
  const res = await post({ id: id('a'), endpoint: 'https://push.example/x', cues: [cue(Date.now() + 60_000)] });
  expect(res.status).toBe(503);
  expect(await res.text()).toBe('Missing in Netlify: QSTASH_TOKEN');
});

it('reports a QStash failure, and cancels whatever it did queue', async () => {
  qstash.mockResolvedValue({ ok: false, status: 401, text: async () => 'invalid token' });
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  const res = await post({ id: id('a'), endpoint: 'https://push.example/x', cues: [cue(Date.now() + 60_000)] });
  expect(res.status).toBe(502);
  expect(await res.text()).toBe('QStash answered 401: invalid token');
  expect((mockBlobs.get(id('a')) as { cancelled: boolean }).cancelled).toBe(true);
});

describe('delivering a row when QStash calls', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const deliver = require('../../netlify/functions/walk-deliver.mjs').default;
  const call = (walkId: string, tag: string) =>
    deliver({ json: async () => ({ id: walkId, tag }) }) as Promise<Response>;
  const row = (tag: string, at: number) => ({ at, tag, payload: `p-${tag}` });
  const keep = (walkId: string, cues: object[], extra = {}) =>
    mockBlobs.set(walkId, { endpoint: 'https://push.example/x', cancelled: false, cues, ...extra });

  it("sends the row it was called for, to that walk's phone", async () => {
    mockSend.mockResolvedValue(201);
    keep(id('a'), [row('r1', Date.now()), row('r2', Date.now() + 60_000)]);
    expect((await call(id('a'), 'r1')).status).toBe(200);
    expect(mockSend).toHaveBeenCalledWith('https://push.example/x', 'p-r1');
    expect(mockBlobs.has(id('a'))).toBe(true);
  });

  it('forgets the walk once its last row comes through', async () => {
    mockSend.mockResolvedValue(201);
    keep(id('a'), [row('r1', Date.now() - 60_000), row('r2', Date.now())]);
    await call(id('a'), 'r2');
    expect(mockBlobs.has(id('a'))).toBe(false);
  });

  it('asks QStash to retry a send that failed', async () => {
    mockSend.mockResolvedValue(500);
    keep(id('a'), [row('r1', Date.now())]);
    expect((await call(id('a'), 'r1')).status).toBe(502);
    expect(mockBlobs.has(id('a'))).toBe(true);
  });

  it('stops the walk when the phone has unsubscribed', async () => {
    mockSend.mockResolvedValue(410);
    keep(id('a'), [row('r1', Date.now()), row('r2', Date.now() + 60_000)]);
    expect((await call(id('a'), 'r1')).status).toBe(200);
    expect((mockBlobs.get(id('a')) as { cancelled: boolean }).cancelled).toBe(true);
  });

  it('drops rows after a finish, but not the one whose minute had just arrived', async () => {
    mockSend.mockResolvedValue(201);
    const now = Date.now();
    keep(id('a'), [row('r1', now - 5000), row('r2', now - 1000)], { cancelled: true, cancelledAt: now - 20_000 });
    await call(id('a'), 'r1');
    expect(mockSend).toHaveBeenCalledTimes(1);
    await call(id('a'), 'r2');
    expect(mockSend).toHaveBeenCalledTimes(1);
  });

  it('drops a row QStash delivered too late to be useful', async () => {
    keep(id('a'), [row('r1', Date.now() - 3 * 60_000)]);
    await call(id('a'), 'r1');
    expect(mockSend).not.toHaveBeenCalled();
  });

  it('will not send a row early, whoever is calling', async () => {
    keep(id('a'), [row('r1', Date.now() + 10 * 60_000)]);
    await call(id('a'), 'r1');
    expect(mockSend).not.toHaveBeenCalled();
    expect(mockBlobs.has(id('a'))).toBe(true);
  });

  it('does nothing for a walk it does not know', async () => {
    expect((await call(id('f'), 'r1')).status).toBe(200);
    expect(mockSend).not.toHaveBeenCalled();
  });
});

describe('a QSTASH_URL holding something else', () => {
  afterEach(() => delete process.env.QSTASH_URL);
  const secret = 'yJVc2VySUQiOiJzZWNyZXQifQ=';

  it('refuses it by name, without repeating what it holds', async () => {
    process.env.QSTASH_URL = secret;
    const res = await post({ id: id('a'), endpoint: 'https://push.example/x', cues: [cue(Date.now() + 60_000)] });
    expect(res.status).toBe(503);
    const text = await res.text();
    expect(text).toContain('QSTASH_URL');
    expect(text).not.toContain(secret);
    expect(qstash).not.toHaveBeenCalled();
  });

  it('never echoes the address when QStash cannot be reached', async () => {
    // Not the real region address: Netlify's secret scan fails the build on any copy of QSTASH_URL.
    process.env.QSTASH_URL = 'https://qstash.example';
    qstash.mockRejectedValue(new TypeError('Failed to parse URL from https://qstash.example/v2/...'));
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = await post({ id: id('a'), endpoint: 'https://push.example/x', cues: [cue(Date.now() + 60_000)] });
    expect(res.status).toBe(502);
    expect(await res.text()).toBe('Could not reach QStash at QSTASH_URL');
  });
});
