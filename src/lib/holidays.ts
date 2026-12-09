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
 * The Canadian holiday on this local date, or null.
 *
 * The federal statutory holidays plus Valentine's, St. Patrick's and Halloween. Provincial days
 * (Family Day, the Civic Holiday) are left out: they differ by province, and the app does not
 * know which one you live in. Most are one day; Christmas runs December 20 to Boxing Day,
 * Halloween the week before, New Year's from the eve, and Easter Good Friday to Easter Monday.
 */
export function holidayOn(date: Date): Holiday | null {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const md = (m: number, d: number) => month === m && day === d;

  if (md(12, 31) || md(1, 1)) return { name: 'New Year', palette: 'newyear' };
  if (md(2, 14)) return { name: "Valentine's Day", palette: 'valentine' };
  if (md(3, 17)) return { name: "St. Patrick's Day", palette: 'stpatrick' };

  const [em, ed] = easterSunday(year);
  const today = dayNumber(year, month, day);
  const easter = dayNumber(year, em, ed);
  if (today >= easter - 2 && today <= easter + 1) return { name: 'Easter', palette: 'easter' };

  // Victoria Day: the Monday before May 25, so the last Monday on or before May 24.
  const may24 = new Date(year, 4, 24).getDay();
  if (md(5, 24 - ((may24 + 6) % 7))) return { name: 'Victoria Day', palette: 'victoria' };
  if (md(7, 1)) return { name: 'Canada Day', palette: 'canadian' };
  if (md(9, nthMonday(year, 9, 1))) return { name: 'Labour Day', palette: 'labour' };
  if (md(9, 30)) return { name: 'National Day for Truth and Reconciliation', palette: 'truth' };
  if (md(10, nthMonday(year, 10, 2))) return { name: 'Thanksgiving', palette: 'thanksgiving' };
  if (month === 10 && day >= 25) return { name: 'Halloween', palette: 'halloween' };
  if (md(11, 11)) return { name: 'Remembrance Day', palette: 'remembrance' };
  if (month === 12 && day >= 20 && day <= 26) return { name: 'Christmas', palette: 'christmas' };
  return null;
}
