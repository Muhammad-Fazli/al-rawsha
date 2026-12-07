import { ChevronLeft } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { LessonCard } from '../components/LessonCard.jsx';
import { LessonSteps } from '../components/LessonSteps.jsx';
import { CARD, cx, PRESS } from '../components/ui.jsx';
import { meta } from '../lib/data.js';
import { navigate } from '../lib/router.js';
import { useStore } from '../lib/store.js';
import { LEVELS } from '../lib/text.js';

/** «درسنامه»: the three levels as cards; a level opens its own page of lessons (no level bar, no intro text). */
function LevelCard({ l }) {
  return (
    <a href={`#/learn?l=${l}`} class={cx(CARD, 'flex min-h-24 items-center gap-4 p-5 rounded-2xl hover:border-line-strong hover:shadow-sm', PRESS)}>
      <span class="min-w-0 flex-1">
        <span class="block text-h3 font-black">
          {LEVELS[l].short}: {LEVELS[l].name}
        </span>
      </span>
      <ChevronLeft size={22} class="shrink-0 text-muted" aria-hidden="true" />
    </a>
  );
}

export default function Learn({ query }) {
  const progress = useStore('progress');

  // ?l=n opens a level; ?open=h re-opens a lesson's steps (used when coming back from an exercise).
  const l = [1, 2, 3].includes(+query.l) ? +query.l : 0;
  if (!l) {
    return (
      <Page>
        <TopBar title="درسنامه" />
        <div class="mt-2 space-y-3">
          {meta.levels.map((lv) => (
            <LevelCard key={lv.l} l={lv.l} />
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
      <ol class="mt-5 space-y-3" aria-label={`درس‌های ${LEVELS[l].short}`}>
        {level.lessons.map((ls) => (
          <li key={ls.h}>
            <LessonCard l={l} lesson={ls} done={!!progress.done[`${l}-${ls.h}`]} current={progress.last?.l === l && progress.last?.h === ls.h} onOpen={() => setOpen(ls.h)} />
          </li>
        ))}
      </ol>

      {open > 0 && level.lessons[open - 1] && <LessonSteps l={l} h={open} onClose={() => setOpen(0)} />}
    </Page>
  );
}
