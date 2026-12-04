import { Bookmark, ChevronDown, ChevronLeft, CircleCheckBig, Layers, RotateCcw } from 'lucide-preact';
import { ArchPattern } from '../components/Brand.jsx';
import { Page, TopBar } from '../components/AppShell.jsx';
import { toast } from '../components/Toast.jsx';
import { Button, CARD, cx, PRESS, SectionHeader, TONE_SOFT } from '../components/ui.jsx';
import { meta } from '../lib/data.js';
import { href } from '../lib/router.js';
import { requireLogin } from '../lib/intent.js';
import { addCards } from '../lib/leitner.js';
import { dueIds, LEARNED_BOX, nextDueAt, personalLocked, useCards } from '../lib/store.js';
import { useSavedIds } from '../lib/mywords.js';
import { faNum, LEVELS } from '../lib/text.js';

const rtf = new Intl.RelativeTimeFormat('fa', { numeric: 'auto' });
function fromNow(ts) {
  const m = Math.round((ts - Date.now()) / 60000);
  if (m < 60) return rtf.format(Math.max(1, m), 'minute');
  const h = Math.round(m / 60);
  if (h < 24) return rtf.format(h, 'hour');
  return rtf.format(Math.round(h / 24), 'day');
}

/** "How does Leitner work?" — kept out of the way; the learner only needs "how many today". */
function HowItWorks({ cards }) {
  const counts = [1, 2, 3, 4, 5].map((b) => Object.values(cards).filter((c) => c.b === b).length);
  const max = Math.max(1, ...counts);
  return (
    <details class={cx(CARD, 'group mt-6')}>
      <summary class="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 font-bold [&::-webkit-details-marker]:hidden">
        <span class="flex-1">لایتنر چطور کار می‌کند؟</span>
        <ChevronDown size={20} class="text-muted transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div class="border-t border-line px-4 pt-3 pb-4">
        <p class="text-body text-muted">
          هر واژه‌ای که «بلدم» بزنی یک خانه جلو می‌رود و دیرتر برمی‌گردد (۱، ۳، ۷ و ۱۶ روز بعد). اگر بلد نبودی، به خانه‌ی اول برمی‌گردد. از خانه‌ی {faNum(LEARNED_BOX)} به بعد، واژه «یادگرفته» حساب می‌شود.
        </p>
        <div class="mt-4 grid grid-cols-5 items-end gap-2" role="list">
          {counts.map((n, i) => (
            <div key={i} role="listitem" class="flex flex-col items-center gap-1" aria-label={`خانه‌ی ${faNum(i + 1)}: ${faNum(n)} کلمه`}>
              <span class="text-caption font-bold">{faNum(n)}</span>
              <div class="flex h-16 w-full items-end bg-sunken rounded-sm">
                {/* height is data-driven: the one allowed inline style */}
                <div class={cx('w-full rounded-sm transition-[height] duration-300', i + 1 >= LEARNED_BOX ? 'bg-secondary' : 'bg-accent')} style={{ height: `${Math.max(4, (n / max) * 100)}%` }} />
              </div>
              <span class="text-label text-muted">خانه {faNum(i + 1)}</span>
            </div>
          ))}
        </div>
      </div>
    </details>
  );
}

function DeckRow({ to, icon: Icon, tone, title, sub }) {
  return (
    <a href={to} class={cx(CARD, 'flex min-h-16 items-center gap-3 p-3 hover:border-line-strong', PRESS)}>
      <span class={cx('grid size-11 shrink-0 place-items-center rounded-md', TONE_SOFT[tone])}>
        <Icon size={20} />
      </span>
      <span class="min-w-0 flex-1">
        <span class="block font-bold">{title}</span>
        <span class="block text-caption text-muted">{sub}</span>
      </span>
      <ChevronLeft size={20} class="text-muted" aria-hidden="true" />
    </a>
  );
}

/** The one question that matters: how many words do I review today? */
function TodayHero({ cards, savedIds }) {
  const due = dueIds().length;
  const inBox = Object.keys(cards).length;
  const savedOutside = Object.keys(savedIds).filter((id) => !cards[id]);
  const next = nextDueAt();
  const minutes = Math.max(1, Math.round((Math.min(due, 20) * 8) / 60));

  let label, title, text, cta;
  if (personalLocked()) {
    label = 'لایتنر';
    title = 'کارت‌هایت را با ورود نگه دار';
    text = 'وارد شو تا واژه‌ها در لایتنر بمانند و هر روز همان‌هایی که وقت مرورشان است برگردند.';
    cta = <Button variant="onHero" size="lg" class="mt-5 w-full sm:w-auto" onClick={() => requireLogin({ type: 'goto', reason: 'برای مرور با لایتنر وارد شو.' })}>ورود</Button>;
  } else if (due) {
    label = 'مرور امروز';
    title = `${faNum(due)} کلمه آماده مرور`;
    text = due > 20 ? `هر دور ۲۰ کلمه است؛ حدود ${faNum(minutes)} دقیقه.` : `حدود ${faNum(minutes)} دقیقه وقت می‌گیرد.`;
    cta = <Button as="a" href={href('/practice/session', { deck: 'due' })} variant="onHero" size="lg" class="mt-5 w-full sm:w-auto"><Layers size={20} aria-hidden="true" /> شروع مرور</Button>;
  } else if (inBox) {
    label = 'مرور امروز';
    title = 'امروز همه را مرور کردی';
    text = next ? `مرور بعدی ${fromNow(next)}. تا آن موقع می‌توانی واژه‌ی تازه اضافه کنی.` : 'واژه‌ی تازه اضافه کن تا مرور بعدی آماده شود.';
    cta = <Button as="a" href="#/words" variant="onHero" size="lg" class="mt-5 w-full sm:w-auto">پیدا کردن واژه‌ی تازه</Button>;
  } else {
    label = 'لایتنر';
    title = 'لایتنر تو هنوز خالی است';
    text = savedOutside.length
      ? `${faNum(savedOutside.length)} کلمه در «کلمات من» داری؛ بفرستشان به لایتنر تا مرورشان شروع شود.`
      : 'واژه‌هایی که می‌خواهی یاد بگیری را این‌جا بیاور. یا با واژه‌های سطح ۱ شروع کن.';
    cta = savedOutside.length ? (
      <Button
        variant="onHero"
        size="lg"
        class="mt-5 w-full sm:w-auto"
        onClick={() => {
          const n = addCards(savedOutside);
          toast({ text: `${faNum(n)} کلمه به لایتنر اضافه شد` });
        }}
      >
        <Layers size={20} aria-hidden="true" /> افزودن کلمات من به لایتنر
      </Button>
    ) : (
      <Button as="a" href={href('/practice/session', { deck: 'level', l: 1 })} variant="onHero" size="lg" class="mt-5 w-full sm:w-auto">
        شروع با واژه‌های سطح ۱
      </Button>
    );
  }

  return (
    <section class="relative overflow-hidden bg-hero p-5 text-hero-ink rounded-2xl shadow-md" aria-labelledby="today">
      <ArchPattern class="pointer-events-none absolute inset-y-0 end-0 h-full w-1/2 text-white/10" />
      <div class="relative">
        <p class="text-caption font-bold text-hero-muted">{label}</p>
        <h2 id="today" class="mt-1 flex items-center gap-2 text-h1 font-black">
          {!due && inBox > 0 && <CircleCheckBig size={26} aria-hidden="true" />}
          {title}
        </h2>
        <p class="mt-1 text-body text-hero-muted">{text}</p>
        {cta}
      </div>
    </section>
  );
}

export default function Practice() {
  const cards = useCards();
  const savedIds = useSavedIds();
  const saved = Object.keys(savedIds).length;
  const inBox = Object.keys(cards).length;
  const learned = Object.values(cards).filter((c) => c.b >= LEARNED_BOX).length;

  return (
    <Page>
      <TopBar title="تمرین" subtitle="مرور روزانه با لایتنر" />

      <TodayHero cards={cards} savedIds={savedIds} />

      {inBox > 0 && (
        <dl class={cx(CARD, 'mt-4 grid grid-cols-3 divide-x divide-x-reverse divide-line py-3 text-center')}>
          {[
            [inBox, 'در حال تمرین'],
            [dueIds().length, 'آماده‌ی مرور'],
            [learned, 'یادگرفته'],
          ].map(([n, t]) => (
            <div key={t} class="flex flex-col-reverse">
              <dt class="text-caption text-muted">{t}</dt>
              <dd class="text-h3 font-black">{faNum(n)}</dd>
            </div>
          ))}
        </dl>
      )}

      <section class="mt-8" aria-labelledby="decks">
        <SectionHeader id="decks" title="تمرین آزاد با فلش‌کارت" eyebrow="هر کارتی که تمرین کنی، خودش وارد لایتنر می‌شود" />
        <div class="space-y-3">
          <DeckRow to="#/practice/session?deck=saved" icon={Bookmark} tone="brand" title="کلمات من" sub={saved ? `${faNum(saved)} کلمه` : 'اول چند واژه به کلمات من اضافه کن'} />
          {[1, 2, 3].map((l) => (
            <DeckRow
              key={l}
              to={href('/practice/session', { deck: 'level', l })}
              icon={Layers}
              tone={LEVELS[l].tone}
              title={`واژه‌های ${LEVELS[l].short}: ${LEVELS[l].name}`}
              sub={`${faNum(meta.levels[l - 1].lessons.reduce((a, x) => a + x.count - x.counts.sentence, 0))} کارت`}
            />
          ))}
          <DeckRow to="#/learn" icon={RotateCcw} tone="neutral" title="فلش‌کارت یک درس خاص" sub="از پایین صفحه‌ی هر درس" />
        </div>
      </section>

      <HowItWorks cards={cards} />
    </Page>
  );
}
