import { useEffect, useMemo } from 'preact/hooks';
import { CategoryCard } from '../components/WordRows.jsx';
import { Page, TopBar } from '../components/AppShell.jsx';
import { IncrementalList } from '../components/IncrementalList.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { VocabularyCard } from '../components/VocabularyCard.jsx';
import { countVocab, isVocab, TOPICS, useItems } from '../lib/data.js';
import { markSectionSeen } from '../lib/recent.js';
import { faNum, LEVELS } from '../lib/text.js';

/** «همه» pages of the Words hub: the full list behind each row (or the full set of categories). */
const CATEGORY_PAGES = {
  levels: {
    title: 'واژه‌آموزی سطحی',
    rows: (items) => {
      const n = countVocab(items, (d) => d.l);
      return [1, 2, 3].map((l) => ({ to: `#/words/list/level-${l}`, title: `سطح ${LEVELS[l].name}`, sub: items ? `${faNum(n[l] || 0)} مورد` : undefined }));
    },
  },
  topics: {
    title: 'واژه‌آموزی موضوعی',
    rows: (items) => {
      const n = countVocab(items, (d) => d.tp);
      return TOPICS.map((tp) => ({ to: `#/words/topic/${tp.slug}`, title: tp.t, sub: items ? `${faNum(n[tp.slug] || 0)} مورد` : undefined }));
    },
  },
};

const LISTS = {};

export default function WordList({ kind }) {
  const { state, data, retry } = useItems();
  const level = /^level-([123])$/.test(kind) ? +kind.slice(6) : 0;
  const cat = CATEGORY_PAGES[kind];
  const conf = level ? { title: `سطح ${LEVELS[level].name}` } : LISTS[kind];

  useEffect(() => {
    if (level) markSectionSeen({ to: `#/words/list/level-${level}`, title: `سطح ${LEVELS[level].name}`, kind: 'level' });
  }, [level]);

  const list = useMemo(() => {
    if (!data) return [];
    if (level) return data.filter((d) => d.l === level && isVocab(d));
    return [];
  }, [data, kind]);

  if (cat) {
    return (
      <Page>
        <TopBar back="/words" title={cat.title} />
        <div class="space-y-3">
          {cat.rows(data).map((r) => (
            <CategoryCard key={r.to} to={r.to} title={r.title} sub={r.sub} />
          ))}
        </div>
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
