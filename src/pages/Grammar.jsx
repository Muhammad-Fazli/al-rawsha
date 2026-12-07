import { ChevronLeft, Lock } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { EmptyState } from '../components/States.jsx';
import { CARD, cx, LevelBadge, PRESS } from '../components/ui.jsx';
import { PAYWALL_ENABLED } from '../lib/access.js';
import { meta } from '../lib/data.js';
import { href } from '../lib/router.js';
import { faNum, GRAMMAR_CATS } from '../lib/text.js';

// Only the first chapter (ضمایر) is open for everyone. The other chapters show a lock and lead to the purchase page.
const OPEN = 0;
// While the paywall is off (src/lib/access.js) every chapter is open.
const isOpen = (c) => !PAYWALL_ENABLED || c === OPEN;

const rowsOf = (cat) => {
  const rows = [];
  for (const lv of meta.levels)
    for (const ls of lv.lessons)
      ls.secs.forEach((s, si) => s.k === 'g' && s.g === cat && rows.push({ l: lv.l, h: ls.h, si, t: s.t, lesson: ls.t }));
  return rows;
};

const countOf = (c) => rowsOf(c).length;

/** Grammar index: every chapter listed; the open one lists its short rules, the others go to purchase. */
export default function Grammar({ query }) {
  if (query.c === undefined) return <GrammarIndex />;
  const cat = +query.c;
  if (!isOpen(cat) && GRAMMAR_CATS[cat]) return <Page><TopBar back="/grammar" title={GRAMMAR_CATS[cat]} /><Locked /></Page>;
  return <Chapter cat={GRAMMAR_CATS[cat] ? cat : OPEN} />;
}

function GrammarIndex() {
  const chapters = GRAMMAR_CATS.map((name, c) => ({ c, name, n: countOf(c) })).filter((x) => x.n > 0);
  return (
    <Page>
      <TopBar back="/learn" title="گرامر" subtitle="قاعده ← مثال ← معنی، در بخش‌های کوتاه" />
      <ul class="mt-2 divide-y divide-line overflow-hidden border border-line bg-surface rounded-lg">
        {chapters.map((x) => {
          const open = isOpen(x.c);
          return (
            <li key={x.c}>
              <a href={open ? href('/grammar', { c: x.c }) : '#/buy'} class={cx('flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-sunken/60', PRESS)}>
                <span class="min-w-0 flex-1">
                  <span class="block font-bold">{x.name}</span>
                  <span class="block text-caption text-muted">{open ? `${faNum(x.n)} نکته` : 'در اشتراک'}</span>
                </span>
                {open ? <ChevronLeft size={20} class="text-muted" aria-hidden="true" /> : <Lock size={18} class="text-muted" aria-label="قفل" />}
              </a>
            </li>
          );
        })}
      </ul>
    </Page>
  );
}

function Locked() {
  return (
    <EmptyState
      title="این فصل در اشتراک است."
      action={<a href="#/buy" class={cx(CARD, 'px-4 py-2 font-bold text-brand', PRESS)}>دیدن اشتراک‌ها</a>}
    />
  );
}

function Chapter({ cat }) {
  const rows = rowsOf(cat);
  const byLevel = [1, 2, 3].map((l) => rows.filter((r) => r.l === l)).filter((g) => g.length);
  return (
    <Page>
      <TopBar back="/grammar" title={GRAMMAR_CATS[cat]} subtitle="قاعده ← مثال ← معنی، در بخش‌های کوتاه" />
      <p class="mt-3 mb-4 text-caption text-muted">{faNum(rows.length)} نکته در «{GRAMMAR_CATS[cat]}»</p>
      <div class="space-y-6">
        {byLevel.map((group) => (
          <section key={group[0].l} aria-label={`سطح ${group[0].l}`}>
            <LevelBadge l={group[0].l} class="mb-2" />
            <ul class="divide-y divide-line overflow-hidden border border-line bg-surface rounded-lg">
              {group.map((r) => (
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
        ))}
      </div>
    </Page>
  );
}
