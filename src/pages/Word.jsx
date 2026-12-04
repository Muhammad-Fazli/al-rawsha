import { useEffect, useMemo } from 'preact/hooks';
import { BookOpen, ChevronLeft, MessageSquareQuote } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { SpeakButton } from '../components/SpeakButton.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { Badge, Button, CARD, cx, LevelBadge, PRESS, SectionHeader } from '../components/ui.jsx';
import { WordActions } from '../components/WordActions.jsx';
import { lessonOf, loadLevel, useAsync, useItems } from '../lib/data.js';
import { href } from '../lib/router.js';
import { removeCard } from '../lib/leitner.js';
import { markSeen } from '../lib/recent.js';
import { useCards } from '../lib/store.js';
import { faNum, KIND, LEVELS, norm } from '../lib/text.js';

const rtf = new Intl.RelativeTimeFormat('fa', { numeric: 'auto' });
function when(ts) {
  const d = Math.round((ts - Date.now()) / 86400000);
  if (ts <= Date.now()) return 'امروز';
  if (d < 1) return 'امروز، کمی بعد';
  return rtf.format(d, 'day');
}

/** Strip a leading "speaker:" label from dialogue-sourced examples. */
const bare = (s) => s.replace(/^[^:：]{1,20}[:：]\s*/, '');

/** Find a Persian translation for an example in the same lesson's dialogues (when the course has one). */
function useTranslations(item) {
  const { data } = useAsync(() => (item ? loadLevel(item.l) : Promise.resolve(null)), [item?.id]);
  return useMemo(() => {
    if (!data || !item) return {};
    const lines = (data[item.h - 1]?.secs || []).filter((s) => s.k === 'd').flatMap((s) => s.lines);
    const out = {};
    for (const e of item.e) {
      const ne = norm(bare(e));
      if (ne.length < 4) continue;
      const hit = lines.find((ln) => {
        const na = norm(ln.ar);
        return na === ne || na.includes(ne) || (na.length > 8 && ne.includes(na));
      });
      if (hit) out[e] = hit.fa;
    }
    return out;
  }, [data, item?.id]);
}

function Related({ item, items }) {
  const list = items.filter((d) => d.l === item.l && d.h === item.h && d.id !== item.id && d.s === 'word' && d.e.length).slice(0, 8);
  if (!list.length) return null;
  return (
    <section class="mt-8" aria-labelledby="rel">
      <SectionHeader id="rel" title="واژه‌های همین درس" />
      <div class="flex flex-wrap gap-2">
        {list.map((d) => (
          <a key={d.id} href={href(`/word/${d.id}`)} class={cx('flex h-11 items-center gap-2 border border-line bg-surface px-3 rounded-full hover:border-line-strong', PRESS)}>
            <span lang="ar" class="text-ar-sm font-bold">{d.a}</span>
            <span class="text-caption text-muted">{d.m}</span>
          </a>
        ))}
      </div>
    </section>
  );
}

export default function Word({ id }) {
  const { state, data, retry } = useItems();
  const item = data?.find((d) => d.id === id);
  const card = useCards()[id];
  const fa = useTranslations(item);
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

      {/* Word */}
      <section class={cx(CARD, 'px-5 pt-6 pb-5 text-center animate-fade-up')} aria-labelledby="hw">
        <div class="flex justify-center gap-1.5">
          <LevelBadge l={item.l} />
          {item.s !== 'word' && <Badge>{KIND[item.s].label}</Badge>}
        </div>
        <h1 id="hw" lang="ar" dir="rtl" class={cx('mt-4 font-bold', item.a.length > 24 ? 'text-ar-lg' : 'text-ar-xl')}>
          {item.a}
        </h1>
        <div class="mt-3 flex justify-center">
          <SpeakButton text={item.a} size="lg" />
        </div>
        <p class="mt-4 text-h2 font-black">{item.m}</p>
        {(item.pl || item.p) && (
          <div class="mt-3 flex flex-wrap justify-center gap-1.5">
            {item.pl && <Badge>{item.pl}</Badge>}
            {item.p && <Badge tone="secondary">حرف جر: {item.p}</Badge>}
          </div>
        )}
      </section>

      {/* The two learning actions + a one-line explanation of how they differ */}
      <WordActions item={item} class="mt-4" />
      <p class="mt-2 px-1 text-caption text-muted">
        {card ? (
          <>
            مرور بعدی: {when(card.d)} ·{' '}
            <button type="button" onClick={() => removeCard(item.id)} class="inline-flex h-9 items-center font-semibold text-muted underline underline-offset-4 hover:text-brand">
              بیرون آوردن از لایتنر
            </button>
          </>
        ) : (
          '«کلمات من» فهرست علاقه‌مندی‌های توست؛ «لایتنر» یعنی این واژه را هر روز مرور کنی تا در حافظه بماند.'
        )}
      </p>

      {/* In a sentence */}
      <section class="mt-7" aria-labelledby="ex">
        <SectionHeader id="ex" title="در جمله" eyebrow="ببین در لبنانی واقعی چطور به کار می‌رود" />
        {item.e.length ? (
          <ul class="space-y-2">
            {item.e.map((e, i) => (
              <li key={i} class={cx(CARD, 'flex items-start gap-3 p-4')}>
                <div class="min-w-0 flex-1">
                  <p lang="ar" dir="rtl" class="text-ar">{e}</p>
                  {fa[e] && <p class="mt-1 text-body text-muted">{fa[e]}</p>}
                </div>
                <SpeakButton text={bare(e)} size="sm" />
              </li>
            ))}
          </ul>
        ) : (
          <div class="flex items-start gap-3 border border-dashed border-line-strong p-4 text-muted rounded-lg">
            <MessageSquareQuote size={20} class="mt-1 shrink-0" aria-hidden="true" />
            <p>برای این مورد هنوز جمله‌ی نمونه‌ای ثبت نشده. می‌توانی آن را در متن درس ببینی.</p>
          </div>
        )}
      </section>

      {/* Source lesson */}
      {lesson && (
        <a href={href(`/learn/${item.l}/${item.h}`, { tab: 'words' })} class={cx(CARD, 'mt-6 flex items-center gap-3 p-4 hover:border-line-strong', PRESS)}>
          <span class="grid size-11 shrink-0 place-items-center bg-secondary-soft text-secondary rounded-md">
            <BookOpen size={20} aria-hidden="true" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-caption text-muted">از درس {faNum(item.h)} · {LEVELS[item.l].short}</span>
            <span class="block truncate font-bold">{lesson.t}</span>
          </span>
          <ChevronLeft size={20} class="shrink-0 text-muted" aria-hidden="true" />
        </a>
      )}

      <Related item={item} items={data} />
    </Page>
  );
}
