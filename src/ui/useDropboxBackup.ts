import { useEffect, useRef, useSyncExternalStore } from 'react';
import Constants from 'expo-constants';
import { buildBackup, serialiseBackup, summarise } from '@/store/backup';
import { useStore } from '@/store/useStore';
import {
  getDropboxStatus,
  isDropboxConnected,
  isDropboxSupported,
  subscribeDropbox,
  uploadToDropbox,
  type DropboxStatus,
  type UploadResult,
} from '@/lib/dropbox';

const DEBOUNCE_MS = 2_000;

export function useDropboxConnected(): boolean {
  return useSyncExternalStore(subscribeDropbox, () => isDropboxSupported() && isDropboxConnected());
}

export function useDropboxStatus(): DropboxStatus {
  return useSyncExternalStore(subscribeDropbox, getDropboxStatus);
}

/**
 * Builds the backup from the current data and uploads it.
 *
 * Never an empty one. The upload replaces the single file that is there, and an app with nothing
 * in it is usually a new phone whose owner is about to want that file.
 */
export async function saveToDropbox(): Promise<UploadResult | 'empty'> {
  const { exportState, recordExport } = useStore.getState();
  const state = exportState();
  if (!state.plans.length && !state.sessions.length && !state.walk && !state.walkLog.length) {
    return 'empty';
  }
  const now = Date.now();
  const text = serialiseBackup(buildBackup(state, Constants.expoConfig?.version ?? '0.0.0', now));
  const result = await uploadToDropbox(text);
  if (result === 'ok') recordExport(now, summarise(state).loggedSets);
  return result;
}

/** Uploads the backup to Dropbox a moment after the data changes. Mounted once at the root. */
export function useDropboxBackup(): void {
  const plans = useStore((s) => s.plans);
  const sessions = useStore((s) => s.sessions);
  const walk = useStore((s) => s.walk);
  const activeWalk = useStore((s) => s.activeWalk);
  const walkLog = useStore((s) => s.walkLog);
  const connected = useDropboxConnected();

  /** Skips the upload triggered by simply opening the app, which would change nothing. */
  const primed = useRef(false);

  useEffect(() => {
    if (!connected) return;
    if (!primed.current) {
      primed.current = true;
      return;
    }
    // 'error' (offline, Dropbox down) stays connected: the next change tries again.
    const timer = setTimeout(() => void saveToDropbox(), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [plans, sessions, walk, activeWalk, walkLog, connected]);
}
