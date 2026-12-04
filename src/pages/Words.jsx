import { useMemo, useState } from 'preact/hooks';
import { Bookmark, ChevronLeft, Layers, Plus, Zap } from 'lucide-preact';
import { topicIcon } from '../components/topicIcons.js';
import { Page, TopBar } from '../components/AppShell.jsx';
import { IncrementalList } from '../components/IncrementalList.jsx';
import { SearchBar } from '../components/SearchBar.jsx';
import { CardListSkeleton, ErrorState, NoResults } from '../components/States.jsx';
import { CARD, Chip, cx, PRESS, Scroller, SectionHeader, TONE_SOFT } from '../components/ui.jsx';
import { VocabularyCard } from '../components/VocabularyCard.jsx';
import { meta, searchItems, TOPICS, useItems } from '../lib/data.js';
import { href, navigate } from '../lib/router.js';
import { dueIds, useStore } from '../lib/store.js';
import { faNum, KIND, LEVELS } from '../lib/text.js';
import { useDebounced } from '../lib/useDebounced.js';


export function Filters({ level, setLevel, kind, setKind }) {
  return (
    <div class="space-y-2">
      <Scroller label="سطح">
        <Chip on={!level} onClick={() => setLevel(0)}>همه‌ی سطح‌ها</Chip>
        {[1, 2, 3].map((l) => (
          <Chip key={l} on={level === l} onClick={() => setLevel(l)}>{LEVELS[l].name}</Chip>
        ))}
      </Scroller>
      <Scroller label="نوع">
        <Chip on={kind === 'all'} onClick={() => setKind('all')}>همه</Chip>
        {Object.keys(KIND).map((k) => (
          <Chip key={k} on={kind === k} onClick={() => setKind(k)}>{KIND[k].plural}</Chip>
        ))}
      </Scroller>
    </div>
  );
}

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
  const ids = useStore('saved').ids;
  const srs = useStore('srs').cards;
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

export default function Words({ query }) {
  const [q, setQ] = useState(query.q || '');
  const [level, setLevel] = useState(+query.l || 0);
  const [kind, setKind] = useState(query.k || 'all');
  const dq = useDebounced(q);
  const { state, data, retry } = useItems();
  useStore('srs');
  const due = dueIds().length;
  const filtering = !!dq.trim() || level || kind !== 'all';

  // Keep filters in the URL so Back restores the same view.
  const sync = (patch) => navigate('/words', { q, l: level || '', k: kind === 'all' ? '' : kind, ...patch }, { replace: true });

  const list = useMemo(() => {
    if (!data || !filtering) return [];
    const base = dq.trim() ? searchItems(data, dq) : data;
    return base.filter((d) => (!level || d.l === level) && (kind === 'all' || d.s === kind));
  }, [data, dq, level, kind, filtering]);

  const pickLevel = (v) => {
    setLevel(v);
    sync({ l: v || '' });
  };

  return (
    <Page>
      <TopBar title="واژه‌ها" subtitle={`${faNum(meta.total)} واژه، عبارت و جمله`} />
      <SearchBar value={q} onInput={(v) => { setQ(v); sync({ q: v }); }} placeholder="واژه‌ی لبنانی یا معنی فارسی..." />
      {/* Refining filters appear once the learner is searching/browsing, so «کلمات من» stays at the top. */}
      {(filtering || q.trim()) && (
        <div class="mt-3 animate-fade-up">
          <Filters level={level} setLevel={pickLevel} kind={kind} setKind={(v) => { setKind(v); sync({ k: v === 'all' ? '' : v }); }} />
        </div>
      )}

      {filtering ? (
        <section class="mt-4" aria-live="polite">
          {state === 'error' && <ErrorState onRetry={retry} />}
          {state === 'loading' && <CardListSkeleton />}
          {state === 'ready' && (
            <>
              <p class="mb-3 text-caption text-muted">{faNum(list.length)} مورد</p>
              {list.length ? (
                <IncrementalList items={list} resetKey={`${dq}|${level}|${kind}`} render={(d) => <VocabularyCard key={d.id} item={d} />} />
              ) : (
                <NoResults onReset={() => { setQ(''); setLevel(0); setKind('all'); navigate('/words', null, { replace: true }); }} resetLabel="بازگشت به واژه‌ها" />
              )}
            </>
          )}
        </section>
      ) : (
        <>
          <div class="mt-6">
            <MyWordsStrip items={data} />
          </div>

          <div class="mt-6 grid grid-cols-2 gap-3">
            <Shortcut to="#/practice" icon={Layers} title="لایتنر" sub={due ? `${faNum(due)} کلمه آماده مرور` : 'مرور روزانه'} tone="secondary" />
            <Shortcut to="#/verbs" icon={Zap} title="افعال مهم" sub={`${faNum(meta.counts.verb)} فعل`} tone="accent" />
          </div>

          <section class="mt-6" aria-labelledby="bylevel">
            <h2 id="bylevel" class="mb-2 text-caption font-bold text-muted">مرور همه‌ی واژه‌ها بر اساس سطح</h2>
            <div class="grid grid-cols-3 gap-2">
              {[1, 2, 3].map((l) => (
                <button key={l} type="button" onClick={() => pickLevel(l)} class={cx(CARD, 'h-12 font-bold hover:border-line-strong', PRESS)}>
                  {LEVELS[l].name}
                </button>
              ))}
            </div>
          </section>

          <section class="mt-8" aria-labelledby="cats">
            <SectionHeader id="cats" title="موضوع‌ها" eyebrow="واژه‌ها دسته‌بندی‌شده بر اساس درس" />
            <ul class="divide-y divide-line overflow-hidden border border-line bg-surface rounded-lg">
              {TOPICS.map((tp, i) => {
                const Icon = topicIcon(tp.icon);
                return (
                  <li key={i}>
                    <a href={`#/words/topic/${i}`} class="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-sunken/60">
                      <Icon size={22} class="shrink-0 text-secondary" strokeWidth={1.8} aria-hidden="true" />
                      <span class="min-w-0 flex-1">
                        <span class="block font-bold">{tp.t}</span>
                        <span class="block text-caption text-muted">
                          {faNum(tp.L.length)} درس · {faNum(tp.count)} مورد
                        </span>
                      </span>
                      <ChevronLeft size={20} class="text-muted" aria-hidden="true" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </Page>
  );
}
