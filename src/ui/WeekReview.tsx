import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { exerciseName, getExercise } from '@/catalog';
import {
  GROUP_LABEL,
  GROUP_MUSCLES,
  plansMissing,
  reviewWeek,
  type TrainingGroup,
} from '@/analytics/balance';
import { WEEKDAY_LABEL } from '@/store/types';
import { useStore } from '@/store/useStore';
import { Body, Dim } from './components';
import { ExerciseList } from './ExerciseList';
import { theme } from './theme';

/**
 * The notifications about the week as a whole, with the sheet that acts on them.
 *
 * Whether the week's plans add up to a balanced week, and what to do about it if not.
 *
 * Nothing else in the app looks across plans. A lifter can happily write three push days and
 * the app would show three tidy plans and say nothing. This is the one place that reads them
 * together. The rules it applies, and why they are narrow, are in analytics/balance.ts.
 *
 * Every issue is actionable, and every action leaves the choice with the user: fixing a gap
 * opens the exercise list filtered to that muscle, with the recommended picks on top, rather
 * than deciding on their behalf. Advice can be dismissed, and dismissing is reversible - a
 * review that cannot be argued with is one people learn to scroll past.
 */
export function WeekReview() {
  const plans = useStore((s) => s.plans);
  const ignored = useStore((s) => s.ignoredBalanceGroups);
  const addPlanItem = useStore((s) => s.addPlanItem);
  const createPlan = useStore((s) => s.createPlan);
  const ignoreGroup = useStore((s) => s.ignoreBalanceGroup);
  const clearIgnored = useStore((s) => s.clearIgnoredBalanceGroups);

  /** The gap being fixed, and the exercise chosen for it - null until the user picks one. */
  const [fixing, setFixing] = useState<TrainingGroup | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);

  const review = useMemo(() => reviewWeek(plans, ignored), [plans, ignored]);

  const close = () => {
    setFixing(null);
    setChosen(null);
  };

  const candidates = fixing ? plansMissing(plans, fixing) : [];

  return (
    <>
      <View testID="week-review">
        {review.tooFewDays !== null ? (
          /*
           * Nothing else is worth saying yet. "Twice, on different days" is part of the
           * definition, so with fewer than two plans every group fails by construction and no
           * exercise choice can change that. Listing eight identical unfixable gaps underneath
           * would bury the one thing that actually needs doing.
           */
          <Note
            testID="week-issue-days"
            text={
              review.tooFewDays.have === 0
                ? 'Your week has no day plans yet. It takes two before any muscle can be trained on two different days.'
                : 'Your week has one day plan. A second one lets a muscle be trained twice a week, which is where the balance advice starts.'
            }
            action="Add a day"
            actionID="add-plan-day"
            onPress={() => router.push(`/plan/${createPlan()}`)}
          />
        ) : review.balanced ? (
          <Note
            testID="week-review-balanced"
            text={
              review.dismissed.length > 0
                ? 'Nothing else to do for this week.'
                : 'Your week is balanced. Every muscle group is trained at least twice, on different days.'
            }
          />
        ) : (
          review.issues.map((issue) => (
            <Note
              key={issue.group}
              testID={`week-issue-${issue.group}`}
              text={
                issue.planIds.length === 0
                  ? `${GROUP_LABEL[issue.group]}: no day plan trains it as a primary muscle.`
                  : `${GROUP_LABEL[issue.group]}: only ${issue.planNames.join(', ')} trains it. It needs ${issue.shortBy} more day.`
              }
              action="Choose an exercise"
              actionID={`fix-${issue.group}`}
              onPress={() => setFixing(issue.group)}
              dismissLabel={`Ignore ${GROUP_LABEL[issue.group]}`}
              dismissID={`ignore-${issue.group}`}
              onDismiss={() => ignoreGroup(issue.group)}
            />
          ))
        )}

        {review.tooFewDays === null && review.dismissed.length > 0 ? (
          <Note
            testID="week-review-dismissed"
            text={`Ignored: ${review.dismissed.map((d) => GROUP_LABEL[d.group]).join(', ')}.`}
            action="Bring back"
            actionID="week-review-refresh"
            onPress={clearIgnored}
          />
        ) : null}
      </View>

      {/* Step one: which exercise. Step two: which day. */}
      {fixing !== null ? (
        <Modal visible transparent animationType="slide" onRequestClose={close}>
          <View style={s.backdrop}>
            <View style={s.sheet}>
              <View style={s.sheetHeader}>
                {chosen !== null ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Back to the exercise list"
                    testID="fix-back"
                    hitSlop={12}
                    onPress={() => setChosen(null)}
                    style={s.close}
                  >
                    <Ionicons name="chevron-back" size={22} color={theme.color.text} />
                  </Pressable>
                ) : null}
                <View style={{ flex: 1 }}>
                  <Text style={s.sheetTitle} numberOfLines={2}>
                    {chosen === null
                      ? `Pick a ${GROUP_LABEL[fixing].toLowerCase()} exercise`
                      : `Add ${exerciseName(chosen)}`}
                  </Text>
                  <Dim>
                    {chosen === null
                      ? 'Starred ones are the recommended picks. Search for anything else.'
                      : 'Pick the day it goes on.'}
                  </Dim>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  testID="fix-close"
                  hitSlop={12}
                  onPress={close}
                  style={s.close}
                >
                  <Ionicons name="close" size={22} color={theme.color.text} />
                </Pressable>
              </View>

              {chosen === null ? (
                <ExerciseList
                  // Opens on the muscle in question, so the recommended picks lead - but it is
                  // the whole catalog underneath, editable, so nothing is off limits.
                  initialQuery={GROUP_LABEL[fixing].toLowerCase()}
                  onSelect={(exercise) => setChosen(exercise.id)}
                  accessory={() => (
                    <Ionicons name="add-circle-outline" size={22} color={theme.color.textDim} />
                  )}
                />
              ) : (
                <ScrollView contentContainerStyle={s.sheetBody}>
                  {!trainsGroup(chosen, fixing) ? (
                    <View style={s.warn} testID="fix-warning">
                      <Ionicons name="information-circle" size={16} color={theme.color.warn} />
                      <Dim style={{ flex: 1 }}>
                        {exerciseName(chosen)} does not target {GROUP_LABEL[fixing].toLowerCase()}
                        {' '}as its primary muscle, so this will not close the gap. Add it anyway if
                        you want it.
                      </Dim>
                    </View>
                  ) : null}
                  {candidates.length === 0 ? (
                    <Dim>
                      Every plan already trains {GROUP_LABEL[fixing].toLowerCase()}. Add another
                      plan to give it a second day.
                    </Dim>
                  ) : (
                    candidates.map((plan) => (
                      <Pressable
                        key={plan.id}
                        accessibilityRole="button"
                        testID={`fix-into-${plan.id}`}
                        onPress={() => {
                          addPlanItem(plan.id, chosen);
                          close();
                        }}
                        style={({ pressed }) => [s.dayRow, pressed && { opacity: 0.7 }]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={s.dayName}>{WEEKDAY_LABEL[plan.day]}</Text>
                          <Dim>
                            {plan.items.length} exercise{plan.items.length === 1 ? '' : 's'}
                          </Dim>
                        </View>
                        <Ionicons name="add-circle" size={22} color={theme.color.accent} />
                      </Pressable>
                    ))
                  )}
                </ScrollView>
              )}
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
}

/** Whether this exercise would actually close a gap for the group. */
function trainsGroup(exerciseId: string, group: TrainingGroup): boolean {
  const exercise = getExercise(exerciseId);
  if (!exercise) return false;
  return exercise.primaryMuscles.some((m) => GROUP_MUSCLES[group].includes(m));
}

/** One notification: a line of text, what tapping it does, and a way to be rid of it. */
export function Note({
  text,
  action,
  actionID,
  onPress,
  dismissLabel,
  dismissID,
  onDismiss,
  testID,
}: {
  text: string;
  action?: string;
  actionID?: string;
  onPress?: () => void;
  dismissLabel?: string;
  dismissID?: string;
  onDismiss?: () => void;
  testID?: string;
}) {
  return (
    <View style={s.note} testID={testID}>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          testID={actionID}
          style={({ pressed }) => [s.noteText, pressed && { opacity: 0.6 }]}
        >
          <Body>{text}</Body>
          <Text style={s.noteAction}>{action}</Text>
        </Pressable>
      ) : (
        <Body style={s.noteText}>{text}</Body>
      )}
      {onDismiss ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={dismissLabel}
          hitSlop={12}
          onPress={onDismiss}
          testID={dismissID}
        >
          <Ionicons name="close" size={20} color={theme.color.textFaint} />
        </Pressable>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space(3),
    paddingVertical: theme.space(3),
    borderBottomWidth: 1,
    borderBottomColor: theme.color.border,
  },
  noteText: { flex: 1 },
  noteAction: {
    color: theme.color.accent,
    fontSize: theme.font.small,
    fontWeight: '700',
    marginTop: theme.space(1),
  },

  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  sheet: {
    height: '92%',
    backgroundColor: theme.color.bg,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    borderTopWidth: 1,
    borderColor: theme.color.border,
    overflow: 'hidden',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(3),
    paddingHorizontal: theme.space(4),
    paddingVertical: theme.space(3),
    borderBottomWidth: 1,
    borderBottomColor: theme.color.border,
    backgroundColor: theme.color.surface,
  },
  sheetTitle: { color: theme.color.text, fontSize: theme.font.h3, fontWeight: '700' },
  sheetBody: { padding: theme.space(4), gap: theme.space(2) },
  warn: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space(2),
    padding: theme.space(3),
    marginBottom: theme.space(1),
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.color.warn,
  },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.color.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.color.border,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(3),
    padding: theme.space(3),
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.surface,
    borderWidth: 1,
    borderColor: theme.color.border,
  },
  dayName: { color: theme.color.text, fontSize: theme.font.body, fontWeight: '600' },
});
