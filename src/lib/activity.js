// The learner's week at a glance: reviews per day, Saturday to Friday (the Iranian week).
import { today } from './store.js';

/** Saturday first. `short` labels the chart's axis, `name` is read in its tooltip and by screen readers. */
const WEEK_DAYS = [
  { short: 'ش', name: 'شنبه' },
  { short: 'ی', name: 'یکشنبه' },
  { short: 'د', name: 'دوشنبه' },
  { short: 'س', name: 'سه‌شنبه' },
  { short: 'چ', name: 'چهارشنبه' },
  { short: 'پ', name: 'پنجشنبه' },
  { short: 'ج', name: 'جمعه' },
];

/** JS weekday (Sunday = 0) → position in WEEK_DAYS (Saturday = 0). */
const fromSaturday = (jsDay) => (jsDay + 1) % 7;

/**
 * This week's activity: `{ days: [{ key, short, name, count, isToday, isFuture }], total, max }`.
 * `activityDays` is the store's `activity.days` map ({ 'YYYY-MM-DD': count }).
 */
export function weekActivity(activityDays, now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - fromSaturday(now.getDay()));
  const todayKey = today(now);
  let total = 0;
  let max = 0;
  const days = WEEK_DAYS.map((label, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = today(d);
    const count = activityDays[key] || 0;
    total += count;
    max = Math.max(max, count);
    return { ...label, key, count, isToday: key === todayKey, isFuture: d > now };
  });
  return { days, total, max };
}

/* ───────────── Solar (Jalali) month calendar ───────────── */

const jalaliNum = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' });
const jalaliMonth = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { month: 'long' });
const jparts = (d) => Object.fromEntries(jalaliNum.formatToParts(d).filter((p) => p.type !== 'literal').map((p) => [p.type, +p.value]));

/**
 * The current solar month as calendar cells: `{ title, lead, days: [{ key, n, count, isToday, isFuture }], active }`.
 * `lead` = empty cells before day 1 (weeks start on Saturday); `active` = days of the month with any activity.
 */
export function monthCalendar(activityDays, now = new Date()) {
  const noon = new Date(now);
  noon.setHours(12, 0, 0, 0);
  const { month, day } = jparts(noon);
  const first = new Date(noon);
  first.setDate(noon.getDate() - (day - 1));
  const todayKey = today(now);
  const days = [];
  for (let d = new Date(first); jparts(d).month === month; d.setDate(d.getDate() + 1)) {
    const key = today(d);
    days.push({ key, n: jparts(d).day, count: activityDays[key] || 0, isToday: key === todayKey, isFuture: key > todayKey });
  }
  const title = `${jalaliMonth.format(noon)} ${jparts(noon).year.toLocaleString('fa-IR', { useGrouping: false })}`;
  return { title, lead: fromSaturday(first.getDay()), days, active: days.filter((d) => d.count).length };
}

export const WEEK_SHORT = WEEK_DAYS.map((d) => d.short);
