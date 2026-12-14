import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import { exerciseName } from '@/catalog';
import { countLoggedSets } from '@/analytics/volume';
import { relativeTime } from '@/lib/format';
import { WEEKDAYS, WEEKDAY_LABEL, type Weekday } from '@/store/types';
import { resumableSession, useStore } from '@/store/useStore';
import { Body, Button, Card, Dim, Empty, Screen } from '@/ui/components';
import { Sheet } from '@/ui/Sheet';
import { useStartWalk } from '@/ui/useStartWalk';
import { theme } from '@/ui/theme';

export default function PlansScreen() {
  const plans = useStore((s) => s.plans);
  const activeSessionId = useStore((s) => s.activeSessionId);
  const sessions = useStore((s) => s.sessions);
  const createPlan = useStore((s) => s.createPlan);
  const discardSession = useStore((s) => s.discardSession);
  const walk = useStore((s) => s.walk);
  const activeWalk = useStore((s) => s.activeWalk);
  const addWalk = useStore((s) => s.addWalk);
  const startWalk = useStartWalk();
  /** Whether the sheet that asks for a day is open. */
  const [addingDay, setAddingDay] = useState(false);

  /*
   * Derived from the sessions rather than looked up by the pointer, so a workout outlives
   * losing its bookmark - see resumableSession for the cases where that happens.
   */
  const activeSession = resumableSession(sessions, activeSessionId);
  const nothingRecorded = activeSession !== null && countLoggedSets(activeSession) === 0;
  const used = new Set(plans.map((p) => p.day));
  const free = WEEKDAYS.filter((d) => !used.has(d));

  function handleCreate(day: Weekday) {
    setAddingDay(false);
    router.push(`/plan/${createPlan(day)}`);
  }

  function handleAddWalk() {
    addWalk();
    router.push('/walk' as Href);
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content}>
        {activeSession && nothingRecorded ? (
          <Card testID="empty-workout">
            <Text style={s.resumeName}>{activeSession.planName}</Text>
            <Dim>Nothing recorded yet. Finish drops this workout.</Dim>
            <View style={s.emptyActions}>
              <Button
                label="Finish"
                onPress={() => discardSession(activeSession.id)}
                testID="finish-empty"
              />
              <Button
                label="Keep going"
                variant="secondary"
                onPress={() => router.push(`/session/${activeSession.id}`)}
                testID="resume-empty"
              />
            </View>
          </Card>
        ) : null}

        {activeSession && !nothingRecorded ? (
          <Pressable onPress={() => router.push(`/session/${activeSession.id}`)}>
            <Card style={s.resume}>
              <View style={{ flex: 1 }}>
                <Text style={s.resumeLabel}>WORKOUT IN PROGRESS</Text>
                <Text style={s.resumeName}>{activeSession.planName}</Text>
                <Dim>Started {relativeTime(activeSession.startedAt)}</Dim>
              </View>
              <Ionicons name="chevron-forward" size={22} color={theme.color.accent} />
            </Card>
          </Pressable>
        ) : null}

        <View style={[s.group, s.bordered]} testID="work-days">
          <Text style={s.groupLabel}>WORK DAYS</Text>
          {plans.length === 0 ? (
            <Empty
              title="No training days yet"
              hint="Each plan is one day of your week - Push, Pull, Legs, or whatever suits you. Add one below, then open it at the gym to start."
            />
          ) : null}
          {/*
            * A card is a link and nothing else. Starting, editing and deleting are all on the
            * plan's own page, where you can see the thing you are doing it to.
            */}
          {plans.map((plan) => (
            <Pressable
              key={plan.id}
              accessibilityRole="button"
              onPress={() => router.push(`/plan/${plan.id}`)}
              testID={`open-${plan.id}`}
              style={({ pressed }) => pressed && { opacity: 0.7 }}
            >
              <Card>
                <View style={s.planHeader}>
                  <Text style={[s.planName, { flex: 1 }]}>{WEEKDAY_LABEL[plan.day]}</Text>
                  <Ionicons name="chevron-forward" size={20} color={theme.color.textFaint} />
                </View>
                {plan.items.length > 0 ? (
                  <Body style={s.preview} numberOfLines={2}>
                    {plan.items.map((i) => exerciseName(i.exerciseId)).join(' · ')}
                  </Body>
                ) : null}
              </Card>
            </Pressable>
          ))}
          {/* Gone once all seven days are planned. */}
          {free.length > 0 ? (
            <Button
              label="Add to my week"
              variant="secondary"
              onPress={() => setAddingDay(true)}
              testID="add-to-week"
            />
          ) : null}
        </View>

        <View style={s.group} testID="single-workouts">
          <Text style={s.groupLabel}>SINGLE WORKOUTS</Text>
          {walk ? (
            <Card style={activeWalk ? s.walkLive : undefined}>
              <Pressable
                onPress={() => router.push((activeWalk ? '/walk-run' : '/walk') as Href)}
                testID="open-walk"
                style={s.planHeader}
              >
                <View style={s.walkText}>
                  {activeWalk ? <Text style={s.resumeLabel}>WALK IN PROGRESS</Text> : null}
                  <Text style={s.planName}>Weird walking</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={theme.color.textFaint} />
              </Pressable>
              <View style={s.planActions}>
                <Button
                  label={activeWalk ? 'Resume' : 'Start'}
                  onPress={() => void startWalk()}
                  style={{ flex: 1 }}
                  testID="start-walk"
                />
              </View>
            </Card>
          ) : (
            // Weird walking is the only kind there is, and one is the most there can be, so there
            // is nothing to ask and no button once it is here.
            <Button
              label="Add a single workout"
              variant="secondary"
              onPress={handleAddWalk}
              testID="add-single-workout"
            />
          )}
        </View>
      </ScrollView>

      {addingDay ? (
        <Sheet title="Which day?" onClose={() => setAddingDay(false)} testID="add-day-sheet">
          <View style={s.choices}>
            {free.map((day) => (
              <Button
                key={day}
                label={WEEKDAY_LABEL[day]}
                variant="secondary"
                onPress={() => handleCreate(day)}
                testID={`add-${day}`}
              />
            ))}
          </View>
        </Sheet>
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: theme.space(4), gap: theme.space(3), paddingBottom: theme.space(12) },
  group: { gap: theme.space(3) },
  // The frame is what says the week's days belong together, apart from the single workouts.
  bordered: {
    padding: theme.space(3),
    borderWidth: 1,
    borderColor: theme.color.textFaint,
    borderRadius: theme.radius.lg,
  },
  groupLabel: {
    color: theme.color.textFaint,
    fontSize: theme.font.tiny,
    fontWeight: '800',
    letterSpacing: 1,
  },
  choices: { gap: theme.space(2) },
  resume: {
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: theme.color.accent,
    backgroundColor: theme.color.accentDim,
  },
  walkLive: {
    borderColor: theme.color.accent,
    backgroundColor: theme.color.accentDim,
  },
  walkText: { flex: 1, minWidth: 0 },
  resumeLabel: {
    color: theme.color.accent,
    fontSize: theme.font.tiny,
    fontWeight: '800',
    letterSpacing: 1,
  },
  resumeName: { color: theme.color.text, fontSize: theme.font.h2, fontWeight: '700' },
  planHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.space(2) },
  planName: { color: theme.color.text, fontSize: theme.font.h2, fontWeight: '700' },
  preview: { color: theme.color.textDim, fontSize: theme.font.small, marginTop: theme.space(2) },
  planActions: { flexDirection: 'row', gap: theme.space(2), marginTop: theme.space(3) },
  emptyActions: { gap: theme.space(2), marginTop: theme.space(3) },
});
