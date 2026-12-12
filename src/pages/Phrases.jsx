import { useEffect, useMemo, useState } from 'preact/hooks';
import { Page, TopBar } from '../components/AppShell.jsx';
import { IncrementalList } from '../components/IncrementalList.jsx';
import { CategoryCard } from '../components/WordRows.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { Chip, Scroller } from '../components/ui.jsx';
import { VocabularyCard } from '../components/VocabularyCard.jsx';
import { useItems } from '../lib/data.js';
import { phraseArt } from '../lib/phraseArt.js';
import { catOf, isPhrase, PHRASE_CATS, phraseCat, phraseCounts } from '../lib/phrases.js';
import { markSectionSeen } from '../lib/recent.js';
import { faNum } from '../lib/text.js';

/** A category card: name and count. Used here and on the Words hub. */
export function PhraseCatTile({ cat, count }) {
  return (
    <CategoryCard to={`#/phrases/${cat.slug}`} title={cat.t} sub={count !== undefined ? `${faNum(count)} مورد` : undefined}
      lead={<img src={phraseArt(cat.slug, 'disc')} alt="" width="48" height="48" loading="lazy" decoding="async" class="size-12 shrink-0" />} />
  );
}

export function PhraseCatGrid({ items }) {
  const counts = useMemo(() => (items ? phraseCounts(items) : null), [items]);
  return (
    <div class="space-y-3">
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

  useEffect(() => {
    if (cat) markSectionSeen({ to: `#/phrases/${cat.slug}`, title: cat.t, kind: 'phrase' });
  }, [slug]);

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
      <div class="mb-4">
        <Scroller label="نوع">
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
