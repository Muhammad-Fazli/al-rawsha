import { useEffect, useState } from 'preact/hooks';
import { Bookmark, Layers } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { toast } from '../components/Toast.jsx';
import { Button, CARD, Chip, cx, Scroller } from '../components/ui.jsx';
import { VocabularyCard } from '../components/VocabularyCard.jsx';
import { useItems } from '../lib/data.js';
import { requireLogin } from '../lib/intent.js';
import { myWordsLocked, useSavedIds } from '../lib/mywords.js';
import { addCards } from '../lib/leitner.js';
import { useCards } from '../lib/store.js';
import { markSectionSeen } from '../lib/recent.js';
import { faNum } from '../lib/text.js';

/** «کلمات من»: the learner's favourites. Practising them is a separate, explicit step (Leitner). */
export default function Saved() {
  const ids = useSavedIds();
  const cards = useCards();
  const [filter, setFilter] = useState('all');
  useEffect(() => markSectionSeen({ to: '#/saved', title: 'کلمات من', kind: 'other' }), []);
  const { state, data, retry } = useItems();
  // Newest first.
  const all = data ? data.filter((d) => ids[d.id]).sort((a, b) => ids[b.id] - ids[a.id]) : [];
  const outside = all.filter((d) => !cards[d.id]);
  const practising = all.length - outside.length;
  const list = filter === 'in' ? all.filter((d) => cards[d.id]) : filter === 'out' ? outside : all;

  const addAll = () => {
    const n = addCards(outside.map((d) => d.id));
    toast({ text: `${faNum(n)} کلمه به لایتنر اضافه شد`, action: { label: 'شروع مرور', href: '#/practice/session?deck=due' } });
  };

  return (
    <Page>
      <TopBar back="/words" title="کلمات من" subtitle={all.length ? `${faNum(all.length)} کلمه · ${faNum(practising)} در حال تمرین` : undefined} />
      {myWordsLocked() ? (
        <EmptyState
          icon={Bookmark}
          title="«کلمات من» مال حساب توست."
          text="وارد شو تا واژه‌های دلخواهت را نگه داری و روی هر دستگاهی داشته باشی."
          action={<Button onClick={() => requireLogin({ type: 'goto', reason: 'برای دیدن «کلمات من» وارد شو.' })}>ورود</Button>}
        />
      ) : (
        <>
      {state === 'error' && <ErrorState onRetry={retry} />}
      {state === 'loading' && <CardListSkeleton rows={2} />}
      {state === 'ready' &&
        (all.length ? (
          <>
            <section class={cx(CARD, 'p-4')} aria-labelledby="mw-info">
              <h2 id="mw-info" class="font-extrabold">
                {outside.length ? `${faNum(outside.length)} کلمه هنوز در لایتنر نیست` : 'همه‌ی کلمات من در حال تمرین‌اند'}
              </h2>
              <p class="mt-0.5 text-caption text-muted">
                این‌ها کلمه‌های دلخواه تو هستند. هر کدام را که بخواهی واقعاً یاد بگیری، به لایتنر بفرست تا هر روز چند تایش را مرور کنی.
              </p>
              <div class="mt-3">
                {outside.length ? (
                  <Button class="w-full sm:w-auto" onClick={addAll}>
                    <Layers size={18} aria-hidden="true" /> افزودن {faNum(outside.length)} کلمه به لایتنر
                  </Button>
                ) : (
                  <Button as="a" href="#/practice" variant="soft" class="w-full sm:w-auto">
                    <Layers size={18} aria-hidden="true" /> رفتن به مرور
                  </Button>
                )}
              </div>
            </section>

            <Scroller label="فیلتر" class="mt-4 mb-3">
              <Chip on={filter === 'all'} onClick={() => setFilter('all')}>همه · {faNum(all.length)}</Chip>
              <Chip on={filter === 'in'} onClick={() => setFilter('in')}>در حال تمرین · {faNum(practising)}</Chip>
              <Chip on={filter === 'out'} onClick={() => setFilter('out')}>بیرون از لایتنر · {faNum(outside.length)}</Chip>
            </Scroller>

            {list.length ? (
              <div class="space-y-3">
                {list.map((d) => (
                  <VocabularyCard key={d.id} item={d} />
                ))}
              </div>
            ) : (
              <EmptyState title="در این فیلتر کلمه‌ای نیست." />
            )}
          </>
        ) : (
          <EmptyState
            icon={Bookmark}
            title="هنوز کلمه‌ای به «کلمات من» اضافه نکرده‌ای."
            text="هر واژه‌ای را که دوست داشتی، با زدن نشانک کنارش این‌جا نگه دار تا بعداً به آن برگردی."
            action={<Button as="a" href="#/search" variant="secondary">جستجوی یک واژه</Button>}
          />
        ))}
        </>
      )}
    </Page>
  );
}
