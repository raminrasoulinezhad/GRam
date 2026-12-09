import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { futureWalkCues } from '@/lib/walkPush';
import type { WalkPart } from '@/store/types';

const part = (minutes: number): WalkPart => ({
  id: `p-${minutes}`,
  minutes,
  incline: 0,
  speedMph: 3,
});

it('sends only the rows that are still ahead', () => {
  const startedAt = 1_000_000;
  const cues = futureWalkCues([part(10), part(5)], startedAt, startedAt);
  expect(cues.map((cue) => cue.tag)).toEqual(['gram-walk-1', 'gram-walk-2']);
  expect(cues[0].at).toBe(startedAt + 10 * 60 * 1000);
  expect(cues[1].body).toContain('stop the treadmill');
});

it('tells the iPhone the banner outright, so a frozen app can still show the next row', () => {
  const message = readFileSync(resolve(__dirname, '../../../netlify/functions/pushMessage.mjs'), 'utf8');
  const send = readFileSync(resolve(__dirname, '../../../netlify/functions/pushSend.mjs'), 'utf8');
  expect(message).toContain('web_push: 8030');
  expect(message).toContain('navigate');
  expect(message).not.toMatch(/tag:/);
  expect(send).not.toMatch(/Topic:/);
  const worker = readFileSync(resolve(__dirname, '../../../public/sw.js'), 'utf8');
  const pushHandler = worker.slice(worker.indexOf("addEventListener('push'"));
  expect(pushHandler).toContain('showNotification');
  expect(pushHandler).not.toContain('if (declarative && apple) return');
});

it('drops a row whose minute has already passed', () => {
  const startedAt = 1_000_000;
  const now = startedAt + 10 * 60 * 1000;
  const cues = futureWalkCues([part(10), part(5)], startedAt, now);
  expect(cues.map((cue) => cue.tag)).toEqual(['gram-walk-2']);
});

describe('telling the walk why rows will not arrive', () => {
  const sub = { endpoint: 'https://push.example/x', keys: { p256dh: 'p', auth: 'a' } };
  const realFetch = global.fetch;
  afterEach(() => {
    global.fetch = realFetch;
  });

  it.each([
    [503, 'unconfigured'],
    [400, 'server'],
  ])('names a %s from the site', async (status, problem) => {
    const { publishWalkPush, walkPushProblem, walkPushArmed } = jest.requireActual('@/lib/walkPush');
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status }) as unknown as typeof fetch;
    expect(await publishWalkPush(sub, [part(10), part(5)], Date.now())).toBe(false);
    expect(walkPushArmed()).toBe(false);
    expect(walkPushProblem()).toBe(problem);
  });

  it('clears the problem once the site accepts the walk', async () => {
    const { publishWalkPush, walkPushProblem, walkPushArmed } = jest.requireActual('@/lib/walkPush');
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 }) as unknown as typeof fetch;
    expect(await publishWalkPush(sub, [part(10)], Date.now())).toBe(true);
    expect(walkPushArmed()).toBe(true);
    expect(walkPushProblem()).toBeNull();
  });

  it('sends a test as one flagged request that does not arm the walk', async () => {
    const { sendTestWalkPush } = jest.requireActual('@/lib/walkPush');
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    global.fetch = fetchMock as unknown as typeof fetch;
    expect(await sendTestWalkPush(sub)).toBe(true);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ test: true, subscription: sub });
  });

  it('reports a missing notification API as unsupported', async () => {
    const { prepareWalkPush, walkPushProblem } = jest.requireActual('@/lib/walkPush');
    const saved = (globalThis as { Notification?: unknown }).Notification;
    delete (globalThis as { Notification?: unknown }).Notification;
    try {
      expect(await prepareWalkPush()).toBeNull();
      expect(walkPushProblem()).toBe('unsupported');
    } finally {
      if (saved) (globalThis as { Notification?: unknown }).Notification = saved;
    }
  });
});

it('opens the cue store with strong reads, so a row just claimed is not skipped', () => {
  for (const name of ['walk-schedule', 'walk-schedule-background', 'walk-due']) {
    const source = readFileSync(resolve(__dirname, `../../../netlify/functions/${name}.mjs`), 'utf8');
    expect(source).toContain("consistency: 'strong'");
  }
});
