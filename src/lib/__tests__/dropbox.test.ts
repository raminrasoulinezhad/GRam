import {
  finishDropboxConnect,
  isDropboxConnected,
  uploadToDropbox,
  disconnectDropbox,
  getDropboxStatus,
} from '@/lib/dropbox';

const mem = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};
(globalThis as any).window = { location: { origin: 'https://grambygram.netlify.app' } };

const fetchMock = jest.fn();
(globalThis as any).fetch = fetchMock;

const reply = (status: number, body: unknown = {}) =>
  Promise.resolve({ status, ok: status < 300, json: () => Promise.resolve(body) });

beforeEach(() => {
  mem.clear();
  fetchMock.mockReset().mockReturnValue(reply(200));
  disconnectDropbox(); // drops the access token cached by the previous test
  fetchMock.mockReset();
});

test('connect stores the refresh token, upload overwrites the one file', async () => {
  mem.set('gram-dropbox-verifier', 'v');
  fetchMock.mockReturnValueOnce(reply(200, { refresh_token: 'r', access_token: 'a', expires_in: 14400 }));
  expect(await finishDropboxConnect('code')).toBe(true);
  expect(isDropboxConnected()).toBe(true);
  expect(String(fetchMock.mock.calls[0][1].body)).toContain('redirect_uri=https%3A%2F%2Fgrambygram.netlify.app%2Fdropbox');

  fetchMock.mockReturnValueOnce(reply(200));
  expect(await uploadToDropbox('{}')).toBe('ok');
  const [url, init] = fetchMock.mock.calls[1];
  expect(url).toBe('https://content.dropboxapi.com/2/files/upload');
  expect(init.headers.Authorization).toBe('Bearer a');
  expect(JSON.parse(init.headers['Dropbox-API-Arg'])).toMatchObject({ path: '/gram-backup.json', mode: 'overwrite' });
});

test('a revoked refresh token disconnects', async () => {
  mem.set('gram-dropbox', 'dead');
  fetchMock.mockReturnValueOnce(reply(400, { error: 'invalid_grant' }));
  expect(await uploadToDropbox('{}')).toBe('revoked');
  expect(isDropboxConnected()).toBe(false);
});

test('a network failure keeps the connection', async () => {
  mem.set('gram-dropbox', 'r');
  fetchMock.mockReturnValueOnce(Promise.reject(new Error('offline')));
  expect(await uploadToDropbox('{}')).toBe('error');
  expect(isDropboxConnected()).toBe(true);
});

test('a 401 on upload refreshes once and retries', async () => {
  mem.set('gram-dropbox', 'r');
  fetchMock
    .mockReturnValueOnce(reply(200, { access_token: 'a1', expires_in: 14400 }))
    .mockReturnValueOnce(reply(401))
    .mockReturnValueOnce(reply(200, { access_token: 'a2', expires_in: 14400 }))
    .mockReturnValueOnce(reply(200));
  expect(await uploadToDropbox('{}')).toBe('ok');
  expect(fetchMock.mock.calls[3][1].headers.Authorization).toBe('Bearer a2');
});

test('blocked storage reads as not connected instead of crashing the app', () => {
  const saved = (globalThis as any).localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get: () => {
      throw new Error('SecurityError');
    },
  });
  expect(isDropboxConnected()).toBe(false);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: saved });
});

test('status goes green on a save, red on a failure, and keeps the last good time', async () => {
  mem.set('gram-dropbox', 'r');
  expect(getDropboxStatus()).toEqual({ lastOk: null, failed: false });
  fetchMock
    .mockReturnValueOnce(reply(200, { access_token: 'a', expires_in: 14400 }))
    .mockReturnValueOnce(reply(200));
  await uploadToDropbox('{}');
  const ok = getDropboxStatus();
  expect(ok.failed).toBe(false);
  expect(ok.lastOk).toEqual(expect.any(Number));

  fetchMock.mockReturnValueOnce(reply(500));
  await uploadToDropbox('{}');
  expect(getDropboxStatus()).toEqual({ lastOk: ok.lastOk, failed: true });
});
