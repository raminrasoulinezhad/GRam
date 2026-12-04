import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack, router, type Href } from 'expo-router';
import {
  WALK_DONE_CUE,
  formatIncline,
  formatSpeed,
  partRemaining,
  walkPartIndex,
  walkSeconds,
} from '@/lib/walk';
import { postWalkCue } from '@/lib/walkCue';
import { useStore } from '@/store/useStore';
import { Button, Dim, Empty, Screen } from '@/ui/components';
import { theme } from '@/ui/theme';

function clock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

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
        <Text style={s.clock}>{clock(Math.min(elapsed, total))}</Text>
        <Dim>of {clock(total)}</Dim>

        <View style={s.cue}>
          <Text style={s.cueLabel}>{over ? 'FINISHED' : `PART ${index + 1} OF ${active.parts.length}`}</Text>
          <Text style={s.cueBody}>
            {over
              ? WALK_DONE_CUE
              : `Set incline to ${formatIncline(part.incline)} and speed to ${formatSpeed(part.speedMph)}.`}
          </Text>
          {over ? null : (
            <Dim>{clock(partRemaining(active.parts, elapsed))} left in this part</Dim>
          )}
        </View>

        {active.parts.map((p, i) => (
          <Text
            key={p.id}
            style={[s.row, i === index && s.rowNow, i < index && s.rowDone]}
          >
            {i + 1}. {p.minutes} min · {formatIncline(p.incline)} · {formatSpeed(p.speedMph)}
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
