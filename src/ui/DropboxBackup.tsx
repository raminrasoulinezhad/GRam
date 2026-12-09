import { StyleSheet, Text, View } from 'react-native';
import { BACKUP_FILENAME } from '@/store/backup';
import { disconnectDropbox, isDropboxSupported, startDropboxConnect } from '@/lib/dropbox';
import { Button, Dim } from './components';
import { theme } from './theme';
import { useDropboxConnected } from './useDropboxBackup';

/** The Dropbox section of the backup card: the hands-free option that also works on iPhone. */
export function DropboxBackup() {
  const connected = useDropboxConnected();
  if (!isDropboxSupported()) return null;

  return (
    <View style={s.box} testID="dropbox-backup">
      <Text style={s.title}>{connected ? 'Dropbox backup is on' : 'Back up to Dropbox'}</Text>
      <Dim style={{ marginBottom: theme.space(2) }}>
        {connected
          ? `${BACKUP_FILENAME} in your Dropbox (Apps folder) is updated a couple of seconds after anything changes, whenever GRam is open.`
          : 'Sign in to your own Dropbox once, and every change is saved there on its own. GRam only sees its own folder in your Dropbox.'}
      </Dim>
      {connected ? (
        <Button
          label="Disconnect Dropbox"
          variant="secondary"
          testID="dropbox-off"
          onPress={disconnectDropbox}
        />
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

const s = StyleSheet.create({
  box: {
    marginTop: theme.space(4),
    paddingTop: theme.space(3),
    borderTopWidth: 1,
    borderTopColor: theme.color.border,
  },
  title: {
    color: theme.color.text,
    fontSize: theme.font.small,
    fontWeight: '800',
    marginBottom: theme.space(2),
  },
});
