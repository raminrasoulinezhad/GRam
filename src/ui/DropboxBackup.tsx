import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { relativeTime } from '@/lib/format';
import { BACKUP_FILENAME } from '@/store/backup';
import { disconnectDropbox, isDropboxSupported, startDropboxConnect } from '@/lib/dropbox';
import { Button, Dim } from './components';
import { theme } from './theme';
import { saveToDropbox, useDropboxConnected, useDropboxStatus } from './useDropboxBackup';

/** The Dropbox section of the backup card: the hands-free option that also works on iPhone. */
export function DropboxBackup() {
  const connected = useDropboxConnected();
  const status = useDropboxStatus();
  const [saving, setSaving] = useState(false);
  if (!isDropboxSupported()) return null;

  return (
    <View style={s.box} testID="dropbox-backup">
      <Text style={s.title}>Dropbox</Text>
      <Bullets
        items={
          connected
            ? [`Saves ${BACKUP_FILENAME} to Dropbox › Apps after every change.`, 'Only while GRam is open.']
            : ['Sign in to your own Dropbox once.', 'Every change is then saved there.', 'GRam only sees its own folder.']
        }
      />
      {connected ? (
        <>
          <StatusLine saving={saving} lastOk={status.lastOk} failed={status.failed} />
          <View style={s.actions}>
            <Button
              label={saving ? 'Saving…' : 'Save now'}
              testID="dropbox-save"
              disabled={saving}
              style={{ flex: 1 }}
              onPress={() => {
                setSaving(true);
                void saveToDropbox().finally(() => setSaving(false));
              }}
            />
            <Button
              label="Disconnect"
              variant="secondary"
              testID="dropbox-off"
              onPress={disconnectDropbox}
            />
          </View>
        </>
      ) : (
        <Button
          label="Connect Dropbox"
          testID="dropbox-on"
          onPress={() => void startDropboxConnect()}
        />
      )}
    </View>
  );
}

/** Short lines with a dot in front: the backup card's way of not writing paragraphs. */
export function Bullets({ items }: { items: string[] }) {
  return (
    <View style={{ marginBottom: theme.space(2), gap: 2 }}>
      {items.map((t) => (
        <Dim key={t}>• {t}</Dim>
      ))}
    </View>
  );
}

/** Green when the latest save reached Dropbox, red when it did not. */
function StatusLine({ saving, lastOk, failed }: { saving: boolean; lastOk: number | null; failed: boolean }) {
  const [icon, color, text] = saving
    ? (['sync-circle', theme.color.textDim, 'Saving to Dropbox…'] as const)
    : failed
      ? ([
          'close-circle',
          theme.color.danger,
          `Last save failed (offline?). It retries on your next change, or tap Save now.${lastOk ? ` Last good save ${relativeTime(lastOk)}.` : ''}`,
        ] as const)
      : lastOk
        ? (['checkmark-circle', theme.color.accent, `Saved to Dropbox ${relativeTime(lastOk)}.`] as const)
        : (['alert-circle', theme.color.warn, 'Not saved to Dropbox yet. Tap Save now.'] as const);
  return (
    <View style={s.status} testID={saving ? 'dropbox-saving' : failed ? 'dropbox-failed' : lastOk ? 'dropbox-ok' : 'dropbox-none'}>
      <Ionicons name={icon} size={16} color={color} />
      <Dim style={{ flex: 1, color }}>{text}</Dim>
    </View>
  );
}

const s = StyleSheet.create({
  status: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.space(2), marginBottom: theme.space(2) },
  actions: { flexDirection: 'row', gap: theme.space(2) },
  // The same frame as the Local part under it in BackupCard.
  box: {
    padding: theme.space(3),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.color.border,
  },
  title: {
    color: theme.color.text,
    fontSize: theme.font.h3,
    fontWeight: '800',
    marginBottom: theme.space(2),
  },
});
