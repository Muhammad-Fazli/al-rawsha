import { useMemo } from 'preact/hooks';
import { ChevronLeft } from 'lucide-preact';
import { topicIcon } from '../components/topicIcons.js';
import { Page, TopBar } from '../components/AppShell.jsx';
import { IncrementalList } from '../components/IncrementalList.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { VocabularyCard } from '../components/VocabularyCard.jsx';
import { meta, TOPICS, useItems } from '../lib/data.js';
import { useRecentIds } from '../lib/recent.js';
import { faNum, LEVELS } from '../lib/text.js';

const levelCount = (l) => meta.levels[l - 1].lessons.reduce((a, x) => a + x.count, 0);

/** «همه» pages of the Words hub: the full list behind each row (or the full set of categories). */
const CATEGORY_PAGES = {
  levels: {
    title: 'واژه‌آموزی سطحی',
    rows: () => [1, 2, 3].map((l) => ({ to: `#/words/list/level-${l}`, title: `سطح ${LEVELS[l].name}`, sub: `${faNum(levelCount(l))} مورد` })),
  },
  topics: {
    title: 'واژه‌آموزی موضوعی',
    rows: () => TOPICS.map((tp, i) => ({ to: `#/words/topic/${i}`, icon: topicIcon(tp.icon), title: tp.t, sub: `${faNum(tp.L.length)} درس · ${faNum(tp.count)} مورد` })),
  },
};

const LISTS = {
  recent: { title: 'اخیراً دیده شده', empty: 'هنوز واژه‌ای باز نکرده‌ای.' },
  idioms: { title: 'عبارت‌ها و اصطلاحات' },
};

export default function WordList({ kind }) {
  const { state, data, retry } = useItems();
  const recent = useRecentIds();
  const level = /^level-([123])$/.test(kind) ? +kind.slice(6) : 0;
  const cat = CATEGORY_PAGES[kind];
  const conf = level ? { title: `سطح ${LEVELS[level].name}` } : LISTS[kind];

  const list = useMemo(() => {
    if (!data) return [];
    if (kind === 'recent') return recent.map((id) => data.find((d) => d.id === id)).filter(Boolean);
    if (kind === 'idioms') return data.filter((d) => d.s === 'idiom');
    if (level) return data.filter((d) => d.l === level);
    return [];
  }, [data, kind, recent]);

  if (cat) {
    return (
      <Page>
        <TopBar back="/words" title={cat.title} />
        <ul class="divide-y divide-line overflow-hidden border border-line bg-surface rounded-lg">
          {cat.rows().map((r) => (
            <li key={r.to}>
              <a href={r.to} class="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-sunken/60">
                {r.icon && <r.icon size={22} class="shrink-0 text-secondary" strokeWidth={1.8} aria-hidden="true" />}
                <span class="min-w-0 flex-1">
                  <span class="block font-bold">{r.title}</span>
                  <span class="block text-caption text-muted">{r.sub}</span>
                </span>
                <ChevronLeft size={20} class="text-muted" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </Page>
    );
  }
  if (!conf) return <Page><TopBar back="/words" title="واژه‌ها" /><EmptyState title="این فهرست پیدا نشد." /></Page>;

  return (
    <Page>
      <TopBar back="/words" title={conf.title} subtitle={state === 'ready' ? `${faNum(list.length)} مورد${conf.sub ? ` · ${conf.sub}` : ''}` : conf.sub} />
      {state === 'error' && <ErrorState onRetry={retry} />}
      {state === 'loading' && <CardListSkeleton />}
      {state === 'ready' && kind === 'idioms' && list.length > 0 &&
        [1, 2, 3].map((l) => {
          const group = list.filter((d) => d.l === l);
          if (!group.length) return null;
          return (
            <section key={l} class="mt-5" aria-label={`سطح ${LEVELS[l].name}`}>
              <h2 class="mb-2 flex items-baseline justify-between text-h3 font-extrabold">
                {LEVELS[l].name} <span class="text-caption font-semibold text-muted">{faNum(group.length)} مورد</span>
              </h2>
              <div class="space-y-3">{group.map((d) => <VocabularyCard key={d.id} item={d} />)}</div>
            </section>
          );
        })}
      {state === 'ready' && kind !== 'idioms' &&
        (list.length ? (
          <IncrementalList items={list} resetKey={kind} render={(d) => <VocabularyCard key={d.id} item={d} />} />
        ) : (
          <EmptyState title={conf.empty || 'موردی نیست.'} />
        ))}
    </Page>
  );
}
