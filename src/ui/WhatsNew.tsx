import { useEffect } from 'react';
import type { VersionSeen } from '@/store/migrations';
import { useStore } from '@/store/useStore';
import { useConfirm } from './confirm';

export type Notice = { version: string; title: string; message: string };

/**
 * One-time "what's new" popups, oldest first. Add one only for a release worth interrupting
 * someone for; most releases get none. `version` is the release the notice ships in.
 */
export const NOTICES: Notice[] = [
  {
    version: '1.10.24',
    title: 'New: workout clock',
    message:
      'The top of a workout now shows how long you have been going, as a clock that ticks every second.',
  },
  {
    version: '1.10.30',
    title: 'New: holiday themes',
    message:
      "On Canadian holidays GRam now wears the day's colours, from Canada Day red to Christmas green, then goes back to your own look the next day. You can turn this off in Profile, under Look.",
  },
];

/** -1, 0 or 1, comparing "1.10.2" style versions number by number. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return Math.sign(d);
  }
  return 0;
}

/**
 * The newest notice, if this user has not dismissed it and was here before it shipped.
 *
 * A fresh install records its own version first, so it is never told about what it always had.
 * An empty history means the store has not loaded yet - nothing is shown until it has.
 * Only the newest is shown: someone several releases behind gets one popup, not a queue.
 */
export function pendingNotice(
  history: VersionSeen[],
  seen: string | null,
  notices: Notice[] = NOTICES,
): Notice | null {
  const latest = notices[notices.length - 1];
  const first = history[0]?.version;
  if (!latest || !first || seen === latest.version) return null;
  return compareVersions(first, latest.version) < 0 ? latest : null;
}

/** Shows the pending notice once. Only pressing the button marks it seen. */
export function WhatsNew() {
  const confirm = useConfirm();
  const notice = useStore((s) => pendingNotice(s.versionHistory, s.settings.seenNotice));
  const updateSettings = useStore((s) => s.updateSettings);

  useEffect(() => {
    if (!notice) return;
    void confirm({
      title: notice.title,
      message: notice.message,
      confirmLabel: 'Got it',
      cancelLabel: null,
    }).then((ok) => {
      if (ok) updateSettings({ seenNotice: notice.version });
    });
  }, [notice, confirm, updateSettings]);

  return null;
}
