import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ArrowLeft, Check, Ear, Play, RotateCcw, Sparkles, X } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { LockedState, StepGateState } from '../components/Locked.jsx';
import { SpeakButton } from '../components/SpeakButton.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { Button, CARD, cx, PRESS, ProgressBar } from '../components/ui.jsx';
import { canUse, prevStep, stepOpen } from '../lib/access.js';
import { lessonOf, useItems } from '../lib/data.js';
import { dictationItems, quizQuestions, reverseQuestions, sameText, verbQuestions } from '../lib/exercises.js';
import { submitQuiz } from '../lib/progress.js';
import { markActive, markStep, QUIZ_PASS, useStore } from '../lib/store.js';
import { useSpeech } from '../lib/speech.js';
import { faNum } from '../lib/text.js';

// One page for the four lesson exercises (D-28 … D-31): reverse translation, verbs, dictation, quiz.

const TITLES = { reverse: 'ترجمه‌ی معکوس', verbs: 'افعال', dictation: 'املا', quiz: 'آزمون درس' };
const BUILD = { reverse: reverseQuestions, verbs: verbQuestions, quiz: quizQuestions };

/* ───────────── Multiple choice ───────────── */

function ChoiceQuestion({ q, onDone }) {
  const [pick, setPick] = useState(null);
  const answered = pick !== null;
  const choose = (o) => !answered && setPick(o);

  useEffect(() => {
    const on = (e) => {
      if (!answered && /^[1-4]$/.test(e.key) && q.options[+e.key - 1]) choose(q.options[+e.key - 1]);
      else if (answered && e.key === 'Enter') onDone(pick === q.answer, pick);
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  });

  return (
    <>
      <section class={cx(CARD, 'p-5 text-center')} aria-live="polite">
        <p class="text-caption font-bold text-muted">{q.ask}</p>
        <div class="mt-3 flex items-center justify-center gap-2">
          <p lang={q.pLang === 'ar' ? 'ar' : undefined} class={q.pLang === 'ar' ? 'text-ar-lg font-bold' : 'text-h2 font-black'}>
            {q.prompt}
          </p>
          {q.pLang === 'ar' && <SpeakButton text={q.prompt} size="sm" />}
        </div>
      </section>

      <ul class="mt-4 space-y-2" aria-label="گزینه‌ها">
        {q.options.map((o) => {
          const right = answered && o === q.answer;
          const wrong = answered && o === pick && o !== q.answer;
          return (
            <li key={o}>
              <button
                type="button"
                onClick={() => choose(o)}
                aria-disabled={answered}
                class={cx(
                  'flex min-h-14 w-full items-center gap-3 border px-4 py-2 text-start rounded-xl',
                  right ? 'border-secondary bg-secondary-soft' : wrong ? 'border-danger bg-accent-soft' : 'border-line bg-surface',
                  !answered && 'hover:border-line-strong',
                  PRESS,
                )}
              >
                <span lang={q.oLang === 'ar' ? 'ar' : undefined} class={cx('flex-1', q.oLang === 'ar' ? 'text-ar' : 'text-body-lg font-semibold')}>
                  {o}
                </span>
                {right && <Check size={20} class="shrink-0 text-secondary" aria-label="درست" />}
                {wrong && <X size={20} class="shrink-0 text-danger" aria-label="نادرست" />}
              </button>
            </li>
          );
        })}
      </ul>

      {answered && (
        <Button size="lg" class="mt-5 w-full animate-fade-up" onClick={() => onDone(pick === q.answer, pick)} autoFocus>
          ادامه <ArrowLeft size={20} aria-hidden="true" />
        </Button>
      )}
    </>
  );
}

/* ───────────── Dictation ───────────── */

function DictationQuestion({ item, onDone }) {
  const { speak, speaking } = useSpeech();
  const [value, setValue] = useState('');
  const [result, setResult] = useState(null); // null | true | false
  const input = useRef(null);

  useEffect(() => {
    speak(item.a, 'dict');
    input.current?.focus();
  }, [item.id]);

  const check = (e) => {
    e.preventDefault();
    if (result !== null) return onDone(result);
    if (value.trim()) setResult(sameText(value, item.a));
  };

  return (
    <form onSubmit={check}>
      <section class={cx(CARD, 'flex flex-col items-center p-6 text-center')}>
        <p class="text-caption font-bold text-muted">بشنو و به عربی بنویس</p>
        <button
          type="button"
          onClick={() => speak(item.a, 'dict')}
          aria-label="پخش دوباره"
          class={cx('mt-4 grid size-20 place-items-center rounded-full', speaking === 'dict' ? 'bg-brand text-on-brand ring-4 ring-brand-soft' : 'bg-brand-soft text-brand', PRESS)}
        >
          <Play size={32} aria-hidden="true" />
        </button>
      </section>

      <label for="dict" class="mt-5 mb-2 block font-semibold">نوشتن</label>
      <input
        id="dict"
        ref={input}
        lang="ar"
        dir="rtl"
        autocomplete="off"
        autocapitalize="off"
        spellcheck={false}
        value={value}
        readOnly={result !== null}
        onInput={(e) => setValue(e.currentTarget.value)}
        class={cx(
          'h-14 w-full border bg-surface px-4 text-ar rounded-xl outline-none focus:shadow-focus',
          result === true ? 'border-secondary' : result === false ? 'border-danger' : 'border-line focus:border-brand',
        )}
      />

      {result !== null && (
        <div class={cx('mt-3 p-4 rounded-xl animate-fade-up', result ? 'bg-secondary-soft' : 'bg-accent-soft')} role="status">
          <p class={cx('font-bold', result ? 'text-secondary' : 'text-danger')}>{result ? 'درست نوشتی!' : 'درستش این است:'}</p>
          <p lang="ar" class="mt-1 text-ar-lg font-bold">{item.a}</p>
          <p class="text-muted">{item.m}</p>
        </div>
      )}

      <Button type="submit" size="lg" class="mt-5 w-full" disabled={result === null && !value.trim()}>
        {result === null ? 'بررسی' : <>ادامه <ArrowLeft size={20} aria-hidden="true" /></>}
      </Button>
    </form>
  );
}

/* ───────────── Round summary ───────────── */

function Summary({ kind, l, h, correct, total, points, onAgain }) {
  const best = useStore('quiz').best[`${l}-${h}`];
  const pct = Math.round((correct / total) * 100);
  const passed = pct >= QUIZ_PASS;
  return (
    <section class={cx(CARD, 'p-6 text-center animate-fade-up')} aria-labelledby="sum-title">
      <h2 id="sum-title" class="text-h2 font-black">
        {kind === 'quiz' ? (passed ? 'قبول شدی 🎉' : 'این بار قبول نشدی') : 'این دور تمام شد'}
      </h2>
      {kind === 'quiz' ? (
        <>
          <p class={cx('mt-3 text-display font-black', passed ? 'text-secondary' : 'text-accent')}>{faNum(pct)}</p>
          <p class="text-muted">از ۱۰۰ · قبولی از {faNum(QUIZ_PASS)} · بهترین نمره: {faNum(best ?? pct)}</p>
        </>
      ) : (
        <p class="mt-3 text-body-lg">
          <span class="font-black">{faNum(correct)}</span> از {faNum(total)} درست
        </p>
      )}
      {points > 0 && (
        <p class="mt-4 inline-flex h-9 items-center gap-1.5 bg-accent-soft px-4 font-black text-accent rounded-full animate-pop">
          <Sparkles size={16} aria-hidden="true" /> +{faNum(points)} امتیاز
        </p>
      )}
      <div class="mt-6 flex flex-col gap-2">
        <Button size="lg" onClick={onAgain}>
          <RotateCcw size={18} aria-hidden="true" /> {kind === 'quiz' ? 'آزمون دوباره' : 'یک دور دیگر'}
        </Button>
        <Button as="a" href={`#/learn?l=${l}&open=${h}`} variant="ghost" size="lg">
          بازگشت به گام‌های درس
        </Button>
      </div>
    </section>
  );
}

/* ───────────── Screen ───────────── */

// Keyed by lesson + exercise so moving between exercises always starts a fresh round.
export default function Exercise(props) {
  return <ExerciseScreen key={`${props.l}-${props.h}-${props.kind}`} {...props} />;
}

function ExerciseScreen({ l, h, kind }) {
  const lesson = lessonOf(l, h);
  const { state, data, retry } = useItems();
  const { ready, available, has } = useSpeech();
  const [round, setRound] = useState(0);
  const [i, setI] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [points, setPoints] = useState(0);
  const [answers, setAnswers] = useState([]); // quiz: what was picked, for the server to grade
  const [waited, setWaited] = useState(false);
  const back = `/learn?l=${l}&open=${h}`;

  // Dictation needs to know which clips exist; don't wait forever on devices without a speech engine.
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), 1500);
    return () => clearTimeout(t);
  }, []);
  const audioKnown = kind !== 'dictation' || ready || waited;

  const questions = useMemo(() => {
    if (!data || !lesson || !audioKnown) return null;
    if (kind === 'dictation') return dictationItems(data, l, h, (t) => has(t) || available);
    return BUILD[kind](data, l, h);
  }, [data, round, audioKnown]);

  if (!lesson) return <EmptyState title="این درس پیدا نشد." action={<Button as="a" href="#/learn">بازگشت به درس‌ها</Button>} />;

  const top = <TopBar back={back} title={TITLES[kind]} subtitle={lesson.t} />;
  if (!canUse(l, h, kind)) return <Page>{top}<LockedState back={`#${back}`} backLabel="بازگشت به گام‌های درس" /></Page>;
  if (!stepOpen(l, h, kind)) {
    const prev = prevStep(kind);
    return <Page>{top}<StepGateState back={prev.href(l, h)} backLabel={`برو به «${prev.title}»`} /></Page>;
  }
  if (state === 'error') return <Page>{top}<ErrorState onRetry={retry} /></Page>;
  if (!questions) return <Page>{top}<CardListSkeleton rows={2} /></Page>;
  if (!questions.length) {
    const text = kind === 'dictation' ? 'برای واژه‌های این درس صدایی روی این دستگاه پیدا نشد.' : kind === 'verbs' ? 'این درس فعلی ندارد.' : 'این درس موردی برای تمرین ندارد.';
    return <Page>{top}<EmptyState icon={Ear} title={text} action={<Button as="a" href={`#${back}`} variant="secondary">بازگشت به گام‌های درس</Button>} /></Page>;
  }

  const total = questions.length;
  const finished = i >= total;
  const next = (ok, pick) => {
    const c = correct + (ok ? 1 : 0);
    const q = questions[i];
    const picked = kind === 'quiz' ? [...answers, { item: q.item.id, dir: q.oLang === 'fa' ? 'ar_fa' : 'fa_ar', choice: pick }] : answers;
    setCorrect(c);
    setAnswers(picked);
    setI(i + 1);
    if (i + 1 >= total) {
      if (kind === 'quiz') submitQuiz(l, h, picked, Math.round((c / total) * 100)).then((r) => setPoints(r.points));
      else {
        markActive();
        if (kind === 'dictation') markStep(l, h, 'dictation');
      }
    }
  };
  const again = () => {
    setRound(round + 1);
    setI(0);
    setCorrect(0);
    setPoints(0);
    setAnswers([]);
  };

  return (
    <Page>
      {top}
      {finished ? (
        <Summary kind={kind} l={l} h={h} correct={correct} total={total} points={points} onAgain={again} />
      ) : (
        <>
          <div class="mb-4 flex items-center gap-3">
            <ProgressBar value={i} max={total} label="پیشرفت این دور" />
            <span class="shrink-0 text-caption font-semibold text-muted">
              {faNum(i + 1)} / {faNum(total)}
            </span>
          </div>
          {kind === 'dictation' ? (
            <DictationQuestion key={`${round}-${i}`} item={questions[i]} onDone={next} />
          ) : (
            <ChoiceQuestion key={`${round}-${i}`} q={questions[i]} onDone={next} />
          )}
        </>
      )}
    </Page>
  );
}
