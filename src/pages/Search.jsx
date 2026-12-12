import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Page } from '../components/AppShell.jsx';
import { IncrementalList } from '../components/IncrementalList.jsx';
import { SearchBar } from '../components/SearchBar.jsx';
import { CardListSkeleton, ErrorState, NoResults } from '../components/States.jsx';
import { VocabularyCard } from '../components/VocabularyCard.jsx';
import { searchItems, useItems } from '../lib/data.js';
import { navigate } from '../lib/router.js';
import { faNum } from '../lib/text.js';
import { useDebounced } from '../lib/useDebounced.js';

/**
 * «واژه‌ها» in the bottom bar: a dictionary lookup and nothing else. One search field (focused on arrival),
 * and as the learner types, the matching words with their Persian meaning. Exact matches come first.
 */
export default function Search({ query }) {
  const [q, setQ] = useState(query.q || '');
  const dq = useDebounced(q, 120);
  const { state, data, retry } = useItems();
  const field = useRef(null);
  useEffect(() => field.current?.focus(), []); // `autoFocus` alone does not fire on in-app navigation
  const set = (v) => {
    setQ(v);
    navigate('/search', v ? { q: v } : undefined, { replace: true });
  };

  const items = useMemo(() => (data && dq.trim() ? searchItems(data, dq) : []), [data, dq]);
  const has = dq.trim();

  return (
    <Page>
      <h1 class="sr-only">جستجوی واژه</h1>
      <div class="sticky top-0 z-20 -mx-4 bg-canvas/90 px-4 pt-4 pb-3 backdrop-blur-md lg:mx-0 lg:px-0">
        <SearchBar inputRef={field} value={q} onInput={set} autoFocus placeholder="واژه‌ی لبنانی یا معنی فارسی…" />
      </div>

      {has && (
        <div class="mt-2" aria-live="polite">
          {state === 'error' && <ErrorState onRetry={retry} />}
          {state === 'loading' && <CardListSkeleton rows={3} />}
          {state === 'ready' &&
            (items.length ? (
              <>
                <p class="mb-2 text-caption text-muted">{faNum(items.length)} نتیجه</p>
                <IncrementalList items={items} resetKey={dq} render={(d) => <VocabularyCard key={d.id} item={d} />} />
              </>
            ) : (
              <NoResults onReset={() => set('')} />
            ))}
        </div>
      )}
    </Page>
  );
}
