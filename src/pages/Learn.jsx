import { Page, TopBar } from '../components/AppShell.jsx';
import { LessonCard } from '../components/LessonCard.jsx';
import { LessonsSummary, LevelHeader, LevelPathCard, nextLesson } from '../components/LessonPath.jsx';
import { LessonSteps } from '../components/LessonSteps.jsx';
import { meta } from '../lib/data.js';
import { navigate } from '../lib/router.js';
import { useStore } from '../lib/store.js';
import { LEVELS } from '../lib/text.js';

/** «درسنامه»: a summary with one «ادامه», then the three levels; a level opens its lessons as a path. */
export default function Learn({ query }) {
  const progress = useStore('progress');
  const next = nextLesson(meta.levels, progress);

  // ?l=n opens a level; ?open=h re-opens a lesson's steps (used when coming back from an exercise).
  const l = [1, 2, 3].includes(+query.l) ? +query.l : 0;
  if (!l) {
    const total = meta.levels.reduce((n, lv) => n + lv.lessons.length, 0);
    const finished = meta.levels.reduce((n, lv) => n + lv.lessons.filter((ls) => progress.done[`${lv.l}-${ls.h}`]).length, 0);
    return (
      <Page>
        <TopBar title="درسنامه" />
        <LessonsSummary finished={finished} total={total} next={next} />
        <div class="mt-6 space-y-3">
          {meta.levels.map((lv) => (
            <LevelPathCard key={lv.l} level={lv} done={progress.done} current={next} />
          ))}
        </div>
      </Page>
    );
  }

  const open = +query.open || 0;
  const setOpen = (h) => navigate('/learn', h ? { l, open: h } : { l }, { replace: true });
  const level = meta.levels[l - 1];
  return (
    <Page>
      <TopBar back="/learn" title={`${LEVELS[l].short}: ${LEVELS[l].name}`} />
      <LevelHeader level={level} done={progress.done} />
      <div class="relative mt-5">
        {/* The path: a line through the lesson rings (card padding + half the ring), visible between the cards. */}
        <span aria-hidden="true" class="absolute inset-y-8 start-[calc(2.75rem-1px)] w-0.5 rounded-full bg-line-strong" />
        <ol class="relative space-y-4" aria-label={`درس‌های ${LEVELS[l].short}`}>
          {level.lessons.map((ls) => (
            <li key={ls.h}>
              <LessonCard
                l={l}
                lesson={ls}
                done={!!progress.done[`${l}-${ls.h}`]}
                current={next?.l === l && next.lesson.h === ls.h}
                onOpen={() => setOpen(ls.h)}
              />
            </li>
          ))}
        </ol>
      </div>

      {open > 0 && level.lessons[open - 1] && <LessonSteps l={l} h={open} onClose={() => setOpen(0)} />}
    </Page>
  );
}
