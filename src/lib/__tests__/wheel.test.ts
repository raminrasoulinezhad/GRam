import { nearestIndex, range, VISIBLE_ITEMS } from '@/lib/wheel';

describe('the visible rows', () => {
  it('are an odd number, so one of them is the middle', () => {
    expect(VISIBLE_ITEMS % 2).toBe(1);
  });
});

describe('building the values', () => {
  it('is inclusive of both ends', () => {
    expect(range(1, 5, 1)).toEqual([1, 2, 3, 4, 5]);
  });

  it('does not leak floating point into a body weight', () => {
    // 30 + 0.5 * 41 is 50.500000000000004 in binary floating point, and a wheel offering that
    // as a weight is not one anyone trusts.
    const kg = range(30, 250, 0.5);
    expect(kg).toContain(50.5);
    expect(kg.every((v) => Number.isFinite(v) && String(v).length <= 5)).toBe(true);
  });

  it('covers the ranges the profile actually offers', () => {
    expect(range(120, 230, 1)).toHaveLength(111);
    expect(range(30, 250, 0.5)).toHaveLength(441);
    expect(range(66, 550, 1)).toHaveLength(485);
  });

  it('returns nothing when the range is backwards', () => {
    expect(range(10, 5, 1)).toEqual([]);
  });
});

describe('finding where a stored value sits', () => {
  const kg = range(30, 250, 0.5);

  it('lands on an exact match', () => {
    expect(kg[nearestIndex(kg, 80)]).toBe(80);
  });

  it('snaps to the nearest row when the value is between two', () => {
    // Weight is stored in kilograms and shown in pounds, so 80 kg is 176.37 lb - not a whole
    // pound, and not on the wheel. Showing the nearest is right; showing nothing is not.
    const lb = range(66, 550, 1);
    expect(lb[nearestIndex(lb, 176.37)]).toBe(176);
  });

  it('clamps to an end rather than failing when the value is off the scale', () => {
    expect(kg[nearestIndex(kg, 5)]).toBe(30);
    expect(kg[nearestIndex(kg, 900)]).toBe(250);
  });

  it('starts at the top when nothing is set', () => {
    expect(nearestIndex(kg, null)).toBe(0);
  });

  it('survives an empty list', () => {
    expect(nearestIndex([], 50)).toBe(0);
  });
});
