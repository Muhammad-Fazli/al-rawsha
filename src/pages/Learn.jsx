import { Headphones, ScrollText } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { LessonCard } from '../components/LessonCard.jsx';
import { LessonSteps } from '../components/LessonSteps.jsx';
import { SearchBar } from '../components/SearchBar.jsx';
import { CARD, cx, PRESS, ProgressBar, TONE_SOFT } from '../components/ui.jsx';
import { meta } from '../lib/data.js';
import { navigate } from '../lib/router.js';
import { useStore } from '../lib/store.js';
import { faNum, LEVELS } from '../lib/text.js';

/** Segmented level selector — real tabs for keyboard & screen readers. */
export function LevelTabs({ value, onChange, withAll }) {
  const opts = (withAll ? [0] : []).concat([1, 2, 3]);
  return (
    <div role="tablist" aria-label="سطح" class={cx('grid gap-1 p-1 bg-sunken rounded-lg', withAll ? 'grid-cols-4' : 'grid-cols-3')}>
      {opts.map((l) => {
        const on = l === value;
        return (
          <button
            key={l}
            role="tab"
            type="button"
            aria-selected={on}
            onClick={() => onChange(l)}
            class={cx('h-10 px-2 text-body font-bold rounded-md transition-colors duration-150', on ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}
          >
            {l ? LEVELS[l].name : 'همه'}
          </button>
        );
      })}
    </div>
  );
}

export default function Learn({ query }) {
  const progress = useStore('progress');
  const l = +query.l || progress.last?.l || 1;
  const level = meta.levels[l - 1];
  const done = level.lessons.filter((x) => progress.done[`${l}-${x.h}`]).length;
  const tone = LEVELS[l].tone;
  // ?open=h re-opens a lesson's steps (used when coming back from an exercise).
  const open = +query.open || 0;
  const setOpen = (h) => navigate('/learn', h ? { l, open: h } : { l }, { replace: true });

  return (
    <Page>
      <TopBar title="یادگیری" subtitle="۳ سطح · ۳۰ درس" />
      <SearchBar href="#/search" placeholder="جستجو در درس‌ها، واژه‌ها و گرامر..." />

      <div class="mt-3 grid grid-cols-2 gap-3">
        {[
          ['#/grammar', ScrollText, 'گرامر', 'accent'],
          ['#/reading', Headphones, 'خواندن و شنیدن', 'secondary'],
        ].map(([to, Icon, t, tn]) => (
          <a key={to} href={to} class={cx(CARD, 'flex h-14 items-center gap-3 px-3 font-bold hover:border-line-strong', PRESS)}>
            <span class={cx('grid size-9 place-items-center rounded-sm', TONE_SOFT[tn])}>
              <Icon size={18} />
            </span>
            {t}
          </a>
        ))}
      </div>

      <div class="mt-6">
        <LevelTabs value={l} onChange={(x) => navigate('/learn', { l: x }, { replace: true })} />
      </div>

      <section class={cx(CARD, 'mt-4 p-4')} aria-labelledby="lvl">
        <div class="flex items-baseline justify-between gap-2">
          <h2 id="lvl" class="text-h3 font-black">
            {LEVELS[l].short}: {LEVELS[l].name}
          </h2>
          <span class="text-caption font-semibold text-muted">
            {faNum(done)} از {faNum(level.lessons.length)} درس
          </span>
        </div>
        <p class="mt-1 text-caption text-muted">{level.intro}</p>
        <ProgressBar class="mt-3" value={done} max={level.lessons.length} tone={tone} label="پیشرفت سطح" />
      </section>

      <ol class="mt-4 space-y-3" aria-label={`درس‌های ${LEVELS[l].short}`}>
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
