import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack, router, type Href } from 'expo-router';
import {
  WALK_DONE_CUE,
  formatIncline,
  formatSpeed,
  partSpan,
  partRemaining,
  walkPartIndex,
  walkSeconds,
} from '@/lib/walk';
import { formatClock } from '@/lib/format';
import { postWalkCue } from '@/lib/walkCue';
import { WALK_PUSH_PROBLEM_TEXT, walkPushProblem, walkPushProblemDetail } from '@/lib/walkPush';
import { useStore } from '@/store/useStore';
import { Button, Dim, Empty, Screen } from '@/ui/components';
import { theme } from '@/ui/theme';

export default function WalkRunScreen() {
  const active = useStore((s) => s.activeWalk);
  const finishWalk = useStore((s) => s.finishWalk);
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(() => Date.now());
  const seen = useRef(false);

  useEffect(() => {
    if (active) seen.current = true;
    else if (seen.current) router.replace('/' as Href);
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);

  if (!active) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Weird walking' }} />
        <Empty title="No walk in progress" hint="Start Weird walking from My week." />
      </Screen>
    );
  }

  const elapsed = Math.max(0, Math.floor((now - active.startedAt) / 1000));
  const total = walkSeconds(active.parts);
  const index = walkPartIndex(active.parts, elapsed);
  const part = active.parts[Math.min(index, active.parts.length - 1)];
  const over = index >= active.parts.length;

  function stop() {
    postWalkCue(WALK_DONE_CUE, 'done');
    finishWalk();
    router.replace('/');
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Weird walking' }} />
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.kicker}>OVERALL</Text>
        <Text style={s.clock}>{formatClock(Math.min(elapsed, total))}</Text>
        <Dim>of {formatClock(total)}</Dim>

        {/* Read every second with the clock, so it appears once the site has answered. */}
        {walkPushProblem() && !over ? (
          <View style={s.warn} testID="walk-push-problem">
            <Text style={s.warnTitle}>Background alerts are off</Text>
            <Dim>{WALK_PUSH_PROBLEM_TEXT[walkPushProblem()!]}</Dim>
            {/* The site's own words, so a setup problem can be read off the phone. */}
            {walkPushProblemDetail() ? (
              <Text style={s.warnDetail} selectable testID="walk-push-detail">
                {walkPushProblemDetail()}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View style={s.cue}>
          <Text style={s.cueLabel}>{over ? 'FINISHED' : partSpan(active.parts, index)}</Text>
          <Text style={s.cueBody}>
            {over
              ? WALK_DONE_CUE
              : `Set incline to ${formatIncline(part.incline)} and speed to ${formatSpeed(part.speedMph)}.`}
          </Text>
          {over ? null : (
            <Dim>{formatClock(partRemaining(active.parts, elapsed))} left</Dim>
          )}
        </View>

        {active.parts.map((p, i) => (
          <Text
            key={p.id}
            style={[s.row, i === index && s.rowNow, i < index && s.rowDone]}
          >
            {partSpan(active.parts, i)} · {formatIncline(p.incline)} · {formatSpeed(p.speedMph)}
            {i < index ? '  done' : i === index ? '  now' : ''}
          </Text>
        ))}
      </ScrollView>
      <View style={[s.footer, { paddingBottom: theme.space(4) + insets.bottom }]}>
        <Button label="Finish walk" onPress={stop} testID="finish-walk" />
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: theme.space(4), gap: theme.space(2), paddingBottom: theme.space(6) },
  kicker: {
    color: theme.color.textFaint,
    fontSize: theme.font.tiny,
    fontWeight: '800',
    letterSpacing: 1,
  },
  clock: { color: theme.color.text, fontSize: 56, fontWeight: '800', letterSpacing: -1 },
  cue: {
    marginTop: theme.space(2),
    padding: theme.space(3),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.color.accent,
    backgroundColor: theme.color.accentDim,
    gap: theme.space(1),
  },
  cueLabel: {
    color: theme.color.accent,
    fontSize: theme.font.tiny,
    fontWeight: '800',
    letterSpacing: 1,
  },
  cueBody: { color: theme.color.text, fontSize: theme.font.h3, fontWeight: '700' },
  warn: {
    marginTop: theme.space(2),
    padding: theme.space(3),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.color.warn,
    gap: theme.space(1),
  },
  warnTitle: { color: theme.color.warn, fontSize: theme.font.body, fontWeight: '800' },
  warnDetail: { color: theme.color.textFaint, fontSize: theme.font.tiny, fontFamily: 'monospace' },
  row: { color: theme.color.textFaint, fontSize: theme.font.small },
  rowNow: { color: theme.color.text, fontWeight: '700' },
  rowDone: { color: theme.color.textDim },
  footer: {
    padding: theme.space(4),
    borderTopWidth: 1,
    borderTopColor: theme.color.border,
    backgroundColor: theme.color.surface,
  },
});
