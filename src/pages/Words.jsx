import { useMemo } from 'preact/hooks';
import { Bookmark, ChevronLeft, Layers, Plus } from 'lucide-preact';
import { topicIcon } from '../components/topicIcons.js';
import { Page, TopBar } from '../components/AppShell.jsx';
import { CategoryCard, Row, RowSkeleton, WordCard } from '../components/WordRows.jsx';
import { CARD, cx, PRESS, Scroller, TONE_SOFT } from '../components/ui.jsx';
import TOP_WORDS from '../data/top-words.json';
import { meta, TOPICS, useItems } from '../lib/data.js';
import { href } from '../lib/router.js';
import { dueIds, useCards } from '../lib/store.js';
import { useSavedIds } from '../lib/mywords.js';
import { useRecentIds } from '../lib/recent.js';
import { faNum, LEVELS } from '../lib/text.js';

function Shortcut({ to, icon: Icon, title, sub, tone }) {
  return (
    <a href={to} class={cx(CARD, 'flex items-center gap-3 p-3 hover:border-line-strong', PRESS)}>
      <span class={cx('grid size-10 shrink-0 place-items-center rounded-md', TONE_SOFT[tone])}>
        <Icon size={20} />
      </span>
      <span class="min-w-0 flex-1">
        <span class="block font-bold">{title}</span>
        <span class="block truncate text-caption text-muted">{sub}</span>
      </span>
    </a>
  );
}

/**
 * «کلمات من» — the learner's own words, first thing on the Words screen.
 * Small tappable cards (newest first); the full list lives on #/saved.
 */
const STRIP_MAX = 8;
export function MyWordsStrip({ items }) {
  const ids = useSavedIds();
  const srs = useCards();
  const all = Object.keys(ids);
  const list = items ? items.filter((d) => ids[d.id]).sort((a, b) => ids[b.id] - ids[a.id]).slice(0, STRIP_MAX) : [];
  const practising = all.filter((id) => srs[id]).length;

  return (
    <section aria-labelledby="mywords">
      <div class="mb-2 flex items-end justify-between gap-3">
        <div>
          <h2 id="mywords" class="flex items-center gap-1.5 text-h3 font-extrabold">
            <Bookmark size={20} class="text-brand" aria-hidden="true" /> کلمات من
          </h2>
          <p class="text-caption text-muted">
            {all.length ? `${faNum(all.length)} کلمه · ${faNum(practising)} در حال تمرین` : 'واژه‌هایی که دوست داری و می‌خواهی بعداً به آن‌ها برگردی'}
          </p>
        </div>
        {all.length > 0 && (
          <a href="#/saved" class="inline-flex h-9 shrink-0 items-center gap-0.5 px-2 text-caption font-bold text-brand rounded-md hover:bg-brand-soft">
            مشاهده همه
            <ChevronLeft size={16} aria-hidden="true" />
          </a>
        )}
      </div>

      {all.length === 0 ? (
        <div class="flex items-center gap-3 border border-dashed border-line-strong bg-surface/60 p-4 rounded-lg">
          <span class="grid size-11 shrink-0 place-items-center bg-brand-soft text-brand rounded-md">
            <Plus size={22} aria-hidden="true" />
          </span>
          <p class="text-body text-muted">
            روی <Bookmark size={16} class="inline align-[-3px] text-ink" aria-label="نشانک" /> کنار هر واژه بزن تا این‌جا جمع شود.
          </p>
        </div>
      ) : !items ? (
        <div class="flex gap-2" aria-busy="true">
          {Array.from({ length: Math.min(4, all.length) }, (_, i) => (
            <div key={i} class="h-20 w-32 shrink-0 animate-pulse bg-sunken rounded-lg" />
          ))}
        </div>
      ) : (
        <Scroller label="کلمات من">
          {list.map((d) => (
            <a
              key={d.id}
              href={href(`/word/${d.id}`)}
              class={cx(CARD, 'flex w-32 shrink-0 flex-col justify-center gap-0.5 px-3 py-2.5 hover:border-line-strong', srs[d.id] && 'border-s-4 border-s-secondary', PRESS)}
            >
              <span lang="ar" class="truncate text-ar-sm font-bold">{d.a}</span>
              <span class="truncate text-caption text-muted">{d.m}</span>
            </a>
          ))}
          {all.length > STRIP_MAX && (
            <a href="#/saved" class={cx('flex w-24 shrink-0 flex-col items-center justify-center gap-1 border border-dashed border-line-strong text-caption font-bold text-brand rounded-lg hover:bg-brand-soft', PRESS)}>
              +{faNum(all.length - STRIP_MAX)}
              <span class="font-semibold text-muted">همه</span>
            </a>
          )}
        </Scroller>
      )}
    </section>
  );
}

const PREVIEW = 12;

export default function Words() {
  const { state, data } = useItems();
  const recent = useRecentIds();
  useCards();
  const due = dueIds().length;
  const byId = useMemo(() => (data ? Object.fromEntries(data.map((d) => [d.id, d])) : {}), [data]);
  const ready = state === 'ready';

  const recentItems = recent.map((id) => byId[id]).filter(Boolean).slice(0, PREVIEW);
  const topItems = TOP_WORDS.map((id) => byId[id]).filter(Boolean).slice(0, PREVIEW);
  const idioms = useMemo(() => (data ? data.filter((d) => d.s === 'idiom').slice(0, PREVIEW) : []), [data]);

  return (
    <Page>
      <TopBar title="واژه‌آموزی" subtitle={`${faNum(meta.total)} واژه، عبارت و جمله`} />
      <div class="mt-3">
        <MyWordsStrip items={data} />
      </div>

      <div class="mt-6">
        <Shortcut to="#/practice" icon={Layers} title="لایتنر" sub={due ? `${faNum(due)} کلمه آماده مرور` : 'مرور روزانه'} tone="secondary" />
      </div>

      <Row id="r-recent" title="اخیراً دیده شده" all={recentItems.length ? '#/words/list/recent' : null}>
        {!ready ? <RowSkeleton /> : recentItems.length ? recentItems.map((d) => <WordCard key={d.id} d={d} />) : <p class="py-3 text-caption text-muted">واژه‌هایی که باز کنی این‌جا می‌آید.</p>}
      </Row>

      <Row id="r-top" title="پرکاربردترین‌ها" all="#/words/list/top">
        {!ready ? <RowSkeleton /> : topItems.map((d) => <WordCard key={d.id} d={d} />)}
      </Row>

      <Row id="r-levels" title="واژه‌آموزی سطحی" all="#/words/list/levels">
        {[1, 2, 3].map((l) => (
          <CategoryCard key={l} to={`#/words/list/level-${l}`} title={`سطح ${LEVELS[l].name}`} sub={`${faNum(meta.levels[l - 1].lessons.reduce((a, x) => a + x.count, 0))} مورد`} />
        ))}
      </Row>

      <Row id="r-topics" title="واژه‌آموزی موضوعی" all="#/words/list/topics">
        {TOPICS.map((tp, i) => (
          <CategoryCard key={i} to={`#/words/topic/${i}`} icon={topicIcon(tp.icon)} title={tp.t} sub={`${faNum(tp.count)} مورد`} />
        ))}
      </Row>

      <Row id="r-idioms" title="عبارت‌ها و اصطلاحات" all="#/words/list/idioms">
        {!ready ? <RowSkeleton /> : idioms.map((d) => <WordCard key={d.id} d={d} />)}
      </Row>
    </Page>
  );
}
