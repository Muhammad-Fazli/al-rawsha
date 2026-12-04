import { useEffect, useRef, useState } from 'preact/hooks';
import { BookOpen, ChevronLeft, CircleCheckBig, ClipboardCheck, Ear, Languages, Layers, Lock, Repeat, Sparkles, X, Zap } from 'lucide-preact';
import { LockedState } from './Locked.jsx';
import { cx, IconButton, LevelBadge, PRESS } from './ui.jsx';
import { canUse, hasSubscription, isFreeStep, STEPS } from '../lib/access.js';
import { lessonOf, useItems } from '../lib/data.js';
import { QUIZ_PASS, useStore } from '../lib/store.js';
import { faNum } from '../lib/text.js';

// The lesson's path, step by step (D-25): words → lesson notes → flashcards → exercises → quiz.
// Opens as a bottom sheet on phones and a centred dialog on wider screens.

const ICONS = { words: Languages, lesson: BookOpen, flashcards: Layers, reverse: Repeat, verbs: Zap, dictation: Ear, quiz: ClipboardCheck };

/** The round marker on the path: step number, «رایگان», a lock, or a check when done. */
function Node({ state, n }) {
  const base = 'relative z-10 grid size-11 shrink-0 place-items-center text-caption font-black rounded-full';
  if (state === 'locked') return <span class={cx(base, 'bg-sunken text-muted')}><Lock size={18} aria-label="قفل" /></span>;
  if (state === 'done') return <span class={cx(base, 'bg-secondary text-canvas')}><CircleCheckBig size={20} aria-label="انجام‌شده" /></span>;
  if (state === 'free') return <span class={cx(base, 'bg-brand text-on-brand')}>رایگان</span>;
  return <span class={cx(base, 'bg-brand-soft text-brand')}>{faNum(n)}</span>;
}

function StepButton({ step, l, h, locked, onLocked, sub, compact }) {
  const Icon = ICONS[step.k];
  const cls = cx(
    'flex w-full items-center gap-3 border text-start rounded-xl',
    compact ? 'min-h-12 px-3' : 'min-h-14 px-4',
    locked ? 'border-line bg-sunken/60 text-muted' : 'border-line bg-surface hover:border-line-strong hover:shadow-xs',
    PRESS,
  );
  const body = (
    <>
      <Icon size={compact ? 18 : 20} class={cx('shrink-0', locked ? 'text-muted' : 'text-brand')} aria-hidden="true" />
      <span class="min-w-0 flex-1">
        <span class="block font-bold">{step.title}</span>
        {sub && <span class="block text-caption text-muted">{sub}</span>}
      </span>
      {locked ? <Lock size={16} class="shrink-0" aria-hidden="true" /> : <ChevronLeft size={18} class="shrink-0 text-muted" aria-hidden="true" />}
    </>
  );
  if (locked) {
    return (
      <button type="button" class={cls} onClick={onLocked} aria-label={`${step.title} — قفل، با اشتراک باز می‌شود`}>
        {body}
      </button>
    );
  }
  return <a href={step.href(l, h)} class={cls}>{body}</a>;
}

export function LessonSteps({ l, h, onClose }) {
  const lesson = lessonOf(l, h);
  const progress = useStore('progress');
  const quiz = useStore('quiz');
  const cards = useStore('srs').cards;
  const { data } = useItems();
  const [lockedView, setLockedView] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    box.current?.querySelector('a,button:not([disabled])')?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, []);

  const key = `${l}-${h}`;
  const ids = data ? data.filter((d) => d.l === l && d.h === h).map((d) => d.id) : [];
  const inLeitner = ids.filter((id) => cards[id]).length;
  const best = quiz.best[key];
  const subbed = hasSubscription();
  const hasVerbs = lesson.counts.verb > 0;

  const stateOf = (k, n) => {
    if (!canUse(l, h, k)) return 'locked';
    if ((k === 'lesson' && progress.done[key]) || (k === 'quiz' && best >= QUIZ_PASS)) return 'done';
    return !subbed && h > 1 && isFreeStep(l, h, k) ? 'free' : 'num';
  };
  const showLocked = () => setLockedView(true);
  const main = STEPS.filter((s) => !s.group);
  const exercises = STEPS.filter((s) => s.group && (s.k !== 'verbs' || hasVerbs));
  const exLocked = !canUse(l, h, 'reverse');

  const row = (step) => {
    const st = stateOf(step.k, step.n);
    return (
      <li key={step.k} class="relative flex items-center gap-3">
        <Node state={st} n={step.n} />
        <div class="min-w-0 flex-1">
          <StepButton step={step} l={l} h={h} locked={st === 'locked'} onLocked={showLocked} sub={step.k === 'words' ? `${faNum(lesson.count)} مورد` : step.sub} />
        </div>
      </li>
    );
  };

  return (
    <div class="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="steps-title">
      <div class="absolute inset-0 bg-ink/40 animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div ref={box} class="pb-safe relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden bg-canvas rounded-t-2xl shadow-md animate-sheet-up sm:rounded-2xl">
        <header class="shrink-0 border-b border-line bg-surface px-5 pt-5 pb-4">
          <div class="flex items-start gap-3">
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2 text-caption font-semibold text-muted">
                <LevelBadge l={l} /> درس {faNum(h)}
              </div>
              <h2 id="steps-title" class="mt-1 text-h3 font-black">{lesson.t}</h2>
            </div>
            <IconButton label="بستن" onClick={onClose} class="-me-2 -mt-1">
              <X size={22} />
            </IconButton>
          </div>
          <div class="mt-3 grid grid-cols-2 gap-2">
            <div class="flex items-center gap-2 bg-sunken px-3 py-2 rounded-lg">
              <Layers size={18} class="shrink-0 text-accent" aria-hidden="true" />
              <span class="min-w-0">
                <span class="block text-label text-muted">در لایتنر</span>
                <span class="block font-black">{data ? `${faNum(inLeitner)} از ${faNum(ids.length)}` : '…'}</span>
              </span>
            </div>
            <div class="flex items-center gap-2 bg-sunken px-3 py-2 rounded-lg">
              <Sparkles size={18} class={cx('shrink-0', best >= QUIZ_PASS ? 'text-secondary' : 'text-muted')} aria-hidden="true" />
              <span class="min-w-0">
                <span class="block text-label text-muted">بهترین نمره‌ی آزمون</span>
                <span class={cx('block font-black', best >= QUIZ_PASS && 'text-secondary')}>{best === undefined ? '—' : `${faNum(best)} از ۱۰۰`}</span>
              </span>
            </div>
          </div>
        </header>

        <div class="overflow-y-auto px-5 py-5">
          {lockedView ? (
            <LockedState title="این گام با اشتراک باز می‌شود" back={() => setLockedView(false)} backLabel="بازگشت به گام‌ها" class="py-4" />
          ) : (
            <ol class="relative space-y-3" aria-label="گام‌های درس">
              <span aria-hidden="true" class="absolute inset-y-6 start-5.5 w-px bg-line-strong" />
              {row(main[0])}
              {row(main[1])}
              {row(main[2])}
              <li class="relative flex items-start gap-3">
                <Node state={exLocked ? 'locked' : 'num'} n={4} />
                <div class="min-w-0 flex-1 border border-dashed border-line-strong p-3 rounded-xl">
                  <p class="mb-2 text-caption font-bold text-muted">تمرین‌ها</p>
                  <div class="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
                    {exercises.map((s) => (
                      <StepButton key={s.k} compact step={s} l={l} h={h} locked={!canUse(l, h, s.k)} onLocked={showLocked} />
                    ))}
                  </div>
                </div>
              </li>
              {row(main[3])}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
