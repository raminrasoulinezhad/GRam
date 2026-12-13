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
  const startSession = useStore((s) => s.startSession);
  const startEmptySession = useStore((s) => s.startEmptySession);
  const discardSession = useStore((s) => s.discardSession);
  const walk = useStore((s) => s.walk);
  const activeWalk = useStore((s) => s.activeWalk);
  const addWalk = useStore((s) => s.addWalk);
  const startWalk = useStartWalk();
  /** Which question the Add sheet is on, or null while it is closed. */
  const [adding, setAdding] = useState<'what' | 'day' | null>(null);

  /*
   * Derived from the sessions rather than looked up by the pointer, so a workout outlives
   * losing its bookmark - see resumableSession for the cases where that happens.
   */
  const activeSession = resumableSession(sessions, activeSessionId);
  const nothingRecorded = activeSession !== null && countLoggedSets(activeSession) === 0;
  const used = new Set(plans.map((p) => p.day));
  const free = WEEKDAYS.filter((d) => !used.has(d));

  function handleCreate(day: Weekday) {
    setAdding(null);
    router.push(`/plan/${createPlan(day)}`);
  }

  function handleAddWalk() {
    setAdding(null);
    addWalk();
    router.push('/walk' as Href);
  }

  /*
   * An empty plan starts like any other.
   *
   * This used to refuse, which was inconsistent - "Start an empty workout" sits right below and
   * does exactly that - and wrong: turning up at the gym and building the session as you go is
   * a normal way to train. The session screen can add exercises live.
   */
  function handleStart(planId: string) {
    const id = startSession(planId);
    if (id) router.push(`/session/${id}`);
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

        {plans.length === 0 && !walk ? (
          <Empty
            title="No training days yet"
            hint="Each plan is one day of your week - Push, Pull, Legs, or whatever suits you. Add one below, then start it at the gym."
          />
        ) : null}

        {plans.length > 0 ? (
          <View style={[s.group, s.bordered]} testID="work-days">
            <Text style={s.groupLabel}>WORK DAYS</Text>
            {plans.map((plan) => (
              <Card key={plan.id}>
                <Pressable onPress={() => router.push(`/plan/${plan.id}`)}>
                  <View style={s.planHeader}>
                    <Text style={[s.planName, { flex: 1 }]}>{WEEKDAY_LABEL[plan.day]}</Text>
                    <Ionicons name="chevron-forward" size={20} color={theme.color.textFaint} />
                  </View>
                  {plan.items.length > 0 ? (
                    <Body style={s.preview} numberOfLines={2}>
                      {plan.items.map((i) => exerciseName(i.exerciseId)).join(' · ')}
                    </Body>
                  ) : null}
                </Pressable>

                {/*
                  * One button, because there is only one thing you come to this screen to do.
                  *
                  * Edit went because tapping the card already opens the editor, and a card that is
                  * a link does not need a button saying so. Copy went because it made an unnamed
                  * duplicate on a day that already had a plan, which is a mess to undo and was
                  * almost never what anyone meant. Delete went to the plan's own page, where you
                  * have the thing in front of you and can see what you are throwing away - next to
                  * a red button on a list is the wrong place to make that decision.
                  */}
                <View style={s.planActions}>
                  <Button
                    label="Start"
                    onPress={() => handleStart(plan.id)}
                    style={{ flex: 1 }}
                    testID={`start-${plan.id}`}
                  />
                </View>
              </Card>
            ))}
          </View>
        ) : null}

        {walk ? (
          <View style={s.group} testID="single-workouts">
            <Text style={s.groupLabel}>SINGLE WORKOUTS</Text>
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
          </View>
        ) : null}

        {/* Gone once there is nothing left to add: seven days planned, and the one walk. */}
        {free.length > 0 || !walk ? (
          <Button
            label="Add to my week"
            variant="secondary"
            onPress={() => setAdding('what')}
            testID="add-to-week"
          />
        ) : null}

        <Button
          label="Start an empty workout"
          variant="ghost"
          onPress={() => router.push(`/session/${startEmptySession()}`)}
        />
      </ScrollView>

      {adding === 'what' ? (
        <Sheet title="What are you adding?" onClose={() => setAdding(null)} testID="add-sheet">
          <View style={s.choices}>
            <Button
              label="Day plan"
              variant="secondary"
              disabled={free.length === 0}
              onPress={() => setAdding('day')}
              testID="add-day-plan"
            />
            <Dim>
              {free.length > 0
                ? 'A list of exercises for one day of the week.'
                : 'Every day of the week has a plan.'}
            </Dim>
            <Button
              label="Single workout: Weird walking"
              variant="secondary"
              disabled={walk !== null}
              onPress={handleAddWalk}
              testID="add-walk-button"
            />
            <Dim>
              {walk ? 'Already in your week.' : 'One treadmill walk, not tied to a weekday.'}
            </Dim>
          </View>
        </Sheet>
      ) : null}

      {adding === 'day' ? (
        <Sheet title="Which day?" onClose={() => setAdding(null)} testID="add-day-sheet">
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
