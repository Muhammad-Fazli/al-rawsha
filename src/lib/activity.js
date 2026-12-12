// The learner's week at a glance: reviews per day, Saturday to Friday (the Iranian week).
import { today } from './store.js';

/** Saturday first. `short` labels the chart's axis, `name` is read in its tooltip and by screen readers. */
export const WEEK_DAYS = [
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
