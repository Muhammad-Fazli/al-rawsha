import { useEffect, useMemo, useState } from 'preact/hooks';
import { Page, TopBar } from '../components/AppShell.jsx';
import { IncrementalList } from '../components/IncrementalList.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { Chip, Scroller } from '../components/ui.jsx';
import { VocabularyCard } from '../components/VocabularyCard.jsx';
import { isVocab, topicBySlug, useItems } from '../lib/data.js';
import { markSectionSeen } from '../lib/recent.js';
import { faNum, KIND } from '../lib/text.js';

export default function Topic({ slug }) {
  const tp = topicBySlug(slug);
  const [kind, setKind] = useState('all');
  const { state, data, retry } = useItems();

  // Topics list words and verbs only (expressions and sentences have their own section).
  const all = useMemo(() => (data && tp ? data.filter((d) => isVocab(d) && d.tp === tp.slug) : []), [data, slug]);
  const list = all.filter((d) => kind === 'all' || d.s === kind);

  useEffect(() => {
    if (tp) markSectionSeen({ to: `#/words/topic/${slug}`, title: tp.t, kind: 'topic' });
  }, [slug]);

  if (!tp) return <EmptyState title="این موضوع پیدا نشد." />;

  return (
    <Page>
      <TopBar back="/words" title={tp.t} subtitle={state === 'ready' ? `${faNum(all.length)} مورد` : undefined} />
      <div class="space-y-2">
        <Scroller label="نوع">
          <Chip on={kind === 'all'} onClick={() => setKind('all')}>همه</Chip>
          {['word', 'verb'].map((k) => (
            <Chip key={k} on={kind === k} onClick={() => setKind(k)}>{KIND[k].plural}</Chip>
          ))}
        </Scroller>
      </div>

      <div class="mt-4">
        {state === 'error' && <ErrorState onRetry={retry} />}
        {state === 'loading' && <CardListSkeleton />}
        {state === 'ready' &&
          (list.length ? (
            <>
              <p class="mb-3 text-caption text-muted">{faNum(list.length)} مورد</p>
              <IncrementalList items={list} resetKey={kind} render={(d) => <VocabularyCard key={d.id} item={d} />} />
            </>
          ) : (
            <EmptyState title="در این فیلتر موردی نیست." text="نوع دیگری را انتخاب کن." />
          ))}
      </div>
    </Page>
  );
}
