import { fireEvent, screen, within } from '@testing-library/react-native';
import { renderScreen, suggestionFor } from '@/test-utils';
import { useStore } from '@/store/useStore';
import { TRAINING_GROUPS } from '@/analytics/balance';
import { exerciseName } from '@/catalog';
import { WEEKDAYS, type Weekday } from '@/store/types';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };

jest.mock('expo-router', () => ({
  router: mockRouter,
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({}),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const PlansScreen = require('../../app/(tabs)/index').default;
// eslint-disable-next-line @typescript-eslint/no-var-requires
const NotificationsScreen = require('../../app/notifications').default;

const BENCH = 'Barbell_Bench_Press_-_Medium_Grip';
const SQUAT = 'Barbell_Squat';
const store = () => useStore.getState();

function makePlan(day: Weekday, ...exerciseIds: string[]) {
  const id = store().createPlan(day);
  for (const exerciseId of exerciseIds) store().addPlanItem(id, exerciseId);
  return id;
}

const planOn = (day: Weekday) => store().plans.find((p) => p.day === day)!;

beforeEach(() => {
  jest.clearAllMocks();
  store().resetAll();
});

describe('a workout with nothing recorded', () => {
  it('offers finish and keep going on the week screen, and finish drops it', async () => {
    const planId = makePlan('monday', BENCH);
    const sessionId = store().startSession(planId)!;
    await renderScreen(<PlansScreen />);

    expect(screen.getByTestId('empty-workout')).toBeTruthy();
    expect(screen.getByText('Nothing recorded yet. Finish drops this workout.')).toBeTruthy();
    expect(screen.queryByText('WORKOUT IN PROGRESS')).toBeNull();

    await fireEvent.press(screen.getByTestId('finish-empty'));
    expect(store().sessions.find((s) => s.id === sessionId)).toBeUndefined();
  });

  it('keeps going by opening the workout', async () => {
    const planId = makePlan('monday', BENCH);
    const sessionId = store().startSession(planId)!;
    await renderScreen(<PlansScreen />);

    await fireEvent.press(screen.getByTestId('resume-empty'));
    expect(mockRouter.push).toHaveBeenCalledWith(`/session/${sessionId}`);
    expect(store().sessions.find((s) => s.id === sessionId)).toBeDefined();
  });
});

describe('the Plans screen layout', () => {
  it('groups the days first and the single workouts after them', async () => {
    store().addWalk();
    makePlan('monday', BENCH);
    await renderScreen(<PlansScreen />);

    const tree = JSON.stringify(screen.toJSON());
    expect(tree.indexOf('WORK DAYS')).toBeGreaterThan(-1);
    expect(tree.indexOf('SINGLE WORKOUTS')).toBeGreaterThan(tree.indexOf('WORK DAYS'));
  });

  it('names the day and its exercises, with no counts and no dates', async () => {
    makePlan('monday', BENCH);
    await renderScreen(<PlansScreen />);
    const day = within(screen.getByTestId('work-days'));

    expect(day.getByText('Monday')).toBeTruthy();
    expect(day.getByText(exerciseName(BENCH))).toBeTruthy();
    expect(day.queryByText(/sets|updated|\d exercise/)).toBeNull();
  });

  it('shows only the name of the walk', async () => {
    store().addWalk();
    await renderScreen(<PlansScreen />);
    const single = within(screen.getByTestId('single-workouts'));

    expect(single.getByText('Weird walking')).toBeTruthy();
    expect(single.queryByText(/min|mph|part/)).toBeNull();
  });
});

describe('adding to the week', () => {
  it.each([0, 2])('sits at the end of the week box, with %i days planned', async (days) => {
    for (const day of WEEKDAYS.slice(0, days)) makePlan(day, BENCH);
    await renderScreen(<PlansScreen />);
    const box = within(screen.getByTestId('work-days'));
    expect(box.getByTestId('add-to-week')).toBeTruthy();
    const labels = box.getAllByText(/^(Start|Add to my week)$/).map((n) => n.props.children);
    expect(labels).toEqual([...Array(days).fill('Start'), 'Add to my week']);
  });

  it('asks only which day, then opens it', async () => {
    await renderScreen(<PlansScreen />);
    await fireEvent.press(screen.getByTestId('add-to-week'));
    await fireEvent.press(screen.getByTestId('add-thursday'));

    expect(store().plans.map((p) => p.day)).toEqual(['thursday']);
    expect(mockRouter.push).toHaveBeenCalledWith(`/plan/${store().plans[0].id}`);
    expect(screen.queryByTestId('add-day-sheet')).toBeNull();
  });

  it('offers only the days that are free', async () => {
    makePlan('monday', BENCH);
    await renderScreen(<PlansScreen />);
    await fireEvent.press(screen.getByTestId('add-to-week'));

    expect(screen.queryByTestId('add-monday')).toBeNull();
    expect(screen.getByTestId('add-sunday')).toBeTruthy();
  });

  it('offers a single workout outside the week box', async () => {
    await renderScreen(<PlansScreen />);
    expect(within(screen.getByTestId('single-workouts')).getByTestId('add-single-workout')).toBeTruthy();
    expect(within(screen.getByTestId('work-days')).queryByTestId('add-single-workout')).toBeNull();
  });

  it('stops offering it once the walk is there', async () => {
    store().addWalk();
    await renderScreen(<PlansScreen />);
    expect(screen.queryByTestId('add-single-workout')).toBeNull();
  });

  it('stops offering days once all seven are planned', async () => {
    for (const day of WEEKDAYS) makePlan(day, BENCH);
    await renderScreen(<PlansScreen />);
    expect(screen.queryByTestId('add-to-week')).toBeNull();
    expect(screen.getByTestId('add-single-workout')).toBeTruthy();
  });

  it('no longer starts a workout from nothing', async () => {
    await renderScreen(<PlansScreen />);
    expect(screen.queryByText('Start an empty workout')).toBeNull();
  });
});

describe('too few days to be balanced', () => {
  it('is the only advice shown when there are no plans', async () => {
    await renderScreen(<NotificationsScreen />);
    expect(screen.getByTestId('week-issue-days')).toBeTruthy();
    // Eight identical unfixable gaps underneath would bury the one thing to do.
    expect(screen.queryByTestId('week-issue-chest')).toBeNull();
  });

  it('is still shown for a single plan, however complete', async () => {
    makePlan('monday', ...TRAINING_GROUPS.map(suggestionFor));
    await renderScreen(<NotificationsScreen />);
    expect(screen.getByTestId('week-issue-days')).toBeTruthy();
    expect(screen.queryByTestId('week-review-balanced')).toBeNull();
  });

  it('cannot be ignored', async () => {
    // It is a precondition, not an opinion.
    makePlan('monday', BENCH);
    await renderScreen(<NotificationsScreen />);
    expect(screen.getByTestId('week-issue-days')).toBeTruthy();
    expect(screen.queryByTestId('ignore-days')).toBeNull();
  });

  it('creates a plan and opens it', async () => {
    makePlan('monday', BENCH);
    await renderScreen(<NotificationsScreen />);

    await fireEvent.press(screen.getByTestId('add-plan-day'));
    expect(store().plans).toHaveLength(2);
    // The new day is the first free one, Tuesday.
    expect(store().plans.map((p) => p.day)).toEqual(['monday', 'tuesday']);
  });

  it('gives way to the muscle advice once there are two days', async () => {
    makePlan('monday', BENCH);
    makePlan('wednesday', SQUAT);
    await renderScreen(<NotificationsScreen />);

    expect(screen.queryByTestId('week-issue-days')).toBeNull();
    expect(screen.getByTestId('week-issue-chest')).toBeTruthy();
  });
});

describe('the week review', () => {
  it('explains itself before there are any plans', async () => {
    await renderScreen(<NotificationsScreen />);
    expect(screen.getByTestId('week-review')).toBeTruthy();
    expect(screen.queryByTestId('week-issue-chest')).toBeNull();
  });

  it('raises an issue for every group the week misses', async () => {
    makePlan('monday', BENCH);
    makePlan('wednesday', SQUAT);
    await renderScreen(<NotificationsScreen />);

    // One chest day is not two, and most groups are not trained at all.
    expect(screen.getByTestId('week-issue-chest')).toBeTruthy();
    expect(screen.getByTestId('week-issue-biceps')).toBeTruthy();
    expect(screen.getByTestId('week-issue-glutes')).toBeTruthy();
  });

  it('says nothing is outstanding once the week is balanced', async () => {
    const picks = TRAINING_GROUPS.map(suggestionFor);
    makePlan('monday', ...picks);
    makePlan('tuesday', ...picks);
    await renderScreen(<NotificationsScreen />);

    expect(screen.getByTestId('week-review-balanced')).toBeTruthy();
    expect(screen.queryByTestId('week-issue-chest')).toBeNull();
  });

  it('drops advice the user ignores, and remembers the choice', async () => {
    makePlan('monday', BENCH);
    makePlan('wednesday', SQUAT);
    await renderScreen(<NotificationsScreen />);

    await fireEvent.press(screen.getByTestId('ignore-biceps'));

    expect(screen.queryByTestId('week-issue-biceps')).toBeNull();
    expect(store().ignoredBalanceGroups).toEqual(['biceps']);
    // Other advice is untouched.
    expect(screen.getByTestId('week-issue-chest')).toBeTruthy();
  });

  it('lists what has been dismissed rather than hiding it', async () => {
    makePlan('monday', BENCH);
    makePlan('wednesday', SQUAT);
    await renderScreen(<NotificationsScreen />);
    await fireEvent.press(screen.getByTestId('ignore-biceps'));

    expect(screen.getByTestId('week-review-dismissed')).toBeTruthy();
  });

  it('brings dismissed advice back on a re-review', async () => {
    makePlan('monday', BENCH);
    makePlan('wednesday', SQUAT);
    await renderScreen(<NotificationsScreen />);

    await fireEvent.press(screen.getByTestId('ignore-biceps'));
    expect(screen.queryByTestId('week-issue-biceps')).toBeNull();

    await fireEvent.press(screen.getByTestId('week-review-refresh'));
    expect(screen.getByTestId('week-issue-biceps')).toBeTruthy();
    expect(store().ignoredBalanceGroups).toEqual([]);
  });
});

describe('fixing an issue from the review', () => {
  /** Two days, so the structural blocker is out of the way and muscle advice is showing. */
  const twoDays = async () => {
    makePlan('monday', BENCH);
    makePlan('wednesday', SQUAT);
    await renderScreen(<NotificationsScreen />);
  };

  it('opens the exercise list rather than deciding for the user', async () => {
    await twoDays();
    await fireEvent.press(screen.getByTestId('fix-chest'));

    // The whole catalog, opened on the muscle in question - not a single forced pick.
    expect(screen.getByTestId('exercise-search')).toBeTruthy();
    expect(screen.getByTestId(`top-pick-${suggestionFor('chest')}`)).toBeTruthy();
  });

  it('asks for the day only after an exercise is chosen', async () => {
    await twoDays();
    await fireEvent.press(screen.getByTestId('fix-chest'));
    expect(screen.queryByTestId(`fix-into-${planOn('wednesday').id}`)).toBeNull();

    await fireEvent.press(screen.getByTestId(`exercise-${suggestionFor('chest')}`));
    expect(screen.getByTestId(`fix-into-${planOn('wednesday').id}`)).toBeTruthy();
  });

  it('offers the days that do not already train the group', async () => {
    await twoDays();
    await fireEvent.press(screen.getByTestId('fix-chest'));
    await fireEvent.press(screen.getByTestId(`exercise-${suggestionFor('chest')}`));

    // Leg day is offered; Push day already has a chest exercise.
    expect(screen.getByTestId(`fix-into-${planOn('wednesday').id}`)).toBeTruthy();
    expect(screen.queryByTestId(`fix-into-${planOn('monday').id}`)).toBeNull();
  });

  it('adds the exercise the user chose to the day the user chose', async () => {
    await twoDays();
    await fireEvent.press(screen.getByTestId('fix-chest'));
    await fireEvent.press(screen.getByTestId(`exercise-${suggestionFor('chest')}`));
    await fireEvent.press(screen.getByTestId(`fix-into-${planOn('wednesday').id}`));

    expect(planOn('wednesday').items.map((i) => i.exerciseId)).toContain(suggestionFor('chest'));
  });

  it('lets the user pick something other than the recommendation', async () => {
    await twoDays();
    await fireEvent.press(screen.getByTestId('fix-chest'));

    // Search the whole catalog from inside the fix flow and take a different chest exercise.
    await fireEvent.changeText(screen.getByTestId('exercise-search'), 'dumbbell flyes');
    await fireEvent.press(screen.getByTestId('exercise-Dumbbell_Flyes'));
    await fireEvent.press(screen.getByTestId(`fix-into-${planOn('wednesday').id}`));

    const ids = planOn('wednesday').items.map((i) => i.exerciseId);
    expect(ids).toContain('Dumbbell_Flyes');
    expect(ids).not.toContain(suggestionFor('chest'));
  });

  it('warns when the chosen exercise will not close the gap', async () => {
    await twoDays();
    await fireEvent.press(screen.getByTestId('fix-chest'));

    // Barbell Curl is a biceps exercise; adding it to a day does nothing for chest.
    await fireEvent.changeText(screen.getByTestId('exercise-search'), 'barbell curl');
    await fireEvent.press(screen.getByTestId('exercise-Barbell_Curl'));
    expect(screen.getByTestId('fix-warning')).toBeTruthy();
  });

  it('does not warn about a recommended pick', async () => {
    await twoDays();
    await fireEvent.press(screen.getByTestId('fix-chest'));
    await fireEvent.press(screen.getByTestId(`exercise-${suggestionFor('chest')}`));
    expect(screen.queryByTestId('fix-warning')).toBeNull();
  });

  it('can go back from the day list to the exercise list', async () => {
    await twoDays();
    await fireEvent.press(screen.getByTestId('fix-chest'));
    await fireEvent.press(screen.getByTestId(`exercise-${suggestionFor('chest')}`));

    // By accessible name: Pressable surfaces its testID on both its wrapper and inner view,
    // so the id matches twice while the label is what a user actually has to find.
    await fireEvent.press(screen.getByLabelText('Back to the exercise list'));
    expect(screen.getByTestId('exercise-search')).toBeTruthy();
    expect(screen.queryByTestId(`fix-into-${planOn('wednesday').id}`)).toBeNull();
  });

  it('closes the issue it was raised for', async () => {
    await twoDays();
    expect(screen.getByTestId('week-issue-chest')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('fix-chest'));
    await fireEvent.press(screen.getByTestId(`exercise-${suggestionFor('chest')}`));
    await fireEvent.press(screen.getByTestId(`fix-into-${planOn('wednesday').id}`));

    expect(screen.queryByTestId('week-issue-chest')).toBeNull();
  });

  it('closes the picker without adding anything when cancelled', async () => {
    await twoDays();
    await fireEvent.press(screen.getByTestId('fix-chest'));
    await fireEvent.press(screen.getByTestId('fix-close'));

    expect(screen.queryByTestId('fix-close')).toBeNull();
    expect(planOn('wednesday').items).toHaveLength(1);
  });

  it('does not leave the picker mounted after use', async () => {
    // react-native-web keeps a hidden Modal's children in the DOM, so the element itself has to
    // go - otherwise a screen reader still finds the list.
    await twoDays();
    await fireEvent.press(screen.getByTestId('fix-chest'));
    await fireEvent.press(screen.getByTestId(`exercise-${suggestionFor('chest')}`));
    await fireEvent.press(screen.getByTestId(`fix-into-${planOn('wednesday').id}`));

    expect(screen.queryByTestId('fix-close')).toBeNull();
    expect(screen.queryByTestId('exercise-search')).toBeNull();
  });
});

describe('what a plan card offers', () => {
  it('offers Start and nothing else', async () => {
    // Edit went because tapping the card opens the editor; Copy went because it made an unnamed
    // duplicate on a day that already had a plan; Delete moved to the plan's own page.
    const id = makePlan('monday', BENCH);
    await renderScreen(<PlansScreen />);

    expect(screen.getByTestId(`start-${id}`)).toBeTruthy();
    expect(screen.queryByText('Edit')).toBeNull();
    expect(screen.queryByText('Copy')).toBeNull();
    expect(screen.queryByText('Delete')).toBeNull();
  });

  it('starts the workout from the card', async () => {
    const id = makePlan('monday', BENCH);
    await renderScreen(<PlansScreen />);

    await fireEvent.press(screen.getByTestId(`start-${id}`));
    expect(mockRouter.push).toHaveBeenCalledWith(expect.stringMatching(/^\/session\//));
  });

  it('leaves the advice to the notifications page', async () => {
    makePlan('monday', BENCH);
    await renderScreen(<PlansScreen />);
    expect(screen.queryByTestId('week-review')).toBeNull();
  });
});

describe('a plan nobody has touched in a while', () => {
  const WEEK = 7 * 86_400_000;

  /** Ages a plan by rewriting updatedAt, which is what the staleness mark reads. */
  function age(planId: string, weeks: number) {
    useStore.setState((s) => ({
      plans: s.plans.map((p) =>
        p.id === planId ? { ...p, updatedAt: Date.now() - weeks * WEEK } : p,
      ),
    }));
  }

  it('leaves a recently changed plan unmarked', async () => {
    const id = makePlan('monday', BENCH);
    await renderScreen(<NotificationsScreen />);
    expect(screen.queryByTestId(`replan-${id}`)).toBeNull();
  });

  it('still leaves it unmarked at three weeks', async () => {
    const id = makePlan('monday', BENCH);
    age(id, 3);
    await renderScreen(<NotificationsScreen />);
    expect(screen.queryByTestId(`replan-${id}`)).toBeNull();
  });

  it('marks a plan untouched for a month, and says how long', async () => {
    const id = makePlan('monday', BENCH);
    age(id, 9);
    await renderScreen(<NotificationsScreen />);

    expect(screen.getByTestId(`replan-${id}`)).toBeTruthy();
    expect(screen.getByText(/Monday: unchanged for 9 weeks/)).toBeTruthy();
  });

  it('opens the review page rather than changing anything', async () => {
    const id = makePlan('monday', BENCH);
    age(id, 9);
    await renderScreen(<NotificationsScreen />);

    const before = JSON.stringify(store().plans);
    await fireEvent.press(screen.getByTestId(`replan-${id}`));

    expect(mockRouter.push).toHaveBeenCalledWith(`/replan/${id}`);
    expect(JSON.stringify(store().plans)).toBe(before);
  });

  it('marks only the stale day when the week is a mix', async () => {
    const old = makePlan('monday', BENCH);
    const fresh = makePlan('wednesday', SQUAT);
    age(old, 9);
    await renderScreen(<NotificationsScreen />);

    expect(screen.getByTestId(`replan-${old}`)).toBeTruthy();
    expect(screen.queryByTestId(`replan-${fresh}`)).toBeNull();
  });
});
