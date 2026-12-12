import { CARD, cx } from './ui.jsx';
import { weekActivity } from '../lib/activity.js';
import { useStore } from '../lib/store.js';
import { faNum } from '../lib/text.js';

// One series, one hue: each bar is a day's reviews. Today is the emphasised bar and the only one with a direct label;
// every other value shows on hover / focus. A screen-reader list carries the same numbers.

/** A day with any activity still gets a visible stub, so one review never looks like zero. */
const MIN_BAR = 6;
const barHeight = (count, max) => (count ? Math.max(MIN_BAR, Math.round((count / max) * 100)) : 0);

function Bar({ day, max }) {
  const label = `${day.name}: ${faNum(day.count)} مرور`;
  return (
    <li class="flex flex-1 flex-col items-center gap-2">
      <div tabIndex={day.isFuture ? undefined : 0} aria-label={label} class="group relative flex h-28 w-full max-w-10 items-end rounded-lg bg-sunken/60 outline-offset-2">
        {/* The height is data — the one runtime style here. */}
        <div class={cx('w-full rounded-lg transition-[height] duration-500 ease-[var(--ease-soft)]', day.isToday ? 'bg-secondary' : 'bg-brand')} style={{ height: `${barHeight(day.count, max)}%` }} />
        <span
          aria-hidden="true"
          class={cx(
            'pointer-events-none absolute inset-x-0 -top-8 mx-auto w-fit rounded-md bg-ink px-2 py-0.5 text-label font-bold whitespace-nowrap text-canvas transition-opacity duration-150',
            day.isToday && day.count ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus:opacity-100',
          )}
        >
          {faNum(day.count)}
        </span>
      </div>
      <span class={cx('text-label', day.isToday ? 'font-black text-ink' : 'text-muted')} aria-hidden="true">{day.short}</span>
    </li>
  );
}

/** «فعالیت این هفته»: reviews per day, Saturday to Friday, with the week's total as the headline. */
export function WeekChart() {
  const { days, total, max } = weekActivity(useStore('activity').days);
  return (
    <section aria-labelledby="week-title" class={cx(CARD, 'mt-4 rounded-2xl p-4')}>
      <div class="flex items-baseline justify-between gap-3">
        <h2 id="week-title" class="font-extrabold">فعالیت این هفته</h2>
        <p class="text-caption text-muted">
          <span class="text-h3 font-black text-ink">{faNum(total)}</span> مرور
        </p>
      </div>
      {total ? (
        <ol class="mt-8 flex items-end justify-between gap-2" aria-label="مرور در هر روز هفته">
          {days.map((d) => (
            <Bar key={d.key} day={d} max={max} />
          ))}
        </ol>
      ) : (
        <p class="mt-3 rounded-xl bg-sunken/60 p-4 text-center text-caption text-muted">
          این هفته هنوز مروری نداشتی. با <a href="#/practice/session?deck=due" class="font-bold text-brand underline-offset-4 hover:underline">لایتنر</a> شروع کن.
        </p>
      )}
    </section>
  );
}
