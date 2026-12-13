import { useEffect } from 'preact/hooks';
import { Page, TopBar } from '../components/AppShell.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { Button } from '../components/ui.jsx';
import { WordBody } from '../components/word/WordBody.jsx';
import { WordHero } from '../components/word/WordHero.jsx';
import { useItems } from '../lib/data.js';
import { removeCard } from '../lib/leitner.js';
import { markSeen } from '../lib/recent.js';
import { useCards } from '../lib/store.js';
import { KIND } from '../lib/text.js';
import { daysFromNow } from '../lib/time.js';

const rtf = new Intl.RelativeTimeFormat('fa', { numeric: 'auto' });
function when(ts) {
  const d = daysFromNow(ts);
  if (ts <= Date.now()) return 'امروز';
  if (d < 1) return 'امروز، کمی بعد';
  return rtf.format(d, 'day');
}

export default function Word({ id }) {
  const { state, data, retry } = useItems();
  const item = data?.find((d) => d.id === id);
  const card = useCards()[id];
  useEffect(() => {
    if (item) markSeen(item.id);
  }, [item?.id]);

  if (state === 'error') return <Page><TopBar back="/words" title="واژه" /><ErrorState onRetry={retry} /></Page>;
  if (state !== 'ready') return <Page><TopBar back="/words" title="واژه" /><CardListSkeleton rows={2} /></Page>;
  if (!item) {
    return (
      <Page>
        <TopBar back="/words" title="واژه" />
        <EmptyState title="این واژه پیدا نشد." action={<Button as="a" href="#/words" variant="secondary">رفتن به واژه‌ها</Button>} />
      </Page>
    );
  }

  return (
    <Page>
      <TopBar back="/words" title={KIND[item.s].label} />

      <div class="animate-fade-up">
        <WordHero item={item} />
        {card && (
          <p class="mt-3 px-1 text-center text-caption text-muted">
            مرور بعدی: {when(card.d)} ·{' '}
            <button type="button" onClick={() => removeCard(item.id)} class="inline-flex h-9 items-center font-semibold text-muted underline underline-offset-4 hover:text-brand">
              بیرون آوردن از لایتنر
            </button>
          </p>
        )}
        <WordBody item={item} />
      </div>


    </Page>
  );
}
