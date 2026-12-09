import { easterSunday, holidayOn } from '@/lib/holidays';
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
  ])('%i-%i-%i is %s', (y, m, d, name) => {
    expect(on(y, m, d)).toBe(name);
  });

  it.each([
    [2026, 4, 2], // the day before Good Friday
    [2026, 4, 7], // the day after Easter Monday
    [2026, 5, 25], // the day after Victoria Day
    [2026, 9, 14], // the second Monday of September
    [2026, 10, 24],
    [2026, 12, 19],
    [2026, 12, 27],
    [2026, 6, 15],
  ])('%i-%i-%i is an ordinary day', (y, m, d) => {
    expect(on(y, m, d)).toBeNull();
  });

  it('finds Easter Sunday across years', () => {
    expect(easterSunday(2024)).toEqual([3, 31]);
    expect(easterSunday(2025)).toEqual([4, 20]);
    expect(easterSunday(2038)).toEqual([4, 25]); // the latest possible
  });

  it('paints every holiday with a palette that exists', () => {
    for (let d = new Date(2026, 0, 1); d.getFullYear() === 2026; d.setDate(d.getDate() + 1)) {
      const h = holidayOn(d);
      if (h) expect(h.palette === 'canadian' ? THEMES.canadian : HOLIDAY_THEMES[h.palette]).toBeDefined();
    }
  });
});
