import { useEffect, useState } from 'preact/hooks';
import { MessagesSquare } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { ChatRow } from '../components/lesson/ChatRow.jsx';
import { FinishCard } from '../components/lesson/FinishCard.jsx';
import { LessonWords } from '../components/lesson/LessonWords.jsx';
import { SectionItem } from '../components/lesson/SectionItem.jsx';
import { LessonCompleteSheet, LessonTrack } from '../components/LessonComplete.jsx';
import { CardListSkeleton, EmptyState, ErrorState, LessonGuard, LessonNotFound } from '../components/States.jsx';
import { CARD, cx } from '../components/ui.jsx';
import { canUse, stepOpen } from '../lib/access.js';
import { allLessons, lessonOf, loadLesson, meta, useAsync } from '../lib/data.js';
import { lessonWordCount } from '../lib/exercises.js';
import { navigate } from '../lib/router.js';
import { finishLesson as finishOnAccount, openLesson } from '../lib/progress.js';
import { courseProgress, markStep, useStore } from '../lib/store.js';
import { STR } from '../lib/strings.js';
import { faNum, LEVELS } from '../lib/text.js';

/* ───────────── Screen ───────────── */

export default function Lesson({ l, h, query }) {
  const lesson = lessonOf(l, h);
  const prefs = useStore('prefs');
  const progress = useStore('progress');
  const tab = query.tab === 'words' ? 'words' : 'lesson';
  // From lesson 2 on, the lesson notes need a subscription; the word list never does (D-24).
  const locked = !!lesson && !canUse(l, h, 'lesson');
  const startSec = query.s !== undefined ? +query.s : 0;
  const [finish, setFinish] = useState(null); // { points, before, after } while the success sheet is open
  // Locked notes are never fetched (the API would answer 401/403 anyway).
  const { state, data, retry } = useAsync(() => (locked ? Promise.resolve(null) : loadLesson(l, h)), [l, h, locked]);
  // Only render notes that belong to this lesson (the previous lesson's stay in state for one render).
  const ready = state === 'ready' && data?.key === `${l}-${h}`;

  useEffect(() => {
    if (!lesson || locked) return;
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

  if (!lesson) return <LessonNotFound />;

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

  return (
    <Page>
      <TopBar
        back={`/learn?l=${l}&open=${h}`}
        title={lesson.t}
        subtitle={`${LEVELS[l].short} · ${LEVELS[l].name} · درس ${faNum(h)} از ${faNum(meta.levels[l - 1].lessons.length)}`}
      />

      <LessonTrack l={l} h={h} done={progress.done} />

      {tab !== 'words' && (
      <div role="tablist" aria-label="بخش‌های درس" class="mb-4 grid grid-cols-2 gap-1 p-1 bg-sunken rounded-lg">
        {[
          ['lesson', 'گفتگو'],
          ['words', `واژه‌ها · ${faNum(lessonWordCount(lesson))}`],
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
      )}

      {tab === 'words' ? (
        <LessonWords l={l} h={h} />
      ) : (
        <LessonGuard
          locked={locked && { title: STR.lockedChat, back: `#/learn/${l}/${h}?tab=words`, label: STR.goToWords }}
          gated={gated && { back: `#/learn/${l}/${h}?tab=words`, label: STR.gotoWordsStep }}
        >
        {standalone ? (
          <>
            {state === 'error' && <ErrorState onRetry={retry} />}
            {state !== 'error' && !ready && <CardListSkeleton rows={1} />}
            {ready && <SectionItem sec={data.secs[+query.s]} i={+query.s} open onToggle={() => {}} showFa={showFa} />}
          </>
        ) : (
          <>
            {state === 'error' && <ErrorState onRetry={retry} />}
            {state !== 'error' && !ready && <CardListSkeleton rows={3} />}
            {ready && (dialogues.length ? (
              <ul class={cx(CARD, 'divide-y divide-line overflow-hidden')} aria-label="گفتگوهای این درس">
                {dialogues.map(({ sec, i }) => (
                  <ChatRow key={`${l}-${h}-${i}`} l={l} h={h} sec={sec} i={i} />
                ))}
              </ul>
            ) : (
              <EmptyState icon={MessagesSquare} title="گفتگوی این درس به‌زودی اضافه می‌شود." />
            ))}

            <FinishCard l={l} h={h} done={done} next={next} onFinish={finishLesson} />
          </>
        )}
        </LessonGuard>
      )}

      {finish && <LessonCompleteSheet l={l} h={h} {...finish} onClose={() => setFinish(null)} />}
    </Page>
  );
}
