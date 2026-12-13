import type { HolidayThemeId } from '@/ui/themes';

/** The palette a holiday paints with. Canada Day borrows the Canadian theme. */
export type HolidayPalette = HolidayThemeId | 'canadian';

export type Holiday = { name: string; palette: HolidayPalette };

/** Easter Sunday as [month (1-12), day], by the Gregorian computus (Meeus/Jones/Butcher). */
export function easterSunday(year: number): [number, number] {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return [month, day];
}

/** Day of the month of the nth Monday (1-based) of a month (1-12). */
function nthMonday(year: number, month: number, n: number): number {
  const first = new Date(year, month - 1, 1).getDay();
  return 1 + ((8 - first) % 7) + (n - 1) * 7;
}

/** Days since a fixed epoch for a local calendar date, so ranges can be compared. */
function dayNumber(year: number, month: number, day: number): number {
  return Math.round(new Date(year, month - 1, day).getTime() / 86_400_000);
}

/**
 * The first day of each season as [month, day], in Toronto time.
 *
 * The equinoxes and solstices drift about six hours a year and jump back on leap years, so the
 * date moves between two neighbours.
 * shortcut: the constants fit 2000-2099, refit them after that.
 */
export function seasonStarts(year: number): { name: string; palette: HolidayPalette; month: number; day: number }[] {
  const y = year % 100;
  const day = (c: number) => Math.floor(c + 0.2422 * y) - Math.floor(y / 4);
  return [
    { name: 'Spring', palette: 'spring', month: 3, day: day(20.14) },
    { name: 'Summer', palette: 'summer', month: 6, day: day(20.87) },
    { name: 'Autumn', palette: 'autumn', month: 9, day: day(22.54) },
    { name: 'Winter', palette: 'winter', month: 12, day: day(21.4) },
  ];
}

/**
 * The Canadian holiday or new season being marked on this local date, or null.
 *
 * The federal statutory holidays plus Valentine's, St. Patrick's and Halloween. Provincial days
 * (Family Day, the Civic Holiday) are left out: they differ by province, and the app does not
 * know which one you live in.
 *
 * Each lasts a week from its day. Halloween and Christmas are the week that leads up to them
 * instead, October 25 to 31 and December 20 to 26, because both are over once the day is.
 *
 * Where two overlap: a season always gets its first day, so December 21 or 22 is Winter in the
 * middle of Christmas, and Spring takes over from St. Patrick's. After that first day the
 * holiday wins.
 */
export function holidayOn(date: Date): Holiday | null {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const today = dayNumber(year, month, day);
  /** Whether today is in the week that starts on this date. */
  const weekFrom = (start: number) => today >= start && today < start + 7;
  const week = (m: number, d: number) => weekFrom(dayNumber(year, m, d));

  // January is still the week that started on the eve.
  if (week(12, 31) || (month === 1 && day <= 6)) return { name: 'New Year', palette: 'newyear' };

  const [em, ed] = easterSunday(year);
  if (weekFrom(dayNumber(year, em, ed) - 2)) return { name: 'Easter', palette: 'easter' };

  const season = seasonStarts(year).find((s) => week(s.month, s.day));
  const christmas = week(12, 20);
  if (season && !(christmas && day !== season.day)) {
    return { name: season.name, palette: season.palette };
  }
  if (christmas) return { name: 'Christmas', palette: 'christmas' };

  if (week(2, 14)) return { name: "Valentine's Day", palette: 'valentine' };
  if (week(3, 17)) return { name: "St. Patrick's Day", palette: 'stpatrick' };
  // Victoria Day: the Monday before May 25, so the last Monday on or before May 24.
  const may24 = new Date(year, 4, 24).getDay();
  if (week(5, 24 - ((may24 + 6) % 7))) return { name: 'Victoria Day', palette: 'victoria' };
  if (week(7, 1)) return { name: 'Canada Day', palette: 'canadian' };
  if (week(9, nthMonday(year, 9, 1))) return { name: 'Labour Day', palette: 'labour' };
  if (week(9, 30)) return { name: 'National Day for Truth and Reconciliation', palette: 'truth' };
  if (week(10, nthMonday(year, 10, 2))) return { name: 'Thanksgiving', palette: 'thanksgiving' };
  if (week(10, 25)) return { name: 'Halloween', palette: 'halloween' };
  if (week(11, 11)) return { name: 'Remembrance Day', palette: 'remembrance' };
  return null;
}
