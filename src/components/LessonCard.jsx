import { CircleCheckBig, ChevronLeft } from 'lucide-preact';
import { CARD, cx, PRESS, TONE_SOFT } from './ui.jsx';
import { faNum, LEVELS } from '../lib/text.js';

/** Lesson number · title · short description · level · progress state. Tapping opens the lesson steps (LessonSteps). */
export function LessonCard({ l, lesson, done, current, onOpen }) {
  const tone = LEVELS[l].tone;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      class={cx(CARD, 'flex w-full items-center gap-4 p-4 text-start hover:border-line-strong', current && 'border-brand', PRESS)}
    >
      <span class={cx('grid size-12 shrink-0 place-items-center text-h3 font-black rounded-md', done ? 'bg-secondary text-canvas' : TONE_SOFT[tone])}>
        {done ? <CircleCheckBig size={22} aria-label="تمام‌شده" /> : faNum(lesson.h)}
      </span>
      <span class="min-w-0 flex-1">
        <span class="flex items-center gap-2 text-caption font-semibold text-muted">
          درس {faNum(lesson.h)}
          {current && <span class="text-brand">· ادامه از اینجا</span>}
        </span>
        <span class="block truncate text-body-lg font-bold">{lesson.t}</span>
        <span class="line-clamp-1 text-caption text-muted">{lesson.intro}</span>
      </span>
      <ChevronLeft size={20} class="shrink-0 text-muted" aria-hidden="true" />
    </button>
  );
}
