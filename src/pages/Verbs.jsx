import { useEffect, useMemo, useState } from 'preact/hooks';
import { Page, TopBar } from '../components/AppShell.jsx';
import { IncrementalList } from '../components/IncrementalList.jsx';
import { SearchBar } from '../components/SearchBar.jsx';
import { CardListSkeleton, ErrorState, NoResults } from '../components/States.jsx';
import { VocabularyCard } from '../components/VocabularyCard.jsx';
import { searchItems, useItems } from '../lib/data.js';
import { markSectionSeen } from '../lib/recent.js';
import { faNum } from '../lib/text.js';
import { useDebounced } from '../lib/useDebounced.js';

export default function Verbs() {
  const [q, setQ] = useState('');
  const dq = useDebounced(q);
  const { state, data, retry } = useItems();
  useEffect(() => markSectionSeen({ to: '#/verbs', title: 'افعال', kind: 'other' }), []);
  const list = useMemo(() => {
    if (!data) return [];
    const verbs = data.filter((d) => d.s === 'verb');
    return dq.trim() ? searchItems(verbs, dq) : verbs;
  }, [data, dq]);

  return (
    <Page>
      <TopBar back="/words" title="افعال مهم" subtitle="فعل‌ها و حرف جری که با آن‌ها می‌آید" />
      <SearchBar value={q} onInput={setQ} placeholder="جستجوی فعل..." />
      <div class="mt-4" aria-live="polite">
        {state === 'error' && <ErrorState onRetry={retry} />}
        {state === 'loading' && <CardListSkeleton />}
        {state === 'ready' && (
          <>
            <p class="mb-3 text-caption text-muted">{faNum(list.length)} فعل</p>
            {list.length ? <IncrementalList items={list} resetKey={dq} render={(d) => <VocabularyCard key={d.id} item={d} />} /> : <NoResults onReset={() => setQ('')} />}
          </>
        )}
      </div>
    </Page>
  );
}
