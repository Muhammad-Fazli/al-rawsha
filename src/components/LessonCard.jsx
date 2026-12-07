import { Check } from 'lucide-preact';
import { STEPS } from '../lib/access.js';
import { stepDone } from '../lib/store.js';
import { cx, PRESS, TONE_SOFT } from './ui.jsx';
import { faNum, LEVELS } from '../lib/text.js';

// One 3D picture per lesson (Microsoft Fluent Emoji, MIT licence), stored in public/icons/lessons/l{level}-{lesson}.png.
export const lessonIcon = (l, h) => `./icons/lessons/l${l}-${h}.png`;

/** Small arcade drawn behind the lesson picture — the brand's arch, very faint. */
function TileArch() {
  return (
    <svg viewBox="0 0 80 80" class="absolute inset-0 size-full opacity-20" aria-hidden="true">
      <path d="M14 80V40a26 26 0 0 1 52 0v40" fill="none" stroke="currentColor" stroke-width="2" />
      <path d="M24 80V42a16 16 0 0 1 32 0v38" fill="none" stroke="currentColor" stroke-width="1" />
    </svg>
  );
}

/** One lesson as a full-width card: picture · number · title · the four steps. Tapping opens LessonSteps. */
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
      <span class={cx('relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl', TONE_SOFT[tone])}>
        <TileArch />
        <img src={lessonIcon(l, lesson.h)} alt="" width="56" height="56" loading="lazy" decoding="async" class="relative size-14 drop-shadow-sm" />
        {done && (
          <span class="absolute end-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-secondary text-canvas">
            <Check size={14} strokeWidth={3} aria-hidden="true" />
          </span>
        )}
      </span>

      <span class="flex min-w-0 flex-1 flex-col gap-1">
        <span class="flex items-center gap-2 text-caption font-semibold text-muted">
          درس {faNum(lesson.h)}
          {current && <span class="rounded-full bg-brand-soft px-2 py-px text-label font-bold text-brand">ادامه</span>}
        </span>
        <span class="line-clamp-2 text-body-lg font-extrabold leading-snug">{lesson.t}</span>
        <span class="mt-2 grid grid-cols-4 gap-1" aria-hidden="true">
          {steps.map((s) => (
            <span key={s.k} title={s.title} class={cx('h-1.5 rounded-full', s.ok ? 'bg-secondary' : 'bg-sunken')} />
          ))}
        </span>
      </span>
    </button>
  );
}
