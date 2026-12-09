import { useEffect, useRef, useState } from 'react';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import Constants from 'expo-constants';
import { finishDropboxConnect, uploadToDropbox } from '@/lib/dropbox';
import { buildBackup, serialiseBackup, summarise } from '@/store/backup';
import { useStore } from '@/store/useStore';
import { Button, Dim, Screen } from '@/ui/components';

/** Where Dropbox sends the user back after sign-in. Finishes the connection, saves once, leaves. */
export default function DropboxReturnScreen() {
  const { code, error } = useLocalSearchParams<{ code?: string; error?: string }>();
  const [failed, setFailed] = useState(false);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    void (async () => {
      if (!code || error || !(await finishDropboxConnect(code))) {
        setFailed(true);
        return;
      }
      const { exportState, recordExport } = useStore.getState();
      const state = exportState();
      const now = Date.now();
      const text = serialiseBackup(buildBackup(state, Constants.expoConfig?.version ?? '0.0.0', now));
      if ((await uploadToDropbox(text)) === 'ok') recordExport(now, summarise(state).loggedSets);
      router.replace('/profile');
    })();
  }, [code, error]);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Dropbox' }} />
      {failed ? (
        <>
          <Dim testID="dropbox-failed">Dropbox was not connected. Nothing was changed.</Dim>
          <Button label="Back to profile" onPress={() => router.replace('/profile')} />
        </>
      ) : (
        <Dim>Connecting to Dropbox…</Dim>
      )}
    </Screen>
  );
}
