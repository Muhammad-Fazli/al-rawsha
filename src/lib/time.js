// Time units (ms) and the "in 3 days" phrasing shared by the review screens.

export const SEC = 1000;
export const MIN = 60 * SEC;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

const rtf = new Intl.RelativeTimeFormat('fa', { numeric: 'auto' });

/** «۲ ساعت دیگر»: a future timestamp as minutes (under an hour), hours (under a day) or days from now. */
export function relativeTime(ts) {
  const m = Math.round((ts - Date.now()) / MIN);
  if (m < 60) return rtf.format(Math.max(1, m), 'minute');
  const h = Math.round(m / 60);
  return h < 24 ? rtf.format(h, 'hour') : rtf.format(Math.round(h / 24), 'day');
}

/** Whole days from now to `ts` (negative once past). */
export const daysFromNow = (ts) => Math.round((ts - Date.now()) / DAY);
