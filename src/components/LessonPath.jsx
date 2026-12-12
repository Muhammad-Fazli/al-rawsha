import { ArrowLeft, ChevronLeft } from 'lucide-preact';
import { TilePattern } from './Brand.jsx';
import { Cedar } from './LebanonArt.jsx';
import { Button, cx, PRESS, ProgressBar, TONE_BG, TONE_SOFT, TONE_TEXT } from './ui.jsx';
import { faNum, LEVELS } from '../lib/text.js';

// «درسنامه» as a journey: a summary card with one «ادامه» button, the three levels as tinted cards with
// their lessons strung like beads, and inside a level the lessons as stops on one line (Learn.jsx).

const keyOf = (l, h) => `${l}-${h}`;

/** The lesson to continue with: the last one opened if not finished, else the first unfinished one. */
export function nextLesson(levels, progress) {
  const last = progress.last;
  if (last && !progress.done[keyOf(last.l, last.h)] && levels[last.l - 1]?.lessons[last.h - 1]) {
    return { l: last.l, lesson: levels[last.l - 1].lessons[last.h - 1] };
  }
  for (const lv of levels) {
    const lesson = lv.lessons.find((ls) => !progress.done[keyOf(lv.l, ls.h)]);
    if (lesson) return { l: lv.l, lesson };
  }
  return null;
}

/** Top card: overall progress and one button to the next lesson. */
export function LessonsSummary({ finished, total, next }) {
  return (
    <section aria-labelledby="ls-summary" class="relative mt-2 overflow-hidden rounded-2xl bg-hero p-5 text-hero-ink">
      <Cedar class="pointer-events-none absolute -bottom-6 -end-4 size-36 text-hero-ink opacity-10" />
      <p class="relative text-caption font-bold text-hero-muted">درسنامه · {faNum(total)} درس در ۳ سطح</p>
      <h2 id="ls-summary" class="relative mt-1 text-h3 font-black">
        {next ? (finished ? `ادامه: درس ${faNum(next.lesson.h)} ${LEVELS[next.l].short}` : 'از اولین درس شروع کن') : 'همه‌ی درس‌ها را تمام کردی'}
      </h2>
      {next && <p class="relative text-body text-hero-muted">{next.lesson.t}</p>}
      <div class="relative mt-4 flex items-center gap-3">
        <ProgressBar value={finished} max={total} tone="secondary" track="bg-hero-ink/15" label="پیشرفت درسنامه" />
        <span class="shrink-0 text-caption font-bold">{faNum(finished)} از {faNum(total)}</span>
      </div>
      {next && (
        <Button as="a" href={`#/learn?l=${next.l}&open=${next.lesson.h}`} variant="onHero" class="relative mt-4 w-full sm:w-auto">
          {finished ? 'ادامه' : 'شروع'} <ArrowLeft size={18} aria-hidden="true" />
        </Button>
      )}
    </section>
  );
}

/** One level: tinted card, its lessons as a string of beads (filled = finished), progress and count. */
export function LevelPathCard({ level, done, current }) {
  const { name, short, tone } = LEVELS[level.l];
  const finished = level.lessons.filter((ls) => done[keyOf(level.l, ls.h)]).length;
  return (
    <a
      href={`#/learn?l=${level.l}`}
      aria-label={`${short}: ${name} — ${faNum(finished)} از ${faNum(level.lessons.length)} درس`}
      class={cx('group relative block overflow-hidden rounded-2xl p-5 hover:-translate-y-0.5', TONE_SOFT[tone], PRESS)}
    >
      <TilePattern class="pointer-events-none absolute -top-4 -end-4 size-32 opacity-20 [mask-image:radial-gradient(circle_at_center,black,transparent_70%)]" />
      <span class="relative flex items-center gap-3">
        <span class="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface text-h3 font-black shadow-xs">{faNum(level.l)}</span>
        <span class="min-w-0 flex-1">
          <span class="block text-caption font-bold">{short}</span>
          <span class="block text-h3 font-black text-ink">{name}</span>
        </span>
        <ChevronLeft size={22} class="shrink-0 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
      </span>

      {/* The level's lessons as beads on a thread. */}
      <span aria-hidden="true" dir="ltr" class="relative mt-4 flex items-center">
        <span class="absolute inset-x-1 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-surface/80" />
        <span class="relative flex w-full justify-between">
          {level.lessons.map((ls) => {
            const isDone = done[keyOf(level.l, ls.h)];
            const isCurrent = current?.l === level.l && current?.lesson.h === ls.h;
            return (
              <span
                key={ls.h}
                class={cx(
                  'size-3 rounded-full border-2',
                  isDone ? cx(TONE_BG[tone], 'border-transparent') : 'border-current/30 bg-surface',
                  isCurrent && 'size-4 ring-4 ring-surface/80',
                )}
              />
            );
          })}
        </span>
      </span>

      <span class="relative mt-4 flex items-center justify-between text-caption">
        <span class={cx('font-bold', TONE_TEXT[tone])}>{faNum(level.lessons.length)} درس</span>
        {finished > 0 && <span class="text-muted">{`${faNum(finished)} درس تمام شد`}</span>}
      </span>
    </a>
  );
}

/** Header of a level's own page: name, progress, and the line the lessons below hang on. */
export function LevelHeader({ level, done }) {
  const { name, short, tone } = LEVELS[level.l];
  const finished = level.lessons.filter((ls) => done[keyOf(level.l, ls.h)]).length;
  return (
    <section class={cx('relative mt-2 overflow-hidden rounded-2xl p-5', TONE_SOFT[tone])} aria-label={`${short}: ${name}`}>
      <TilePattern class="pointer-events-none absolute -top-4 -end-4 size-32 opacity-20 [mask-image:radial-gradient(circle_at_center,black,transparent_70%)]" />
      <p class="relative text-caption font-bold">{short}</p>
      <p class="relative text-h2 font-black text-ink">{name}</p>
      <div class="relative mt-3 flex items-center gap-3">
        <ProgressBar value={finished} max={level.lessons.length} tone={tone} track="bg-surface/70" label={`پیشرفت ${short}`} />
        <span class="shrink-0 text-caption font-bold">{faNum(finished)} از {faNum(level.lessons.length)}</span>
      </div>
    </section>
  );
}
