import { useEffect, useState } from 'preact/hooks';
import { Check, ChevronLeft, RotateCcw } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { Quiz, QuizResult } from '../components/Quiz.jsx';
import { SpeakButton } from '../components/SpeakButton.jsx';
import { CardListSkeleton, EmptyState } from '../components/States.jsx';
import { Button, CARD, cx, PRESS } from '../components/ui.jsx';
import { CHAPTERS, grammarLesson, grammarProgress, hasGrammarLesson, LESSONS, loadGrammarLesson, saveGrammarScore } from '../lib/grammar.js';
import { href } from '../lib/router.js';
import { faNum } from '../lib/text.js';

/** Grammar: the course outline, or one lesson (/grammar/N). */
export default function Grammar({ n }) {
  return n ? <Lesson n={n} /> : <Outline />;
}

function Outline() {
  const done = grammarProgress();
  const finished = LESSONS.filter((ls) => done[ls.n]).length;
  return (
    <Page>
      <TopBar back="/learn" title="گرامر" subtitle={`دوره‌ی قدم‌به‌قدم · ${faNum(finished)} از ${faNum(LESSONS.length)} درس`} />
      <div class="mt-3 space-y-6">
        {CHAPTERS.map((c) => (
          <section key={c.n} aria-labelledby={`gch-${c.n}`}>
            <h2 id={`gch-${c.n}`} class="mb-2 text-h3 font-extrabold">
              <span class="text-muted">فصل {faNum(c.n)} · </span>
              {c.t}
            </h2>
            <ol class="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
              {c.lessons.map((ls) => {
                const ready = hasGrammarLesson(ls.n);
                const row = (
                  <>
                    <span class={cx('grid size-8 shrink-0 place-items-center rounded-full text-caption font-bold', done[ls.n] ? 'bg-secondary text-canvas' : 'bg-sunken text-muted')}>
                      {done[ls.n] ? <Check size={16} aria-label="خوانده شده" /> : faNum(ls.n)}
                    </span>
                    <span class="min-w-0 flex-1">
                      <span class="block font-bold leading-snug">{ls.t}</span>
                      {!ready && <span class="block text-caption text-muted">به‌زودی</span>}
                    </span>
                    {ready && <ChevronLeft size={20} class="shrink-0 text-muted" aria-hidden="true" />}
                  </>
                );
                return (
                  <li key={ls.n}>
                    {ready ? (
                      <a href={href(`/grammar/${ls.n}`)} class={cx('flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-sunken/60', PRESS)}>{row}</a>
                    ) : (
                      <div class="flex min-h-16 items-center gap-3 px-4 py-3 opacity-70">{row}</div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </Page>
  );
}

function Lesson({ n }) {
  const info = grammarLesson(n);
  const [body, setBody] = useState(undefined);
  useEffect(() => {
    setBody(undefined);
    loadGrammarLesson(n).then(setBody);
  }, [n]);

  if (!info) return <Page><TopBar back="/grammar" title="گرامر" /><EmptyState title="این درس پیدا نشد." /></Page>;
  return (
    <Page>
      <TopBar back="/grammar" title={info.t} subtitle={`درس ${faNum(n)} از ${faNum(LESSONS.length)} · فصل ${faNum(info.ch)}`} />
      {body === undefined ? (
        <CardListSkeleton rows={3} />
      ) : !body ? (
        <EmptyState title="این درس هنوز آماده نیست." />
      ) : (
        <>
          {body.goal && <p class="mt-3 rounded-lg bg-brand-soft p-4 font-semibold text-brand">{body.goal}</p>}
          <div class="lesson-prose mt-2">{body.blocks.map((b, i) => <Block key={i} b={b} />)}</div>
          {body.quiz?.length > 0 && (
            <section class="mt-8" aria-labelledby="g-quiz">
              <h2 id="g-quiz" class="mb-3 text-h3 font-extrabold">خودت را بسنج</h2>
              <Quiz
                key={n}
                build={() => body.quiz}
                onFinish={(score, total) => saveGrammarScore(n, score, total)}
                end={({ score, total, restart }) => (
                  <QuizResult score={score} total={total} retryHint="یک بار دیگر درس را مرور کن و دوباره امتحان کن.">
                    <Button variant="secondary" onClick={restart}>
                      <RotateCcw size={18} /> دوباره
                    </Button>
                    {hasGrammarLesson(n + 1) && (
                      <Button as="a" href={href(`/grammar/${n + 1}`)}>
                        درس بعد <ChevronLeft size={18} />
                      </Button>
                    )}
                  </QuizResult>
                )}
              />
            </section>
          )}
        </>
      )}
    </Page>
  );
}

/** A table cell: Persian text, or Arabic with its pronunciation ({ ar, pr }). */
function Cell({ c }) {
  if (typeof c === 'string') return c;
  return (
    <>
      <span lang="ar" class="a">{c.ar}</span>
      {c.pr && <span class="block text-caption text-muted">{c.pr}</span>}
    </>
  );
}

function Block({ b }) {
  switch (b.type) {
    case 'h':
      return <h3 class="mt-6 text-h3 font-extrabold">{b.fa}</h3>;
    case 'p':
      return <p>{b.fa}</p>;
    case 'tip':
      return <p class="nt">{b.fa}</p>;
    case 'vs':
      return <p class="rounded-lg bg-sunken p-3 text-body">{b.fa}</p>;
    case 'ex':
      return (
        <div class={cx(CARD, 'my-2 flex items-start gap-3 p-3')}>
          <div class="min-w-0 flex-1">
            <p lang="ar" class="a !my-0">{b.ar}</p>
            <p class="!my-0 text-caption text-muted">{b.pr}</p>
            <p class="!my-0 text-body">{b.fa}</p>
            {b.note && <p class="!mb-0 !mt-1 text-caption text-muted">{b.note}</p>}
          </div>
          <SpeakButton text={b.ar} size="sm" />
        </div>
      );
    case 'table':
      return (
        <div class="overflow-x-auto">
          <table>
            <thead>
              <tr>{b.head.map((h, i) => <th key={i}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>{r.map((c, j) => <td key={j}><Cell c={c} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    default:
      return null;
  }
}
