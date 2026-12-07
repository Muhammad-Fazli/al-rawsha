import { STEPS } from '../lib/access.js';
import { stepDone } from '../lib/store.js';
import { cx, PRESS, TONE_SOFT } from './ui.jsx';
import { faNum, LEVELS, titleLang } from '../lib/text.js';

/** Four arcs around the lesson number, one per step; a finished step fills its arc. */
function StepRing({ steps }) {
  const R = 25;
  const C = 2 * Math.PI * R;
  const gap = 9; // px of space between arcs
  const seg = C / 4;
  return (
    <svg viewBox="0 0 56 56" class="absolute inset-0 size-full -rotate-90">
      {steps.map((st, i) => (
        <circle
          key={st.k}
          cx="28"
          cy="28"
          r={R}
          fill="none"
          stroke-width="3.5"
          stroke-linecap="round"
          stroke-dasharray={`${seg - gap} ${C - seg + gap}`}
          stroke-dashoffset={-(i * seg + gap / 2)}
          class={st.ok ? 'stroke-secondary' : 'stroke-sunken'}
        />
      ))}
    </svg>
  );
}

/** One lesson as a full-width card: the number inside its step ring · title. Tapping opens LessonSteps. */
export function LessonCard({ l, lesson, done, current, onOpen }) {
  const tone = LEVELS[l].tone;
  const steps = STEPS.map((s) => ({ ...s, ok: stepDone(l, lesson.h, s.k) }));
  const okCount = steps.filter((s) => s.ok).length;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={`درس ${faNum(lesson.h)}: ${lesson.t}${done ? ' (تمام‌شده)' : ''} — ${faNum(okCount)} از ۴ گام`}
      class={cx(
        'flex w-full items-center gap-4 border bg-surface p-4 text-start rounded-2xl shadow-xs transition hover:border-line-strong hover:shadow-sm',
        current ? 'border-brand ring-2 ring-brand-soft' : 'border-line',
        PRESS,
      )}
    >
      <span class="relative grid size-14 shrink-0 place-items-center" aria-hidden="true">
        <StepRing steps={steps} />
        <span class={cx('grid size-10 place-items-center rounded-full text-body-lg font-black', done ? 'bg-secondary text-canvas' : TONE_SOFT[tone])}>{faNum(lesson.h)}</span>
      </span>

      <span class="flex min-w-0 flex-1 flex-col gap-1">
        {current && <span class="w-fit rounded-full bg-brand-soft px-2 py-px text-label font-bold text-brand">ادامه</span>}
        <span lang={titleLang(lesson.t)} class="line-clamp-2 text-body-lg font-extrabold leading-snug">{lesson.t}</span>
      </span>
    </button>
  );
}
