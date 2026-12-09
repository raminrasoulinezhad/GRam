import { useEffect, useRef, useSyncExternalStore } from 'react';
import Constants from 'expo-constants';
import { buildBackup, serialiseBackup, summarise } from '@/store/backup';
import { useStore } from '@/store/useStore';
import {
  isDropboxConnected,
  isDropboxSupported,
  subscribeDropbox,
  uploadToDropbox,
} from '@/lib/dropbox';

const DEBOUNCE_MS = 2_000;

export function useDropboxConnected(): boolean {
  return useSyncExternalStore(subscribeDropbox, () => isDropboxSupported() && isDropboxConnected());
}

/** Uploads the backup to Dropbox a moment after the data changes. Mounted once at the root. */
export function useDropboxBackup(): void {
  const plans = useStore((s) => s.plans);
  const sessions = useStore((s) => s.sessions);
  const walk = useStore((s) => s.walk);
  const activeWalk = useStore((s) => s.activeWalk);
  const walkLog = useStore((s) => s.walkLog);
  const exportState = useStore((s) => s.exportState);
  const recordExport = useStore((s) => s.recordExport);
  const connected = useDropboxConnected();

  /** Skips the upload triggered by simply opening the app, which would change nothing. */
  const primed = useRef(false);

  useEffect(() => {
    if (!connected) return;
    if (!primed.current) {
      primed.current = true;
      return;
    }
    const timer = setTimeout(() => {
      void (async () => {
        const state = exportState();
        const now = Date.now();
        const text = serialiseBackup(buildBackup(state, Constants.expoConfig?.version ?? '0.0.0', now));
        // 'error' (offline, Dropbox down) stays connected: the next change tries again.
        if ((await uploadToDropbox(text)) === 'ok') recordExport(now, summarise(state).loggedSets);
      })();
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [plans, sessions, walk, activeWalk, walkLog, connected, exportState, recordExport]);
}
