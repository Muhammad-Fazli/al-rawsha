import { Check, Undo2, X } from 'lucide-preact';
import { cx, PRESS } from '../ui.jsx';

/** The three self-grades of a flashcard, from worst to best. */
export const GRADES = [
  { k: 'hard', label: 'بلد نبودم', icon: X, cls: 'border-line bg-surface text-danger' },
  { k: 'review', label: 'مرور دوباره', icon: Undo2, cls: 'border-line bg-surface text-accent' },
  { k: 'know', label: 'بلدم', icon: Check, cls: 'border-secondary bg-secondary text-canvas' },
];

/** The grade buttons under a card; they unlock once the card is flipped. */
export function GradeBar({ flipped, onGrade }) {
  return (
    <div class="mt-5 grid grid-cols-3 gap-2" aria-label="ارزیابی">
      {GRADES.map((g) => (
        <button
          key={g.k}
          type="button"
          disabled={!flipped}
          onClick={() => onGrade(g.k)}
          class={cx('flex h-16 flex-col items-center justify-center gap-0.5 text-body font-bold border rounded-lg disabled:opacity-40', g.cls, PRESS)}
        >
          <g.icon size={20} aria-hidden="true" />
          {g.label}
        </button>
      ))}
    </div>
  );
}
