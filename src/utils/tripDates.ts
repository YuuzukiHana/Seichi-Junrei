import type { DayPlan, Season } from '../types/travel';

export type TripStartDates = Record<Season, string>;

// These dates identify the reference material, not a user's departure.
export const SAMPLE_START_DATES: Readonly<TripStartDates> = {
  winter: '2027-01-22',
  summer: '2027-07-18',
};
export const TRIP_DAYS = 30;
export const FIRST_TRIP_DATE = '0001-01-01';
export const LAST_TRIP_DATE = '9999-12-02'; // Keep all 30 dates in the four-digit ISO range.
const DAY = 86_400_000;
const WEEKDAYS = '日一二三四五六';

// Civil dates are calculated at UTC midnight. Only "today" needs a JST offset.
export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < FIRST_TRIP_DATE) return false;
  const ms = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

export function isTripStartDate(value: unknown): value is string {
  return isCalendarDate(value) && value <= LAST_TRIP_DATE;
}

export function isTripStartDates(value: unknown): value is TripStartDates {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const dates = value as Partial<TripStartDates>;
  return Object.keys(value).length === 2 &&
    Object.prototype.hasOwnProperty.call(value, 'winter') && Object.prototype.hasOwnProperty.call(value, 'summer') &&
    isTripStartDate(dates.winter) && isTripStartDate(dates.summer);
}

export function nextTripStartDate(season: Season, now = Date.now()): string {
  const today = new Date(now + 9 * 3_600_000).toISOString().slice(0, 10);
  const suffix = SAMPLE_START_DATES[season].slice(4);
  const year = Number(today.slice(0, 4));
  return String(year + Number(today.slice(4) > suffix)).padStart(4, '0') + suffix;
}

/** Day 1 is departure. Day 0 and negative values support advance booking reminders. */
export function tripDateAt(startDate: string, day: number): string {
  return new Date(Date.parse(startDate + 'T00:00:00Z') + (day - 1) * DAY).toISOString().slice(0, 10);
}

export function tripDayNumber(startDate: string, date: string): number {
  return 1 + (Date.parse(date + 'T00:00:00Z') - Date.parse(startDate + 'T00:00:00Z')) / DAY;
}

/** Use exact reference dates only. Do not infer dates for a new festival edition. */
export function referenceTripDays(season: Season, startDate: string, referenceDays: number[]): number[] {
  const offset = tripDayNumber(startDate, SAMPLE_START_DATES[season]) - 1;
  return referenceDays.map((day) => day + offset).filter((day) => day >= 1 && day <= TRIP_DAYS);
}

/** Same rule as the JR sale calculator. A missing previous-month date falls on the 1st. */
export function railSaleDate(ride: string): { sale: string; adjusted: boolean } {
  const firstOfMonth = ride.slice(0, 7) + '-01';
  const previousEnd = tripDateAt(firstOfMonth, 0);
  const adjusted = ride.slice(-2) > previousEnd.slice(-2);
  return { sale: adjusted ? firstOfMonth : previousEnd.slice(0, 8) + ride.slice(-2), adjusted };
}

export function tripWeekday(iso: string): string {
  return '周' + WEEKDAYS[new Date(iso + 'T00:00:00Z').getUTCDay()];
}

export function tripDateLabel(startDate: string, day = 1): string {
  const iso = tripDateAt(startDate, day);
  return `${iso.slice(0, 4)}年${Number(iso.slice(5, 7))}月${Number(iso.slice(8))}日（${tripWeekday(iso)}）`;
}

export function tripRangeLabel(startDate: string): string {
  const end = tripDateAt(startDate, TRIP_DAYS);
  return `${startDate.replace(/-/g, '.')} – ${end.slice(startDate.slice(0, 4) === end.slice(0, 4) ? 5 : 0).replace(/-/g, '.')}`;
}

export function tripYearLabel(startDate: string): string {
  const first = startDate.slice(0, 4);
  const last = tripDateAt(startDate, TRIP_DAYS).slice(0, 4);
  return first === last ? first : `${first}–${last}`;
}

/** Project dates on copies, keeping the source plan and all user content intact. */
export function dateTripDays(plans: DayPlan[], startDate: string): DayPlan[] {
  return plans.map((plan) => ({
    ...plan,
    dateISO: tripDateAt(startDate, plan.day),
    dateLabel: tripDateLabel(startDate, plan.day),
  }));
}
