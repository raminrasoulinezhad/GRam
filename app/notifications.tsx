import { ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { isPlanStale, weeksSince } from '@/analytics/planReview';
import { WEEKDAY_LABEL } from '@/store/types';
import { useStore } from '@/store/useStore';
import { Screen } from '@/ui/components';
import { Note, WeekReview } from '@/ui/WeekReview';
import { theme } from '@/ui/theme';

/**
 * What the app has to say about your plans, as a list of text notes.
 *
 * Worked out from the plans each time rather than stored, so a note goes away once it no longer
 * applies and none of them can be out of date.
 */
export default function NotificationsScreen() {
  const plans = useStore((s) => s.plans);
  const now = Date.now();

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content}>
        {plans
          .filter((plan) => isPlanStale(plan, now))
          .map((plan) => (
            <Note
              key={plan.id}
              text={`${WEEKDAY_LABEL[plan.day]}: unchanged for ${weeksSince(plan.updatedAt, now)} weeks.`}
              action="See what to change"
              actionID={`replan-${plan.id}`}
              // Opens a page about the plan. Nothing is changed from here.
              onPress={() => router.push(`/replan/${plan.id}`)}
            />
          ))}
        <WeekReview />
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: theme.space(4), paddingBottom: theme.space(12) },
});
