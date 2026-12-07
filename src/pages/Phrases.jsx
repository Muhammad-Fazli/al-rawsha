import { useMemo, useState } from 'preact/hooks';
import { Page, TopBar } from '../components/AppShell.jsx';
import { IncrementalList } from '../components/IncrementalList.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { CARD, Chip, cx, PRESS, Scroller } from '../components/ui.jsx';
import { VocabularyCard } from '../components/VocabularyCard.jsx';
import { useItems } from '../lib/data.js';
import { catOf, isPhrase, PHRASE_CATS, phraseCat, phraseCounts } from '../lib/phrases.js';
import { faNum } from '../lib/text.js';

/** A category tile: 3D picture, name, count. Used here and on the Words hub. */
export function PhraseCatTile({ cat, count }) {
  return (
    <a
      href={`#/phrases/${cat.slug}`}
      class={cx(CARD, 'flex flex-col items-center gap-2 px-3 pt-4 pb-3 text-center rounded-2xl hover:border-line-strong hover:shadow-sm', PRESS)}
    >
      <img src={cat.icon} alt="" width="56" height="56" loading="lazy" decoding="async" class="size-14 drop-shadow-sm" />
      <span class="text-body font-bold leading-snug">{cat.t}</span>
      {count !== undefined && <span class="text-caption text-muted">{faNum(count)} مورد</span>}
    </a>
  );
}

export function PhraseCatGrid({ items }) {
  const counts = useMemo(() => (items ? phraseCounts(items) : null), [items]);
  return (
    <div class="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3">
      {PHRASE_CATS.map((c) => {
        const n = counts ? counts[c.slug].idiom + counts[c.slug].sentence : undefined;
        return n === 0 ? null : <PhraseCatTile key={c.slug} cat={c} count={n} />;
      })}
    </div>
  );
}

const TABS = [
  ['idiom', 'اصطلاح‌ها'],
  ['sentence', 'جمله‌ها'],
];

export default function Phrases({ slug }) {
  const { state, data, retry } = useItems();
  const cat = slug ? phraseCat(slug) : null;
  const [tab, setTab] = useState('idiom');
  const inCat = useMemo(() => (data && cat ? data.filter((d) => isPhrase(d) && catOf(d) === cat.slug) : []), [data, slug]);

  if (!slug) {
    return (
      <Page>
        <TopBar back="/words" title="عبارت‌ها و اصطلاحات" />
        {state === 'error' ? <ErrorState onRetry={retry} /> : <PhraseCatGrid items={data} />}
      </Page>
    );
  }
  if (!cat) return <Page><TopBar back="/phrases" title="عبارت‌ها و اصطلاحات" /><EmptyState title="این دسته پیدا نشد." /></Page>;

  const n = { idiom: inCat.filter((d) => d.s === 'idiom').length, sentence: inCat.filter((d) => d.s === 'sentence').length };
  const active = n[tab] ? tab : n.idiom ? 'idiom' : 'sentence';
  const list = inCat.filter((d) => d.s === active);
  return (
    <Page>
      <TopBar back="/phrases" title={cat.t} />
      <div class="mb-4 flex items-center gap-3">
        <img src={cat.icon} alt="" width="48" height="48" class="size-12 drop-shadow-sm" />
        <Scroller label="نوع" class="flex-1">
          {TABS.filter(([k]) => n[k]).map(([k, t]) => (
            <Chip key={k} on={active === k} onClick={() => setTab(k)}>
              {t} · {faNum(n[k])}
            </Chip>
          ))}
        </Scroller>
      </div>
      {state === 'error' ? (
        <ErrorState onRetry={retry} />
      ) : state !== 'ready' ? (
        <CardListSkeleton />
      ) : !list.length ? (
        <EmptyState title="هنوز موردی در این دسته نیست." />
      ) : (
        <IncrementalList items={list} resetKey={`${slug}-${active}`} render={(d) => <VocabularyCard key={d.id} item={d} />} />
      )}
    </Page>
  );
}
