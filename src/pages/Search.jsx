import { useMemo, useState } from 'preact/hooks';
import { ChevronLeft } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { IncrementalList } from '../components/IncrementalList.jsx';
import { SearchBar } from '../components/SearchBar.jsx';
import { CardListSkeleton, ErrorState, NoResults } from '../components/States.jsx';
import { Badge, Chip, Scroller, SectionHeader } from '../components/ui.jsx';
import { VocabularyCard } from '../components/VocabularyCard.jsx';
import { searchItems, searchSections, useItems } from '../lib/data.js';
import { href, navigate } from '../lib/router.js';
import { faNum, LEVELS, norm, SEC_KIND } from '../lib/text.js';
import { useDebounced } from '../lib/useDebounced.js';

const SUGGEST = [['بيت', 'ar'], ['مرحبا', 'ar'], ['كيفك', 'ar'], ['بدّي', 'ar'], ['خلص', 'ar'], ['ممنون'], ['خانه'], ['رستوران']];

/** Global search: words, meanings, sentences, examples, lessons and grammar. */
export default function Search({ query }) {
  const [q, setQ] = useState(query.q || '');
  const dq = useDebounced(q, 120);
  const { state, data, retry } = useItems();
  const set = (v) => {
    setQ(v);
    navigate('/search', { q: v }, { replace: true });
  };

  const sections = useMemo(() => searchSections(dq).slice(0, 8), [dq]);
  const items = useMemo(() => (data && dq.trim() ? searchItems(data, dq) : []), [data, dq]);
  const has = dq.trim();
  // An exact headword match is shown first, larger, with its learning actions (Search → Result → Save).
  const best = items[0] && (norm(items[0].a) === norm(dq) || norm(items[0].m) === norm(dq)) ? items[0] : null;
  const rest = best ? items.slice(1) : items;

  return (
    <Page>
      <TopBar back="/" title="جستجو" />
      <SearchBar value={q} onInput={set} autoFocus placeholder="واژه‌ی لبنانی یا معنی فارسی را بنویس..." />

      {!has && (
        <section class="mt-6" aria-labelledby="sugg">
          <p id="sugg" class="mb-2 text-caption font-semibold text-muted">پیشنهاد برای شروع</p>
          <Scroller label="پیشنهادها" class="flex-wrap">
            {SUGGEST.map(([s, lang]) => (
              <Chip key={s} onClick={() => set(s)}>
                <span lang={lang}>{s}</span>
              </Chip>
            ))}
          </Scroller>
          <p class="mt-6 text-muted">می‌توانی فارسی یا لبنانی بنویسی؛ اعراب و شکل‌های مختلف «ی/ك» مهم نیست. روی هر نتیجه بزن تا معنی، تلفظ و جمله‌ی نمونه‌اش را ببینی.</p>
        </section>
      )}

      {has && (
        <div class="mt-5 space-y-8" aria-live="polite">
          {state === 'ready' && best && <VocabularyCard item={best} featured />}
          {sections.length > 0 && (
            <section aria-labelledby="r-lessons">
              <SectionHeader id="r-lessons" title="درس‌ها و گرامر" />
              <ul class="divide-y divide-line overflow-hidden border border-line bg-surface rounded-lg">
                {sections.map((r, i) => (
                  <li key={i}>
                    <a href={href(`/learn/${r.l}/${r.h}`, r.s !== null ? { s: r.s } : undefined)} class="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-sunken/60">
                      <Badge tone={r.k === 'lesson' ? 'brand' : 'neutral'}>{r.k === 'lesson' ? 'درس' : SEC_KIND[r.k].label}</Badge>
                      <span class="min-w-0 flex-1">
                        <span class="block truncate font-bold">{r.t}</span>
                        <span class="block truncate text-caption text-muted">
                          {LEVELS[r.l].short} · درس {faNum(r.h)}{r.lesson ? `: ${r.lesson}` : ''}
                        </span>
                      </span>
                      <ChevronLeft size={18} class="text-muted" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="r-words">
            {state === 'error' && <ErrorState onRetry={retry} />}
            {state === 'loading' && <CardListSkeleton rows={3} />}
            {state === 'ready' &&
              (items.length ? (
                <>
                  {rest.length > 0 && (
                    <>
                      <SectionHeader id="r-words" title={best ? 'نتیجه‌های دیگر' : 'واژه‌ها و جمله‌ها'} action={<span class="text-caption text-muted">{faNum(rest.length)} مورد</span>} />
                      <IncrementalList items={rest} resetKey={dq} render={(d) => <VocabularyCard key={d.id} item={d} />} />
                    </>
                  )}
                </>
              ) : (
                !sections.length && <NoResults onReset={() => set('')} />
              ))}
          </section>
        </div>
      )}
    </Page>
  );
}
