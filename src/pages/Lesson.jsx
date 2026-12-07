import { useEffect, useMemo, useState } from 'preact/hooks';
import { ArrowLeft, ChevronDown, CircleCheckBig, Flag, MessagesSquare, ScrollText, FileText } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { LessonCompleteSheet, LessonTrack } from '../components/LessonComplete.jsx';
import { LockedState, StepGateState } from '../components/Locked.jsx';
import { SpeakButton } from '../components/SpeakButton.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { Badge, Button, CARD, cx } from '../components/ui.jsx';
import { WordPager } from '../components/WordPager.jsx';
import { canUse, stepOpen } from '../lib/access.js';
import { allLessons, lessonOf, loadLesson, meta, useAsync, useItems } from '../lib/data.js';
import { lessonItems, WORDS_PER_LESSON } from '../lib/exercises.js';
import { href, navigate } from '../lib/router.js';
import { finishLesson as finishOnAccount, openLesson, unfinishLesson } from '../lib/progress.js';
import { courseProgress, markStep, useStore } from '../lib/store.js';
import { faNum, LEVELS, SEC_KIND } from '../lib/text.js';

const SEC_ICON = { d: MessagesSquare, g: ScrollText, p: FileText };
const SEC_TONE = { d: 'secondary', g: 'accent', p: 'brand' };

/* ───────────── Section bodies ───────────── */

function Dialogue({ lines, showFa }) {
  return (
    <ol class="space-y-3">
      {lines.map((ln, i) => {
        const b = i % 2 === 1;
        return (
          <li key={i} class={cx('flex items-start gap-2', b && 'flex-row-reverse')}>
            <span aria-hidden="true" class={cx('mt-2 grid size-8 shrink-0 place-items-center text-caption font-black rounded-full', b ? 'bg-accent-soft text-accent' : 'bg-secondary-soft text-secondary')}>
              {b ? 'ب' : 'الف'}
            </span>
            <div class={cx('min-w-0 max-w-[85%] px-4 py-2.5 rounded-lg', b ? 'bg-accent-soft/60 rounded-se-sm' : 'bg-sunken rounded-ss-sm')}>
              <div class="flex items-start gap-2">
                <p lang="ar" class="flex-1 text-ar font-semibold">{ln.ar}</p>
                <SpeakButton text={ln.ar} size="sm" class="-me-1 mt-0.5" />
              </div>
              {showFa && <p class="text-body text-muted">{ln.fa}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Passage({ sec, showFa }) {
  return (
    <div>
      <div class="flex items-start gap-3">
        <p lang="ar" class="flex-1 whitespace-pre-line text-ar leading-[2.2]">{sec.ar}</p>
        <SpeakButton text={sec.ar} size="sm" />
      </div>
      {showFa && <p class="mt-4 whitespace-pre-line border-t border-line pt-4 text-body-lg text-muted">{sec.fa}</p>}
    </div>
  );
}

function Grammar({ html }) {
  // Trusted, bundled course content (from the legacy file) — not user input.
  return <div class="lesson-prose overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />;
}

function SectionItem({ sec, i, open, onToggle, showFa }) {
  const Icon = SEC_ICON[sec.k];
  return (
    <section id={`s${i}`} class={cx(CARD, 'scroll-mt-20 overflow-hidden')}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={`sb${i}`} onClick={onToggle} class="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-start hover:bg-sunken/60">
          <Badge tone={SEC_TONE[sec.k]}>
            <Icon size={14} aria-hidden="true" />
            {SEC_KIND[sec.k].label}
          </Badge>
          <span class="flex-1 font-bold leading-snug">{sec.t}</span>
          <ChevronDown size={20} class={cx('shrink-0 text-muted transition-transform duration-200', open && 'rotate-180')} aria-hidden="true" />
        </button>
      </h3>
      {open && (
        <div id={`sb${i}`} class="border-t border-line px-4 pt-4 pb-5 animate-fade-up">
          {sec.k === 'd' && <Dialogue lines={sec.lines} showFa={showFa} />}
          {sec.k === 'p' && <Passage sec={sec} showFa={showFa} />}
          {sec.k === 'g' && <Grammar html={sec.html} />}
        </div>
      )}
    </section>
  );
}

/* ───────────── Words tab ───────────── */

/** One word per screen (item 6). Reaching the last word counts as «واژگان» done. */
function LessonWords({ l, h }) {
  const { state, data, retry } = useItems();
  const list = useMemo(() => (data ? lessonItems(data, l, h) : []), [data, l, h]);
  if (state === 'error') return <ErrorState onRetry={retry} />;
  if (state !== 'ready') return <CardListSkeleton rows={1} />;
  if (!list.length) return <EmptyState title="این درس هنوز واژه‌ای ندارد." />;
  return (
    <WordPager
      key={`${l}-${h}`}
      items={list}
      onLast={() => markStep(l, h, 'words')}
      onDone={() => navigate(`/learn/${l}/${h}`, undefined, { replace: true })}
    />
  );
}

/* ───────────── Screen ───────────── */

export default function Lesson({ l, h, query }) {
  const lesson = lessonOf(l, h);
  const prefs = useStore('prefs');
  const progress = useStore('progress');
  const tab = query.tab === 'words' ? 'words' : 'lesson';
  // From lesson 2 on, the lesson notes need a subscription; the word list never does (D-24).
  const locked = !!lesson && !canUse(l, h, 'lesson');
  const startSec = query.s !== undefined ? +query.s : 0;
  const [open, setOpen] = useState(() => ({ [startSec]: true }));
  const [finish, setFinish] = useState(null); // { points, before, after } while the success sheet is open
  // Locked notes are never fetched (the API would answer 401/403 anyway).
  const { state, data, retry } = useAsync(() => (locked ? Promise.resolve(null) : loadLesson(l, h)), [l, h, locked]);
  // Only render notes that belong to this lesson (the previous lesson's stay in state for one render).
  const ready = state === 'ready' && data?.key === `${l}-${h}`;

  useEffect(() => {
    if (!lesson || locked) return;
    setOpen({ [startSec]: true });
    setFinish(null);
    openLesson(l, h, startSec);
  }, [l, h]);

  // A link from the Grammar / Reading pages (?s=) to a grammar note or passage shows just that section,
  // outside the step order, since the lesson itself now holds only dialogues.
  const refSec = query.s !== undefined ? lesson?.secs[+query.s] : null;
  const standalone = tab === 'lesson' && !!refSec && refSec.k !== 'd';
  // Opening the dialogue tab (when it is open to this learner) counts as «گفتگو» done.
  const gated = tab === 'lesson' && !!lesson && !locked && !standalone && !stepOpen(l, h, 'dialogue');
  useEffect(() => {
    if (tab === 'lesson' && lesson && !locked && !gated && !standalone) markStep(l, h, 'dialogue');
  }, [tab, l, h, locked, gated, standalone]);

  useEffect(() => {
    if (ready && query.s) setTimeout(() => document.getElementById(`s${query.s}`)?.scrollIntoView({ block: 'start' }), 50);
  }, [ready, l, h]);

  if (!lesson) return <EmptyState title="این درس پیدا نشد." action={<Button as="a" href="#/learn">بازگشت به درس‌ها</Button>} />;

  // Only dialogues live in the lesson now; grammar and passages have their own pages. `i` stays the index in the full list.
  const dialogues = ready ? data.secs.map((sec, i) => ({ sec, i })).filter(({ sec }) => sec.k === 'd') : [];
  const done = !!progress.done[`${l}-${h}`];
  const next = lessonOf(l, h + 1) ? [l, h + 1] : lessonOf(l + 1, 1) ? [l + 1, 1] : null;
  const showFa = prefs.showFa;
  const finishLesson = async () => {
    const before = courseProgress(allLessons.length);
    const points = await finishOnAccount(l, h);
    setFinish({ points, before, after: courseProgress(allLessons.length) });
  };
  const toggleSec = (i) => {
    setOpen((o) => ({ ...o, [i]: !o[i] }));
    if (!open[i]) openLesson(l, h, i);
  };

  return (
    <Page>
      <TopBar
        back={`/learn?l=${l}&open=${h}`}
        title={lesson.t}
        subtitle={`${LEVELS[l].short} · ${LEVELS[l].name} · درس ${faNum(h)} از ${faNum(meta.levels[l - 1].lessons.length)}`}
      />

      <LessonTrack l={l} h={h} done={progress.done} />

      <div role="tablist" aria-label="بخش‌های درس" class="mb-4 grid grid-cols-2 gap-1 p-1 bg-sunken rounded-lg">
        {[
          ['lesson', 'گفتگو'],
          ['words', `واژه‌ها · ${faNum(Math.min(WORDS_PER_LESSON, lesson.counts.word + lesson.counts.verb))}`],
        ].map(([k, t]) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            onClick={() => navigate(`/learn/${l}/${h}`, k === 'words' ? { tab: 'words' } : undefined, { replace: true })}
            class={cx('h-10 text-body font-bold rounded-md transition-colors duration-150', tab === k ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'words' ? (
        <LessonWords l={l} h={h} />
      ) : locked ? (
        <LockedState title="گفتگوی این درس با اشتراک باز می‌شود" back={`#/learn/${l}/${h}?tab=words`} backLabel="رفتن به واژگان" />
      ) : standalone ? (
        <>
          {state === 'error' && <ErrorState onRetry={retry} />}
          {state !== 'error' && !ready && <CardListSkeleton rows={1} />}
          {ready && <SectionItem sec={data.secs[+query.s]} i={+query.s} open onToggle={() => {}} showFa={showFa} />}
        </>
      ) : gated ? (
        <StepGateState back={`#/learn/${l}/${h}?tab=words`} backLabel="برو به «واژگان»" />
      ) : (
        <>
          {state === 'error' && <ErrorState onRetry={retry} />}
          {state !== 'error' && !ready && <CardListSkeleton rows={3} />}
          {ready && (dialogues.length ? (
            <div class="space-y-3">
              {dialogues.map(({ sec, i }) => (
                <SectionItem key={`${l}-${h}-${i}`} sec={sec} i={i} open={!!open[i]} onToggle={() => toggleSec(i)} showFa={showFa} />
              ))}
            </div>
          ) : (
            <EmptyState icon={MessagesSquare} title="گفتگوی این درس به‌زودی اضافه می‌شود." />
          ))}

          {/* End of lesson: one clear action, then the next step */}
          <section aria-labelledby="finish-h" class={cx(CARD, 'mt-6 p-5', done && 'border-secondary')}>
            {!done ? (
              <>
                <h2 id="finish-h" class="flex items-center gap-2 text-h3 font-black">
                  <Flag size={20} class="text-brand" aria-hidden="true" /> به آخر درس رسیدی؟
                </h2>
                <p class="mt-1 text-body text-muted">درس را تمام کن تا پیشرفتت ثبت شود و به درس بعدی بروی.</p>
                <Button size="lg" class="mt-4 w-full" onClick={finishLesson}>
                  <CircleCheckBig size={20} aria-hidden="true" /> پایان درس
                </Button>
              </>
            ) : (
              <>
                <h2 id="finish-h" class="flex items-center gap-2 text-h3 font-black text-secondary">
                  <CircleCheckBig size={22} aria-hidden="true" /> این درس را تمام کرده‌ای
                </h2>
                {next && (
                  <>
                    <p class="mt-1 text-body text-muted">بعدی: {lessonOf(next[0], next[1]).t}</p>
                    <Button as="a" href={href(`/learn/${next[0]}/${next[1]}`)} size="lg" class="mt-4 w-full">
                      درس بعدی
                      <ArrowLeft size={20} aria-hidden="true" />
                    </Button>
                  </>
                )}
              </>
            )}
            {done && (
              <button type="button" onClick={() => unfinishLesson(l, h)} class="mt-2 inline-flex h-9 w-full items-center justify-center text-caption font-semibold text-muted underline-offset-4 hover:text-ink hover:underline">
                برداشتن علامت «تمام‌شده»
              </button>
            )}
          </section>
        </>
      )}

      {finish && <LessonCompleteSheet l={l} h={h} {...finish} onClose={() => setFinish(null)} />}
    </Page>
  );
}
