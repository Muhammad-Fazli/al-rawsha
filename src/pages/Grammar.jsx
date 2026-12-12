import { useEffect, useState } from 'preact/hooks';
import { ChevronLeft, Lightbulb, ListChecks, RotateCcw, Target } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { ChapterPath, CourseSummary, lessonStates } from '../components/GrammarPath.jsx';
import { Quiz, QuizResult } from '../components/Quiz.jsx';
import { SpeakButton } from '../components/SpeakButton.jsx';
import { CardListSkeleton, EmptyState } from '../components/States.jsx';
import { Button, CARD, cx, TONE_SOFT, toneAt } from '../components/ui.jsx';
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
  const { state, next } = lessonStates(LESSONS, done);
  return (
    <Page>
      <TopBar back="/learn" title="گرامر" subtitle="دوره‌ی قدم‌به‌قدم" />
      <CourseSummary finished={finished} total={LESSONS.length} next={next} />
      <div class="mt-8 space-y-8">
        {CHAPTERS.map((c, i) => (
          <ChapterPath key={c.n} chapter={c} tone={toneAt(i)} state={state} done={done} />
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
          {body.goal && <Goal text={body.goal} />}
          <div class="lesson-prose mt-2">{body.blocks.map((b, i) => <Block key={i} b={b} />)}</div>
          {body.quiz?.length > 0 && (
            <section class="mt-10 border-t border-line pt-6" aria-labelledby="g-quiz">
              <h2 id="g-quiz" class="mb-3 flex items-center gap-2 text-h3 font-extrabold">
                <span class={cx('grid size-9 place-items-center rounded-xl', TONE_SOFT.secondary)}>
                  <ListChecks size={20} aria-hidden="true" />
                </span>
                خودت را بسنج
              </h2>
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

/** «هدف این درس»: what the learner will be able to do, on a soft card at the top of the lesson. */
function Goal({ text }) {
  return (
    <section aria-label="هدف این درس" class="mt-3 flex gap-3 rounded-2xl bg-brand-soft p-4">
      <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-surface text-brand shadow-xs">
        <Target size={20} aria-hidden="true" />
      </span>
      <div class="min-w-0">
        <p class="text-caption font-bold text-brand">هدف این درس</p>
        <p class="font-semibold leading-relaxed text-ink">{text}</p>
      </div>
    </section>
  );
}

/** A side note («نکته»): a lightbulb on the warm accent tone. */
function Tip({ text }) {
  return (
    <aside class="my-4 flex gap-3 rounded-2xl bg-accent-soft p-4 text-body">
      <Lightbulb size={20} class="mt-1 shrink-0 text-accent" aria-hidden="true" />
      <p class="!my-0">{text}</p>
    </aside>
  );
}

/** An example: the Arabic line large, its pronunciation and meaning below, with a play button. */
function Example({ b }) {
  return (
    <div class={cx(CARD, 'my-2.5 flex items-start gap-3 rounded-2xl border-s-4 border-s-brand/50 p-4')}>
      <div class="min-w-0 flex-1">
        <p lang="ar" class="!my-0 text-ar-lg font-bold">{b.ar}</p>
        <p class="!my-0 text-caption text-muted">{b.pr}</p>
        <p class="!mb-0 !mt-1 text-body font-semibold">{b.fa}</p>
        {b.note && <p class="!mb-0 !mt-2 border-t border-line pt-2 text-caption text-muted">{b.note}</p>}
      </div>
      <SpeakButton text={b.ar} />
    </div>
  );
}

function Block({ b }) {
  switch (b.type) {
    case 'h':
      return (
        <h3 class="mt-8 flex items-center gap-2 text-h3 font-extrabold">
          <span aria-hidden="true" class="h-5 w-1 shrink-0 rounded-full bg-brand" />
          {b.fa}
        </h3>
      );
    case 'p':
      return <p>{b.fa}</p>;
    case 'tip':
      return <Tip text={b.fa} />;
    case 'vs':
      return <p class="rounded-2xl bg-sunken p-4 text-body">{b.fa}</p>;
    case 'ex':
      return <Example b={b} />;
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
