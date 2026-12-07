import {
  CATEGORIES,
  EQUIPMENT,
  EXERCISES,
  LEVELS,
  MUSCLES,
  getExercise,
  imageUrl,
  exerciseName,
  searchExercises,
} from '@/catalog';

/** Entries written by us rather than taken from free-exercise-db. See scripts/build-catalog.mjs. */
const isSupplement = (id: string) => id.startsWith('FitRam_');

describe('bundled catalog integrity', () => {
  it('ships the full dataset plus our own additions', () => {
    const supplement = EXERCISES.filter((e) => isSupplement(e.id));
    expect(EXERCISES.length - supplement.length).toBe(873);
    expect(supplement.length).toBe(24);
  });

  it('has unique ids and names', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    expect(new Set(EXERCISES.map((e) => e.name)).size).toBe(EXERCISES.length);
  });

  it('only uses known enum values', () => {
    for (const e of EXERCISES) {
      expect(CATEGORIES).toContain(e.category);
      expect(LEVELS).toContain(e.level);
      if (e.equipment !== null) expect(EQUIPMENT).toContain(e.equipment);
      for (const m of [...e.primaryMuscles, ...e.secondaryMuscles]) {
        expect(MUSCLES).toContain(m);
      }
    }
  });

  it('gives every exercise at least one primary muscle', () => {
    const orphans = EXERCISES.filter((e) => e.primaryMuscles.length === 0);
    expect(orphans).toEqual([]);
  });

  it('gives every exercise a set kind', () => {
    for (const e of EXERCISES) {
      expect(['weight_reps', 'reps', 'time', 'distance_time']).toContain(e.kind);
    }
  });

  it('gives every upstream exercise demonstration images', () => {
    // Our own additions have no photograph that would be ours to use. A path is allowed only
    // when it already belongs to an upstream exercise, which is how Sumo Squat shows the plié
    // stance. Anything else falls back to the drawn muscle glyph, and pays for it with instructions.
    const published = new Set(
      EXERCISES.filter((e) => !isSupplement(e.id)).flatMap((e) => e.images),
    );
    for (const e of EXERCISES) {
      if (isSupplement(e.id)) {
        expect(e.images.every((path) => published.has(path))).toBe(true);
        expect(e.instructions.length).toBeGreaterThan(0);
      } else {
        expect(e.images.length).toBeGreaterThan(0);
      }
    }
  });

  it('resolves image paths to the upstream CDN', () => {
    expect(imageUrl('Barbell_Curl/0.jpg')).toBe(
      'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Barbell_Curl/0.jpg',
    );
  });

  it('never lists a muscle as both primary and secondary', () => {
    for (const e of EXERCISES) {
      const overlap = e.primaryMuscles.filter((m) => e.secondaryMuscles.includes(m));
      expect(overlap).toEqual([]);
    }
  });

});

describe('lookup', () => {
  it('finds a known exercise by id', () => {
    const bench = getExercise('Barbell_Bench_Press_-_Medium_Grip');
    expect(bench?.primaryMuscles).toContain('chest');
    expect(bench?.kind).toBe('weight_reps');
  });

  it('degrades gracefully for a missing id', () => {
    expect(getExercise('does_not_exist')).toBeUndefined();
    expect(exerciseName('does_not_exist')).toBe('Unknown exercise');
  });
});

describe('searchExercises', () => {
  it('returns everything with no filters', () => {
    expect(searchExercises({}).length).toBe(EXERCISES.length);
  });

  it('matches all search terms regardless of order', () => {
    // The same set either way. Not the same order: typing the words in the order they appear in
    // a name is a signal, so "barbell curl" ranks Barbell Curl higher than "curl barbell" does.
    const a = searchExercises({ query: 'barbell curl' });
    const b = searchExercises({ query: 'curl barbell' });
    expect(new Set(a.map((e) => e.id))).toEqual(new Set(b.map((e) => e.id)));
    expect(a.length).toBeGreaterThan(0);
  });

  it('is case insensitive and ignores surrounding whitespace', () => {
    expect(searchExercises({ query: '  SQUAT ' }).length).toBe(
      searchExercises({ query: 'squat' }).length,
    );
  });

  it('keeps only exercises whose PRIMARY muscle the chip names', () => {
    // The chip is a shortcut to "show me triceps exercises". Bench press assists the triceps
    // and is a chest exercise; answering the shortcut with it makes the shortcut useless.
    // Typing "triceps" still finds it, ranked below the exercises that actually target them.
    const results = searchExercises({ muscle: 'triceps' });
    expect(results.find((e) => e.id === 'Barbell_Bench_Press_-_Medium_Grip')).toBeUndefined();
    expect(searchExercises({ query: 'triceps' }).map((e) => e.id)).toContain(
      'Barbell_Bench_Press_-_Medium_Grip',
    );
    for (const e of results) {
      expect(e.primaryMuscles).toContain('triceps');
    }
  });

  it('makes an exception for a recommended pick filed under another muscle', () => {
    // The Romanian deadlift is one of the two best glute exercises; the dataset calls glutes
    // secondary to hamstrings. The recommendation wins.
    const results = searchExercises({ muscle: 'glutes' });
    const rdl = results.find((e) => e.id === 'Romanian_Deadlift');
    expect(rdl).toBeDefined();
    expect(rdl!.primaryMuscles).not.toContain('glutes');
  });

  it('intersects filters rather than unioning them', () => {
    const results = searchExercises({ muscle: 'chest', equipment: 'dumbbell', level: 'beginner' });
    expect(results.length).toBeGreaterThan(0);
    for (const e of results) {
      expect(e.equipment).toBe('dumbbell');
      expect(e.level).toBe('beginner');
      expect([...e.primaryMuscles, ...e.secondaryMuscles]).toContain('chest');
    }
  });

  it('returns an empty array rather than throwing on no match', () => {
    expect(searchExercises({ query: 'zzzzzzz' })).toEqual([]);
  });

  it('tags crunches, the ab roller and the abdominal leg raises as abs', () => {
    const named = [
      'Crunches',
      'Ab Roller',
      'Ab Wheel Rollout',
      'Hanging Leg Raise',
      'Flat Bench Lying Leg Raise',
      'Reverse Crunch',
      'Cable Crunch',
      'Decline Crunch',
      'Leg Pull-In',
    ];
    for (const name of named) {
      const exercise = EXERCISES.find((e) => e.name === name);
      expect(exercise?.primaryMuscles).toContain('abdominals');
    }
    for (const exercise of EXERCISES) {
      if (
        /crunch|ab roller|ab wheel|hanging leg raise|lying leg raise|leg pull-in|sit-up/i.test(
          exercise.name,
        )
      ) {
        expect(exercise.primaryMuscles).toContain('abdominals');
      }
    }
  });

  it('does not call a standing leg swing an ab exercise', () => {
    for (const id of ['Front_Leg_Raises', 'Rear_Leg_Raises', 'Side_Leg_Raises']) {
      expect(getExercise(id)?.primaryMuscles).not.toContain('abdominals');
    }
  });

  it('adds Sumo Squat as a weight and reps movement with a photo of that stance', () => {
    const sumo = getExercise('FitRam_Sumo_Squat');
    expect(sumo?.name).toBe('Sumo Squat');
    expect(sumo?.kind).toBe('weight_reps');
    expect(sumo?.images).toEqual(['Plie_Dumbbell_Squat/0.jpg', 'Plie_Dumbbell_Squat/1.jpg']);
    expect(sumo?.primaryMuscles).toEqual(expect.arrayContaining(['quadriceps', 'glutes', 'adductors']));
    const found = searchExercises({ query: 'somu squat' });
    expect(found[0]?.id).toBe('FitRam_Sumo_Squat');
  });

  it('stays fast enough for search-as-you-type', () => {
    const start = Date.now();
    for (let i = 0; i < 50; i++) searchExercises({ query: 'press', muscle: 'chest' });
    // 50 full passes over 873 exercises; a single keystroke must be far under a frame.
    expect(Date.now() - start).toBeLessThan(500);
  });
});
