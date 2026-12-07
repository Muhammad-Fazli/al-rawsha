import { useEffect } from 'preact/hooks';
import { BookOpen, ChevronLeft } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { Button, CARD, cx, PRESS } from '../components/ui.jsx';
import { WordBody, WordHero } from '../components/WordPager.jsx';
import { lessonOf, useItems } from '../lib/data.js';
import { href } from '../lib/router.js';
import { removeCard } from '../lib/leitner.js';
import { markSeen } from '../lib/recent.js';
import { useCards } from '../lib/store.js';
import { faNum, KIND, LEVELS, titleLang } from '../lib/text.js';

const rtf = new Intl.RelativeTimeFormat('fa', { numeric: 'auto' });
function when(ts) {
  const d = Math.round((ts - Date.now()) / 86400000);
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

  const lesson = lessonOf(item.l, item.h);
  return (
    <Page>
      <TopBar back="/words" title={KIND[item.s].label} subtitle={`${LEVELS[item.l].short} · درس ${faNum(item.h)}: ${lesson?.t || ''}`} />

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

      {/* Source lesson */}
      {lesson && (
        <a href={href(`/learn/${item.l}/${item.h}`, { tab: 'words' })} class={cx(CARD, 'mt-6 flex items-center gap-3 p-4 hover:border-line-strong', PRESS)}>
          <span class="grid size-11 shrink-0 place-items-center bg-secondary-soft text-secondary rounded-md">
            <BookOpen size={20} aria-hidden="true" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-caption text-muted">از درس {faNum(item.h)} · {LEVELS[item.l].short}</span>
            <span lang={titleLang(lesson.t)} class="block truncate font-bold">{lesson.t}</span>
          </span>
          <ChevronLeft size={20} class="shrink-0 text-muted" aria-hidden="true" />
        </a>
      )}

    </Page>
  );
}
