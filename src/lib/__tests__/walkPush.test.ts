import { futureWalkCues } from '@/lib/walkPush';
import type { WalkPart } from '@/store/types';

const part = (minutes: number): WalkPart => ({
  id: `p-${minutes}`,
  minutes,
  incline: 0,
  speedMph: 3,
});

it('sends only the rows that are still ahead', () => {
  const startedAt = 1_000_000;
  const cues = futureWalkCues([part(10), part(5)], startedAt, startedAt);
  expect(cues.map((cue) => cue.tag)).toEqual(['gram-walk-1', 'gram-walk-2']);
  expect(cues[0].at).toBe(startedAt + 10 * 60 * 1000);
  expect(cues[1].body).toContain('stop the treadmill');
});

it('drops a row whose minute has already passed', () => {
  const startedAt = 1_000_000;
  const now = startedAt + 10 * 60 * 1000;
  const cues = futureWalkCues([part(10), part(5)], startedAt, now);
  expect(cues.map((cue) => cue.tag)).toEqual(['gram-walk-2']);
});
