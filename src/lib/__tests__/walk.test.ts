import { cueFor, partRemaining, walkPartIndex, walkSeconds } from '@/lib/walk';
import type { WalkPart } from '@/store/types';

const parts: WalkPart[] = [
  { id: 'a', minutes: 5, incline: 0, speedMph: 2.5 },
  { id: 'b', minutes: 10, incline: 6, speedMph: 3.2 },
];

describe('the walk clock', () => {
  it('sums the parts and starts in the first one', () => {
    expect(walkSeconds(parts)).toBe(15 * 60);
    expect(walkPartIndex(parts, 0)).toBe(0);
    expect(partRemaining(parts, 0)).toBe(5 * 60);
  });

  it('gives the boundary to the next part', () => {
    expect(walkPartIndex(parts, 5 * 60 - 1)).toBe(0);
    expect(walkPartIndex(parts, 5 * 60)).toBe(1);
    expect(partRemaining(parts, 5 * 60)).toBe(10 * 60);
  });

  it('is finished exactly when the last part ends', () => {
    expect(walkPartIndex(parts, 15 * 60 - 1)).toBe(1);
    expect(walkPartIndex(parts, 15 * 60)).toBe(2);
    expect(partRemaining(parts, 15 * 60)).toBe(0);
  });
});

describe('what gets announced', () => {
  it('says the incline and speed of a new part, once', () => {
    const cue = cueFor(parts, 0, null);
    expect(cue).toMatchObject({ index: 0, kind: 'go' });
    expect(cue?.body).toContain('0–5 min');
    expect(cue?.body).toContain('0°');
    expect(cue?.body).toContain('2.5 mph');
    expect(cueFor(parts, 30, 0)).toBeNull();
  });

  it('announces the next part when its time starts', () => {
    const cue = cueFor(parts, 5 * 60, 0);
    expect(cue).toMatchObject({ index: 1, kind: 'go' });
    expect(cue?.body).toContain('5–15 min');
    expect(cue?.body).toContain('6°');
    expect(cue?.body).toContain('3.2 mph');
  });

  it('says the walk is finished at the end, and stays quiet if that was long ago', () => {
    expect(cueFor(parts, 15 * 60, 1)?.kind).toBe('done');
    expect(cueFor(parts, 15 * 60 + 31, 1)?.kind).toBe('quiet');
  });
});
