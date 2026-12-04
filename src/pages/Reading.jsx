import { BookHeadphones, ChevronLeft, FileText, ListMusic, MessagesSquare } from 'lucide-preact';
import { ArchPattern } from '../components/Brand.jsx';
import { Page, TopBar } from '../components/AppShell.jsx';
import { EmptyState } from '../components/States.jsx';
import { Badge, CARD, cx, LevelBadge, PRESS, TONE_SOFT } from '../components/ui.jsx';
import { meta } from '../lib/data.js';
import { href } from '../lib/router.js';
import { faNum } from '../lib/text.js';

const KINDS = {
  d: { t: 'مکالمه', s: 'گفتگوهای واقعی با ترجمه', icon: MessagesSquare, tone: 'secondary', ready: true },
  p: { t: 'داستان و متن', s: 'متن‌های کوتاه و بلند', icon: FileText, tone: 'accent', ready: true },
  b: { t: 'کتاب صوتی', s: 'کتاب‌های صوتی لبنانی', icon: BookHeadphones, tone: 'brand', ready: false },
  m: { t: 'موسیقی', s: 'آهنگ و ترانه با متن', icon: ListMusic, tone: 'neutral', ready: false },
};

function rowsOf(k) {
  const rows = [];
  for (const lv of meta.levels)
    for (const ls of lv.lessons) ls.secs.forEach((s, si) => s.k === k && rows.push({ l: lv.l, h: ls.h, si, t: s.t, lesson: ls.t }));
  return rows;
}

function Hub() {
  return (
    <>
      <section class="relative mb-6 overflow-hidden bg-secondary p-5 text-canvas rounded-2xl">
        <ArchPattern class="pointer-events-none absolute inset-y-0 end-0 h-full w-1/2 opacity-15" />
        <p class="relative text-caption font-bold opacity-80">گوش و چشم را عادت بده</p>
        <p class="relative mt-1 max-w-xs text-h3 font-black">هر روز یک گفتگوی کوتاه بخوان و بلند تکرارش کن.</p>
      </section>
      <div class="grid grid-cols-2 gap-3">
        {Object.entries(KINDS).map(([k, c]) => (
          <a key={k} href={`#/reading/${k}`} class={cx(CARD, 'flex flex-col gap-3 p-4 hover:border-line-strong', PRESS)}>
            <span class={cx('grid size-11 place-items-center rounded-md', TONE_SOFT[c.tone])}>
              <c.icon size={22} />
            </span>
            <span>
              <span class="block font-extrabold">{c.t}</span>
              <span class="block text-caption text-muted">{c.ready ? `${faNum(rowsOf(k).length)} مورد` : 'به‌زودی'}</span>
            </span>
          </a>
        ))}
      </div>
    </>
  );
}

export default function Reading({ kind }) {
  const c = KINDS[kind];
  if (!c) {
    return (
      <Page>
        <TopBar back="/learn" title="خواندن و شنیدن" subtitle="مکالمه، داستان، کتاب و موسیقی" />
        <Hub />
      </Page>
    );
  }
  const rows = c.ready ? rowsOf(kind) : [];
  return (
    <Page>
      <TopBar back="/reading" title={c.t} subtitle={c.s} />
      {!c.ready ? (
        <EmptyState icon={c.icon} title={`${c.t} هنوز محتوایی ندارد.`} text="این بخش برای فایل‌های صوتی آماده است؛ به محض اضافه شدن محتوا، این‌جا نمایش داده می‌شود." />
      ) : (
        [1, 2, 3].map((l) => {
          const g = rows.filter((r) => r.l === l);
          if (!g.length) return null;
          return (
            <section key={l} class="mb-6" aria-label={`سطح ${l}`}>
              <div class="mb-2 flex items-center justify-between">
                <LevelBadge l={l} />
                <Badge>{faNum(g.length)} مورد</Badge>
              </div>
              <ul class="divide-y divide-line overflow-hidden border border-line bg-surface rounded-lg">
                {g.map((r) => (
                  <li key={`${r.h}-${r.si}`}>
                    <a href={href(`/learn/${r.l}/${r.h}`, { s: r.si })} class="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-sunken/60">
                      <span class="min-w-0 flex-1">
                        <span class="block font-bold leading-snug">{r.t}</span>
                        <span class="block truncate text-caption text-muted">درس {faNum(r.h)}: {r.lesson}</span>
                      </span>
                      <ChevronLeft size={20} class="shrink-0 text-muted" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </Page>
  );
}
