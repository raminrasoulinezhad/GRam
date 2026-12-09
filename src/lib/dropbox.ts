import { Platform } from 'react-native';

/**
 * Hands-free backup into the user's own Dropbox.
 *
 * Each user signs in to their own account; the app key below only names this app to Dropbox,
 * and it is public by design (PKCE, no secret). The app has "App folder" access, so it can see
 * `Apps/<app name>/` in the user's Dropbox and nothing else.
 *
 * The refresh token lives in localStorage under its own key, deliberately outside the persisted
 * store: it is a credential, and the store is what gets exported into backup files.
 */
export const DROPBOX_APP_KEY = 'm6xppoogt4q9phg';
const TOKEN_KEY = 'gram-dropbox';
const VERIFIER_KEY = 'gram-dropbox-verifier';
const BACKUP_PATH = '/gram-backup.json';
const LAST_OK_KEY = 'gram-dropbox-last-ok';

export type UploadResult = 'ok' | 'revoked' | 'error';

let cached: { token: string; expires: number } | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

/** What the card shows: when a save last reached Dropbox, and whether the latest one failed. */
export type DropboxStatus = { lastOk: number | null; failed: boolean };

function readLastOk(): number | null {
  try {
    const v = Number(localStorage.getItem(LAST_OK_KEY));
    return v > 0 ? v : null;
  } catch {
    return null;
  }
}

// One object, replaced on change, so useSyncExternalStore sees a stable snapshot.
let status: DropboxStatus | null = null;

export function getDropboxStatus(): DropboxStatus {
  return (status ??= { lastOk: readLastOk(), failed: false });
}

function setStatus(result: UploadResult) {
  if (result === 'ok') {
    const now = Date.now();
    try {
      localStorage.setItem(LAST_OK_KEY, String(now));
    } catch {
      // The time only feeds the status line; the upload itself succeeded.
    }
    status = { lastOk: now, failed: false };
  } else {
    status = { lastOk: getDropboxStatus().lastOk, failed: result === 'error' };
  }
  notify();
}

export function subscribeDropbox(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Both run at the app root on every render: touching localStorage throws where the browser
// blocks storage, and a throw there blanks the app for everyone, Dropbox or not.
export function isDropboxSupported(): boolean {
  try {
    return (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof localStorage !== 'undefined' &&
      !!globalThis.crypto?.subtle
    );
  } catch {
    return false;
  }
}

export function isDropboxConnected(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(TOKEN_KEY) !== null;
  } catch {
    return false;
  }
}

function redirectUri(): string {
  return `${window.location.origin}/dropbox`;
}

function base64Url(bytes: Uint8Array): string {
  let s = '';
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Sends the browser to Dropbox's sign-in. It comes back to /dropbox with a code. */
export async function startDropboxConnect(): Promise<void> {
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  localStorage.setItem(VERIFIER_KEY, verifier);
  const params = new URLSearchParams({
    client_id: DROPBOX_APP_KEY,
    response_type: 'code',
    code_challenge: base64Url(new Uint8Array(digest)),
    code_challenge_method: 'S256',
    token_access_type: 'offline',
    redirect_uri: redirectUri(),
  });
  window.location.assign(`https://www.dropbox.com/oauth2/authorize?${params}`);
}

/** Trades the code Dropbox returned for a long-lived refresh token. */
export async function finishDropboxConnect(code: string): Promise<boolean> {
  const verifier = localStorage.getItem(VERIFIER_KEY);
  if (verifier === null) return false;
  try {
    const res = await fetch('https://api.dropboxapi.com/oauth2/token', {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: DROPBOX_APP_KEY,
        code_verifier: verifier,
        redirect_uri: redirectUri(),
      }),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { refresh_token?: string; access_token?: string; expires_in?: number };
    if (!json.refresh_token) return false;
    localStorage.setItem(TOKEN_KEY, json.refresh_token);
    localStorage.removeItem(VERIFIER_KEY);
    if (json.access_token) {
      cached = { token: json.access_token, expires: Date.now() + (json.expires_in ?? 0) * 1000 };
    }
    notify();
    return true;
  } catch {
    return false;
  }
}

export function disconnectDropbox(): void {
  const token = cached?.token;
  cached = null;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(LAST_OK_KEY);
  status = null;
  notify();
  // Best effort: the token is already forgotten here, this also kills it at Dropbox's end.
  if (token) {
    void fetch('https://api.dropboxapi.com/2/auth/token/revoke', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => undefined);
  }
}

/** A current access token, refreshed when needed. null means the connection is gone for good. */
async function accessToken(): Promise<string | null | 'error'> {
  if (cached && cached.expires - 60_000 > Date.now()) return cached.token;
  const refresh = localStorage.getItem(TOKEN_KEY);
  if (refresh === null) return null;
  try {
    const res = await fetch('https://api.dropboxapi.com/oauth2/token', {
      method: 'POST',
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refresh, client_id: DROPBOX_APP_KEY }),
    });
    // 400 here is invalid_grant: the user revoked the app, or the token is otherwise dead.
    if (res.status === 400 || res.status === 401) return null;
    if (!res.ok) return 'error';
    const json = (await res.json()) as { access_token: string; expires_in: number };
    cached = { token: json.access_token, expires: Date.now() + json.expires_in * 1000 };
    return cached.token;
  } catch {
    return 'error';
  }
}

/** Overwrites the one backup file in the app folder. 'revoked' also disconnects. */
export async function uploadToDropbox(text: string): Promise<UploadResult> {
  const result = await upload(text, false);
  setStatus(result);
  return result;
}

async function upload(text: string, retried: boolean): Promise<UploadResult> {
  const token = await accessToken();
  if (token === 'error') return 'error';
  if (token === null) {
    disconnectDropbox();
    return 'revoked';
  }
  try {
    const res = await fetch('https://content.dropboxapi.com/2/files/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/octet-stream',
        'Dropbox-API-Arg': JSON.stringify({ path: BACKUP_PATH, mode: 'overwrite', mute: true }),
      },
      body: text,
    });
    // A 401 can be a token that expired early; the refresh in the retry decides if it is revoked.
    if (res.status === 401) {
      cached = null;
      return retried ? 'error' : upload(text, true);
    }
    return res.ok ? 'ok' : 'error';
  } catch {
    return 'error';
  }
}
