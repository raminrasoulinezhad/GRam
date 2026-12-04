import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack, router } from 'expo-router';
import {
  WALK_INCLINES,
  WALK_MINUTES,
  WALK_SPEEDS,
  formatIncline,
  formatSpeed,
  partSpan,
  walkMinutes,
} from '@/lib/walk';
import { useStore } from '@/store/useStore';
import { Button, Card, Dim, Empty, Screen } from '@/ui/components';
import { useConfirm } from '@/ui/confirm';
import { useStartWalk } from '@/ui/useStartWalk';
import { WheelField } from '@/ui/WheelField';
import { theme } from '@/ui/theme';

export default function WalkEditorScreen() {
  const walk = useStore((s) => s.walk);
  const active = useStore((s) => s.activeWalk);
  const updateWalkPart = useStore((s) => s.updateWalkPart);
  const addWalkPart = useStore((s) => s.addWalkPart);
  const removeWalkPart = useStore((s) => s.removeWalkPart);
  const deleteWalk = useStore((s) => s.deleteWalk);
  const start = useStartWalk();
  const confirm = useConfirm();
  const insets = useSafeAreaInsets();

  if (!walk) {
    return (
      <Screen>
        <Empty title="No walk yet" hint="Add Weird walking from My week." />
      </Screen>
    );
  }

  const total = walkMinutes(walk.parts);

  async function handleDelete() {
    if (useStore.getState().activeWalk) {
      await confirm({
        title: 'This walk is in progress',
        message: 'Finish it before deleting the plan. The walk you are on is kept either way.',
        confirmLabel: 'OK',
        cancelLabel: null,
      });
      return;
    }
    const ok = await confirm({
      title: 'Delete Weird walking?',
      message: 'It leaves My week. Walks you have already finished stay in History.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    deleteWalk();
    router.replace('/');
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Weird walking' }} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={s.label}>TOTAL</Text>
          <Text style={s.total} testID="walk-total">{total} min</Text>
          <Dim>Set the time, slope, and speed of each row. The table shows when each one runs.</Dim>
        </Card>

        {active ? (
          <Dim>This walk is in progress. Changes here apply the next time you start it.</Dim>
        ) : null}

        <View style={s.row}>
          <Text style={[s.head, s.time]}>Time</Text>
          <Text style={[s.head, s.slope]}>Slope</Text>
          <Text style={[s.head, s.speed]}>Speed</Text>
          <View style={s.remove} />
        </View>
        {walk.parts.map((part) => (
          <View key={part.id} style={s.row}>
            <View style={s.time}>
              <WheelField
                value={part.minutes}
                values={WALK_MINUTES}
                onChange={(minutes) => updateWalkPart(part.id, { minutes })}
                suffix="min"
                title="Time"
                compact
                testID={`walk-time-${part.id}`}
              />
            </View>
            <View style={s.slope}>
              <WheelField
                value={part.incline}
                values={WALK_INCLINES}
                onChange={(incline) => updateWalkPart(part.id, { incline })}
                format={formatIncline}
                title="Slope"
                compact
                testID={`walk-incline-${part.id}`}
              />
            </View>
            <View style={s.speed}>
              <WheelField
                value={part.speedMph}
                values={WALK_SPEEDS}
                onChange={(speedMph) => updateWalkPart(part.id, { speedMph })}
                format={formatSpeed}
                title="Speed"
                compact
                testID={`walk-speed-${part.id}`}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove"
              disabled={walk.parts.length === 1}
              onPress={() => removeWalkPart(part.id)}
              testID={`remove-part-${part.id}`}
              style={s.remove}
            >
              <Text style={[s.removeLabel, walk.parts.length === 1 && s.removeOff]}>Remove</Text>
            </Pressable>
          </View>
        ))}

        <Button label="+ Add part" variant="secondary" onPress={addWalkPart} testID="add-part" />

        <Card>
          <Text style={s.label}>WHEN IT RUNS</Text>
          <View style={s.tableHead}>
            <Text style={[s.head, s.when]}>Start–end</Text>
            <Text style={[s.head, s.speedCol]}>Speed</Text>
            <Text style={[s.head, s.slopeCol]}>Slope</Text>
          </View>
          {walk.parts.map((part, index) => (
            <View key={part.id} style={s.tableRow}>
              <Text style={[s.cell, s.when]}>{partSpan(walk.parts, index)}</Text>
              <Text style={[s.cell, s.speedCol]}>{formatSpeed(part.speedMph)}</Text>
              <Text style={[s.cell, s.slopeCol]}>{formatIncline(part.incline)}</Text>
            </View>
          ))}
        </Card>

        <View style={s.danger}>
          <Button
            label="Delete this walk"
            variant="danger"
            onPress={() => void handleDelete()}
            testID="delete-walk"
          />
        </View>
      </ScrollView>
      <View style={[s.footer, { paddingBottom: theme.space(4) + insets.bottom }]}>
        <Button
          label={active ? 'Resume this walk' : 'Start this walk'}
          onPress={() => void start()}
          testID="start-walk"
        />
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: theme.space(4), gap: theme.space(3), paddingBottom: theme.space(6) },
  label: {
    color: theme.color.textFaint,
    fontSize: theme.font.tiny,
    fontWeight: '800',
    letterSpacing: 1,
  },
  total: { color: theme.color.text, fontSize: theme.font.h1, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.space(2) },
  time: { flex: 2, minWidth: 0 },
  slope: { flex: 2, minWidth: 0 },
  speed: { flex: 5, minWidth: 0 },
  head: {
    color: theme.color.textFaint,
    fontSize: theme.font.tiny,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  tableHead: {
    flexDirection: 'row',
    gap: theme.space(2),
    marginTop: theme.space(2),
    paddingBottom: theme.space(1),
    borderBottomWidth: 1,
    borderBottomColor: theme.color.border,
  },
  tableRow: { flexDirection: 'row', gap: theme.space(2), paddingTop: theme.space(2) },
  when: { flex: 1.4 },
  speedCol: { flex: 1.6 },
  slopeCol: { flex: 0.8 },
  cell: { color: theme.color.text, fontSize: theme.font.small, fontWeight: '600' },
  remove: { width: 58, paddingVertical: theme.space(2) },
  removeLabel: { color: theme.color.danger, fontSize: theme.font.tiny, fontWeight: '700' },
  removeOff: { color: theme.color.textFaint },
  danger: {
    marginTop: theme.space(6),
    paddingTop: theme.space(4),
    borderTopWidth: 1,
    borderTopColor: theme.color.border,
  },
  footer: {
    padding: theme.space(4),
    borderTopWidth: 1,
    borderTopColor: theme.color.border,
    backgroundColor: theme.color.surface,
  },
});
