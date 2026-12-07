import { useEffect, useRef, useState } from 'preact/hooks';
import { ChevronLeft, CircleCheckBig, ClipboardCheck, Ear, Languages, Layers, Lock, MessagesSquare, Sparkles, X } from 'lucide-preact';
import { LockedState, StepGateState } from './Locked.jsx';
import { cx, IconButton, LevelBadge, PRESS } from './ui.jsx';
import { canUse, hasSubscription, isFreeStep, PAYWALL_ENABLED, STEPS, stepDone, stepOpen } from '../lib/access.js';
import { lessonOf, useItems } from '../lib/data.js';
import { lessonItems, lessonWordCount } from '../lib/exercises.js';
import { QUIZ_PASS, useCards, useStore } from '../lib/store.js';
import { faNum, titleLang } from '../lib/text.js';

// The lesson's path, step by step (D-25): words → dialogue → quiz → dictation.
// Steps are sequential: a step opens when the previous one is done.
// Opens as a bottom sheet on phones and a centred dialog on wider screens.

const ICONS = { words: Languages, dialogue: MessagesSquare, quiz: ClipboardCheck, dictation: Ear };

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
      <button type="button" class={cls} onClick={onLocked} aria-label={`${step.title} — قفل`}>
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
  const cards = useCards();
  const { data } = useItems();
  const [lockedView, setLockedView] = useState(false); // false | 'seq' | 'sub'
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
  const ids = data ? lessonItems(data, l, h).map((d) => d.id) : [];
  const inLeitner = ids.filter((id) => cards[id]).length;
  const best = quiz.best[key];
  const subbed = hasSubscription();

  // 'sub' = needs a subscription (only while PAYWALL_ENABLED), 'seq' = previous step not done yet.
  const lockOf = (k) => (!canUse(l, h, k) ? 'sub' : !stepOpen(l, h, k) ? 'seq' : null);
  const stateOf = (k, n) => {
    if (lockOf(k)) return 'locked';
    if (stepDone(l, h, k)) return 'done';
    return PAYWALL_ENABLED && !subbed && h > 1 && isFreeStep(l, h, k) ? 'free' : 'num';
  };

  const row = (step) => {
    const st = stateOf(step.k, step.n);
    const why = lockOf(step.k);
    return (
      <li key={step.k} class="relative flex items-center gap-3">
        <Node state={st} n={step.n} />
        <div class="min-w-0 flex-1">
          <StepButton step={step} l={l} h={h} locked={st === 'locked'} onLocked={() => setLockedView(why)} sub={step.k === 'words' ? `${faNum(lessonWordCount(lesson))} واژه` : undefined} />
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
              <h2 id="steps-title" lang={titleLang(lesson.t)} class="mt-1 text-h3 font-black">{lesson.t}</h2>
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
          {lockedView === 'seq' ? (
            <StepGateState back={() => setLockedView(false)} backLabel="بازگشت به گام‌ها" class="py-4" />
          ) : lockedView ? (
            <LockedState title="این گام با اشتراک باز می‌شود" back={() => setLockedView(false)} backLabel="بازگشت به گام‌ها" class="py-4" />
          ) : (
            <ol class="relative space-y-3" aria-label="گام‌های درس">
              <span aria-hidden="true" class="absolute inset-y-6 start-5.5 w-px bg-line-strong" />
              {STEPS.map(row)}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
