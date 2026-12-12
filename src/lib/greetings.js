// Lebanese greetings by time of day. The home screen greets the learner the way a Lebanese host would,
// so the first thing they read is the dialect itself (Arabic with its Persian pronunciation and meaning).

/** Sorted by `from` (hour of the day, 0–23). The last entry also covers the small hours, before the first `from`. */
export const GREETINGS = [
  { from: 5, ar: 'صباح الخير', pr: 'صَباح الخیر', fa: 'صبح بخیر' },
  { from: 12, ar: 'نهارك سعيد', pr: 'نَهارَك سَعید', fa: 'روزت خوش' },
  { from: 17, ar: 'مسا الخير', pr: 'مَسا الخیر', fa: 'عصر بخیر' },
  { from: 21, ar: 'أهلين', pr: 'أَهلین', fa: 'سلام' },
];

/** The greeting for this hour: the latest entry that has started; before the first one, the night greeting. */
export function greetingAt(date = new Date()) {
  const hour = date.getHours();
  return [...GREETINGS].reverse().find((g) => hour >= g.from) || GREETINGS[GREETINGS.length - 1];
}
