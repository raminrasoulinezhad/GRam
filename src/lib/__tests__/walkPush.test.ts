import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import nodeCrypto from 'node:crypto';
import { bytesToBase64Url } from '@/lib/pushCrypto';
import { futureWalkCues, walkPushMessage } from '@/lib/walkPush';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ece = require('http_ece');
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
  const message = walkPushMessage('Set incline to 4', 'https://gram.example/walk-run');
  const send = readFileSync(resolve(__dirname, '../../../netlify/functions/pushSend.mjs'), 'utf8');
  expect(message.web_push).toBe(8030);
  expect(message.notification.navigate).toBe('https://gram.example/walk-run');
  expect(message.notification).not.toHaveProperty('tag');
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
  const phone = nodeCrypto.createECDH('prime256v1');
  phone.generateKeys();
  const auth = nodeCrypto.randomBytes(16);
  const sub = {
    endpoint: 'https://push.example/x',
    keys: { p256dh: bytesToBase64Url(new Uint8Array(phone.getPublicKey())), auth: bytesToBase64Url(new Uint8Array(auth)) },
  };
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

  it('sends the site only the push address and rows it cannot read', async () => {
    const { publishWalkPush } = jest.requireActual('@/lib/walkPush');
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    global.fetch = fetchMock as unknown as typeof fetch;
    await publishWalkPush(sub, [part(10), part(5)], Date.now());

    // The last call: a walk published before this one is cancelled first.
    const sent = fetchMock.mock.calls[fetchMock.mock.calls.length - 1][1].body as string;
    const request = JSON.parse(sent);
    expect(Object.keys(request).sort()).toEqual(['cues', 'endpoint', 'id']);
    expect(request.id).toMatch(/^[a-f0-9]{32}$/);
    // Neither the keys that open the rows nor the rows' words leave the phone.
    expect(sent).not.toContain(sub.keys.auth);
    expect(sent).not.toContain(sub.keys.p256dh);
    // The exact sentences: random ciphertext can contain a short word like "mph" by chance.
    for (const row of futureWalkCues([part(10), part(5)], Date.now() - 1000, Date.now() - 1000)) {
      expect(sent).not.toContain(row.body);
    }

    const opened = ece.decrypt(Buffer.from(request.cues[0].payload, 'base64url'), {
      version: 'aes128gcm',
      privateKey: phone,
      authSecret: auth.toString('base64url'),
    });
    expect(JSON.parse(opened.toString('utf8')).notification.body).toMatch(/incline/i);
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
  for (const name of ['walk-schedule', 'walk-schedule-background']) {
    const source = readFileSync(resolve(__dirname, `../../../netlify/functions/${name}.mjs`), 'utf8');
    expect(source).toContain("consistency: 'strong'");
  }
});
