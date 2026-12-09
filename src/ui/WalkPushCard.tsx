import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  fetchWalkPushStatus,
  prepareWalkPush,
  sendTestWalkPush,
  walkPushProblem,
  WALK_PUSH_PROBLEM_TEXT,
  type WalkPushStatus,
} from '@/lib/walkPush';
import { Button, Card, Dim, H2 } from './components';
import { theme } from './theme';

/**
 * Temporary: checks that Weird walking's rows can reach the phone while GRam is in the
 * background. Shows yes or no for the site's push key, never the key, and sends one real
 * push through the same path a walk row takes.
 *
 * shortcut: a diagnostic card in Profile. Remove it once background rows are known to work.
 */
export function WalkPushCard() {
  const [status, setStatus] = useState<WalkPushStatus | null | 'checking' | undefined>(undefined);
  const [test, setTest] = useState<string | null>(null);

  async function check() {
    setStatus('checking');
    setStatus(await fetchWalkPushStatus());
  }

  function sendTest() {
    setTest('Asking the phone...');
    // Called inside the tap, before any await: iOS only asks for permission from a gesture.
    void prepareWalkPush().then(async (subscription) => {
      const ok = subscription ? await sendTestWalkPush(subscription) : false;
      const why = walkPushProblem();
      setTest(
        ok
          ? 'Sent. Lock the phone or switch to another app now. A notification should arrive in about 10 seconds.'
          : `Not sent. ${why ? WALK_PUSH_PROBLEM_TEXT[why] : ''}`,
      );
    });
  }

  return (
    <Card testID="walk-push-card">
      <H2>Background alerts</H2>
      <Dim>Checks that Weird walking can notify you while GRam is not on screen.</Dim>

      <Button label="Check the site's push key" variant="secondary" onPress={check} testID="walk-push-check" />
      {status === undefined ? null : (
        <View testID="walk-push-status">
          {status === 'checking' ? (
            <Dim>Checking...</Dim>
          ) : status === null ? (
            <Text style={s.bad}>Could not ask the site.</Text>
          ) : (
            <>
              <Text style={status.configured ? s.good : s.bad}>
                Push key set: {status.configured ? 'yes' : 'no'}
              </Text>
              <Text style={status.keyMatches ? s.good : s.bad}>
                Matches the app: {status.keyMatches ? 'yes' : 'no'}
              </Text>
            </>
          )}
        </View>
      )}

      <Button label="Send test notification" variant="secondary" onPress={sendTest} testID="walk-push-test" />
      {test ? <Dim testID="walk-push-test-result">{test}</Dim> : null}
    </Card>
  );
}

const s = StyleSheet.create({
  good: { color: theme.color.accent, fontSize: theme.font.body, fontWeight: '700' },
  bad: { color: theme.color.warn, fontSize: theme.font.body, fontWeight: '700' },
});
