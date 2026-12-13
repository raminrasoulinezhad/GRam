import { easterSunday, holidayOn, seasonStarts } from '@/lib/holidays';
import { HOLIDAY_THEMES, THEMES } from '@/ui/themes';

const on = (y: number, m: number, d: number) => holidayOn(new Date(y, m - 1, d))?.name ?? null;

describe('Canadian holidays', () => {
  it.each([
    // Moving dates, checked against published calendars.
    [2026, 4, 3, 'Easter'], // Good Friday
    [2026, 4, 6, 'Easter'], // Easter Monday
    [2027, 3, 26, 'Easter'],
    [2026, 5, 18, 'Victoria Day'],
    [2027, 5, 24, 'Victoria Day'], // May 24 itself is the Monday
    [2026, 9, 7, 'Labour Day'],
    [2026, 10, 12, 'Thanksgiving'],
    [2027, 10, 11, 'Thanksgiving'],
    // Fixed dates and the longer runs.
    [2026, 12, 31, 'New Year'],
    [2027, 1, 1, 'New Year'],
    [2026, 2, 14, "Valentine's Day"],
    [2026, 3, 17, "St. Patrick's Day"],
    [2026, 7, 1, 'Canada Day'],
    [2026, 9, 30, 'National Day for Truth and Reconciliation'],
    [2026, 10, 25, 'Halloween'],
    [2026, 10, 31, 'Halloween'],
    [2026, 11, 11, 'Remembrance Day'],
    [2026, 12, 20, 'Christmas'],
    [2026, 12, 26, 'Christmas'], // Boxing Day
    // A week, from the day itself.
    [2027, 1, 6, 'New Year'],
    [2026, 2, 20, "Valentine's Day"],
    [2026, 4, 9, 'Easter'],
    [2026, 5, 24, 'Victoria Day'],
    [2026, 7, 7, 'Canada Day'],
    [2026, 9, 13, 'Labour Day'],
    [2026, 10, 6, 'National Day for Truth and Reconciliation'],
    [2026, 10, 18, 'Thanksgiving'],
    [2026, 11, 17, 'Remembrance Day'],
    // Seasons, a week from their first day.
    [2026, 3, 20, 'Spring'],
    [2026, 3, 26, 'Spring'],
    [2026, 6, 21, 'Summer'],
    [2026, 6, 27, 'Summer'],
    [2026, 9, 22, 'Autumn'],
    [2026, 9, 28, 'Autumn'],
    // Where they meet a holiday: the season gets its first day, then the holiday wins.
    [2026, 3, 19, "St. Patrick's Day"],
    [2026, 12, 21, 'Winter'],
    [2026, 12, 22, 'Christmas'],
    [2026, 12, 27, 'Winter'],
    // Good Friday five days into spring.
    [2027, 3, 25, 'Spring'],
  ])('%i-%i-%i is %s', (y, m, d, name) => {
    expect(on(y, m, d)).toBe(name);
  });

  it.each([
    [2026, 4, 2], // the day before Good Friday
    [2027, 1, 7],
    [2026, 2, 21],
    [2026, 4, 10], // a week after Good Friday
    [2026, 5, 25], // a week after Victoria Day
    [2026, 7, 8],
    [2026, 9, 14], // the second Monday of September
    [2026, 10, 24],
    [2026, 12, 19],
    [2026, 12, 28],
    [2026, 12, 30],
    [2026, 6, 15],
  ])('%i-%i-%i is an ordinary day', (y, m, d) => {
    expect(on(y, m, d)).toBeNull();
  });

  it('finds Easter Sunday across years', () => {
    expect(easterSunday(2024)).toEqual([3, 31]);
    expect(easterSunday(2025)).toEqual([4, 20]);
    expect(easterSunday(2038)).toEqual([4, 25]); // the latest possible
  });

  it('finds the first day of each season, as published for Toronto', () => {
    const days = (y: number) => seasonStarts(y).map((s) => s.day);
    expect(days(2024)).toEqual([19, 20, 22, 21]);
    expect(days(2025)).toEqual([20, 20, 22, 21]);
    expect(days(2026)).toEqual([20, 21, 22, 21]);
    expect(days(2027)).toEqual([20, 21, 23, 21]);
  });

  it('paints every holiday with a palette that exists', () => {
    for (let d = new Date(2026, 0, 1); d.getFullYear() === 2026; d.setDate(d.getDate() + 1)) {
      const h = holidayOn(d);
      if (h) expect(h.palette === 'canadian' ? THEMES.canadian : HOLIDAY_THEMES[h.palette]).toBeDefined();
    }
  });
});
