import { CARD, cx } from './ui.jsx';
import { monthCalendar, WEEK_SHORT } from '../lib/activity.js';
import { useStore } from '../lib/store.js';
import { faNum } from '../lib/text.js';

/** «فعالیت»: a minimal solar-month calendar; days with any review or lesson are green, today is ringed. */
export function WeekChart() {
  const { title, lead, days, active } = monthCalendar(useStore('activity').days);
  return (
    <section aria-labelledby="cal-title" class={cx(CARD, 'mt-4 rounded-2xl p-4')}>
      <div class="flex items-baseline justify-between gap-3">
        <h2 id="cal-title" class="font-extrabold">فعالیت · {title}</h2>
        <p class="text-caption text-muted">
          <span class="text-h3 font-black text-ink">{faNum(active)}</span> روز فعال
        </p>
      </div>
      <div class="mt-4 grid grid-cols-7 gap-1.5 text-center" role="grid" aria-label={`تقویم ${title}`}>
        {WEEK_SHORT.map((s) => (
          <span key={s} class="pb-1 text-label text-muted" aria-hidden="true">{s}</span>
        ))}
        {Array.from({ length: lead }, (_, i) => <span key={`e${i}`} aria-hidden="true" />)}
        {days.map((d) => (
          <span
            key={d.key}
            role="gridcell"
            aria-label={`${faNum(d.n)} ${title}${d.count ? ` — ${faNum(d.count)} فعالیت` : ''}`}
            class={cx(
              'mx-auto grid aspect-square w-full max-w-10 place-items-center rounded-full text-caption',
              d.count ? 'bg-secondary font-bold text-canvas' : d.isFuture ? 'text-muted/50' : 'text-ink',
              d.isToday && 'ring-2 ring-secondary ring-offset-2 ring-offset-surface',
            )}
          >
            {faNum(d.n)}
          </span>
        ))}
      </div>
    </section>
  );
}
