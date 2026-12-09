import { useEffect, useRef, useState } from 'react';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { finishDropboxConnect } from '@/lib/dropbox';
import { Button, Dim, Screen } from '@/ui/components';
import { saveToDropbox } from '@/ui/useDropboxBackup';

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
      await saveToDropbox();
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
