import { ArrowLeft, Check } from 'lucide-preact';
import { TilePattern } from './Brand.jsx';
import { Button, cx, PRESS, ProgressBar, TONE_SOFT } from './ui.jsx';
import { hasGrammarLesson } from '../lib/grammar.js';
import { href } from '../lib/router.js';
import { faNum } from '../lib/text.js';

// The grammar course outline as a path: a summary card on top, then each chapter as a vertical line of lesson stops.
// A stop is done (quiz taken), next (the first ready lesson not done yet), open (ready) or soon (not written yet).

/** Status of every lesson, worked out once for the whole outline. */
export function lessonStates(lessons, done) {
  const next = lessons.find((ls) => hasGrammarLesson(ls.n) && !done[ls.n]);
  const state = {};
  for (const ls of lessons) {
    state[ls.n] = done[ls.n] ? 'done' : ls === next ? 'next' : hasGrammarLesson(ls.n) ? 'open' : 'soon';
  }
  return { state, next };
}

/** Top card: how far the learner is in the course and one button to the next lesson. */
export function CourseSummary({ finished, total, next }) {
  return (
    <section aria-labelledby="g-summary" class="relative mt-3 overflow-hidden rounded-2xl bg-brand-soft p-5 text-brand">
      <TilePattern class="pointer-events-none absolute -top-4 -end-4 size-36 opacity-20 [mask-image:radial-gradient(circle_at_center,black,transparent_70%)]" />
      <p class="relative text-caption font-bold">دوره‌ی گرامر · {faNum(total)} درس</p>
      <h2 id="g-summary" class="relative mt-1 text-h3 font-black text-ink">
        {next ? (finished ? `ادامه با درس ${faNum(next.n)}` : 'از درس اول شروع کن') : 'همه‌ی درس‌های آماده را خواندی'}
      </h2>
      {next && <p class="relative text-body text-muted">{next.t}</p>}
      <div class="relative mt-4 flex items-center gap-3">
        <ProgressBar value={finished} max={total} tone="brand" track="bg-surface/70" label="پیشرفت دوره‌ی گرامر" />
        <span class="shrink-0 text-caption font-bold">{faNum(finished)} از {faNum(total)}</span>
      </div>
      {next && (
        <Button as="a" href={href(`/grammar/${next.n}`)} class="relative mt-4 w-full sm:w-auto">
          {finished ? 'ادامه' : 'شروع'}
          <ArrowLeft size={18} aria-hidden="true" />
        </Button>
      )}
    </section>
  );
}

const NODE = {
  done: 'bg-secondary text-on-brand',
  next: 'bg-brand text-on-brand ring-4 ring-brand-soft',
  open: 'border-2 border-line-strong bg-surface text-muted',
  soon: 'bg-sunken text-muted',
};

function Stop({ ls, state, score }) {
  const ready = state !== 'soon';
  const sub = state === 'done' && score ? `آزمون: ${faNum(score.score)} از ${faNum(score.total)}` : state === 'next' ? 'درس بعدی تو' : state === 'soon' ? 'به‌زودی' : null;
  const body = (
    <>
      <span class={cx('relative z-10 grid size-10 shrink-0 place-items-center rounded-full text-caption font-bold', NODE[state])}>
        {state === 'done' ? <Check size={18} strokeWidth={2.6} aria-label="خوانده شده" /> : faNum(ls.n)}
      </span>
      <span class={cx('min-w-0 flex-1 rounded-2xl border px-4 py-3', state === 'next' ? 'border-brand/40 bg-surface shadow-sm' : 'border-line bg-surface')}>
        <span class="block font-bold leading-snug">{ls.t}</span>
        {sub && <span class={cx('block text-caption', state === 'next' ? 'font-bold text-brand' : 'text-muted')}>{sub}</span>}
      </span>
    </>
  );
  return (
    <li>
      {ready ? (
        <a href={href(`/grammar/${ls.n}`)} aria-current={state === 'next' ? 'step' : undefined} class={cx('flex items-center gap-3 hover:[&>span:last-child]:border-line-strong', PRESS)}>
          {body}
        </a>
      ) : (
        <div class="flex items-center gap-3 opacity-70">{body}</div>
      )}
    </li>
  );
}

/** One chapter: a tinted «فصل N» pill, its title, then its lessons as stops on a vertical line. */
export function ChapterPath({ chapter, tone, state, done }) {
  const finished = chapter.lessons.filter((ls) => done[ls.n]).length;
  const id = `gch-${chapter.n}`;
  return (
    <section aria-labelledby={id}>
      <div class="mb-3 flex items-center gap-2">
        <span class={cx('shrink-0 rounded-full px-3 py-0.5 text-caption font-bold', TONE_SOFT[tone])}>فصل {faNum(chapter.n)}</span>
        <h2 id={id} class="min-w-0 flex-1 text-body-lg font-extrabold leading-snug">{chapter.t}</h2>
        <span class="shrink-0 text-caption text-muted">{faNum(finished)}/{faNum(chapter.lessons.length)}</span>
      </div>
      <div class="relative">
        {/* The path: a thin line behind the stops, through their centres. */}
        <span aria-hidden="true" class="absolute inset-y-5 start-[calc(1.25rem-1px)] w-0.5 rounded-full bg-line" />
        <ol class="space-y-2.5">
          {chapter.lessons.map((ls) => (
            <Stop key={ls.n} ls={ls} state={state[ls.n]} score={done[ls.n]} />
          ))}
        </ol>
      </div>
    </section>
  );
}
