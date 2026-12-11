import { useMemo, useState } from 'preact/hooks';
import { Button, CARD, cx, PRESS } from './ui.jsx';
import { faNum } from '../lib/text.js';

/** Arabic script without Persian-only letters: such options are set in the Arabic font. */
const isAr = (s) => /[يكة]/.test(s) && !/[یکپچژگ]/.test(s);

/**
 * A multiple-choice quiz, one question at a time.
 * - build(): the questions [{ q, ar?, o: [...], a, why? }]; called again on every restart.
 * - onFinish(score, total): once, after the last answer.
 * - end({ score, total, restart }): what to show when it is over.
 */
export function Quiz({ build, onFinish, end }) {
  const [round, setRound] = useState(0);
  const qs = useMemo(build, [round]);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);
  const [score, setScore] = useState(0);
  const restart = () => {
    setRound(round + 1);
    setI(0);
    setPick(null);
    setScore(0);
  };

  if (i >= qs.length) return end({ score, total: qs.length, restart });

  const q = qs[i];
  const answer = (k) => {
    if (pick !== null) return;
    setPick(k);
    const s = score + (k === q.a ? 1 : 0);
    setScore(s);
    if (i === qs.length - 1) onFinish?.(s, qs.length);
  };
  return (
    <div class={cx(CARD, 'p-5')}>
      <p class="text-caption text-muted">پرسش {faNum(i + 1)} از {faNum(qs.length)}</p>
      <p class="mt-2 text-body-lg font-bold">{q.q}</p>
      {q.ar && <p lang="ar" class="mt-2 text-h3 font-bold">{q.ar}</p>}
      <div class="mt-4 space-y-2">
        {q.o.map((o, k) => {
          const state = pick === null ? '' : k === q.a ? 'border-secondary bg-secondary-soft' : k === pick ? 'border-danger bg-danger/10' : 'opacity-60';
          return (
            <button
              key={k}
              type="button"
              onClick={() => answer(k)}
              lang={isAr(o) ? 'ar' : undefined}
              class={cx('flex min-h-12 w-full items-center rounded-lg border border-line bg-surface px-4 text-start', state, pick === null && 'hover:border-line-strong', PRESS)}
            >
              {o}
            </button>
          );
        })}
      </div>
      {pick !== null && q.why && <p class="mt-3 rounded-lg bg-sunken p-3 text-body leading-relaxed">{q.why}</p>}
      {pick !== null && (
        <Button class="mt-4 w-full" onClick={() => (setI(i + 1), setPick(null))}>
          {i === qs.length - 1 ? 'دیدن نتیجه' : 'بعدی'}
        </Button>
      )}
    </div>
  );
}

/** The usual result card: score, a short verdict and the given actions. */
export function QuizResult({ score, total, retryHint, children }) {
  return (
    <div class={cx(CARD, 'p-6 text-center')}>
      <p class="text-h3 font-black">{faNum(score)} از {faNum(total)}</p>
      <p class="mt-1 text-muted">{score === total ? 'عالی بود!' : score >= total * 0.7 ? 'خیلی خوب!' : retryHint}</p>
      <div class="mt-5 flex flex-wrap justify-center gap-2">{children}</div>
    </div>
  );
}
