import { ChevronLeft } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { Row } from '../components/WordRows.jsx';
import { CARD, cx, LevelBadge, PRESS } from '../components/ui.jsx';
import { meta } from '../lib/data.js';
import { href } from '../lib/router.js';
import { faNum, GRAMMAR_CATS } from '../lib/text.js';

// Which categories the page shows (indexes into GRAMMAR_CATS). Product decision for now: only «ضمایر» (the first).
// Add 1, 2, 3 here to bring زمان‌ها، افعال، اسامی back — nothing else needs to change.
const SHOWN = [0];
const PREVIEW = 12;

const rowsOf = (cat) => {
  const rows = [];
  for (const lv of meta.levels)
    for (const ls of lv.lessons)
      ls.secs.forEach((s, si) => s.k === 'g' && s.g === cat && rows.push({ l: lv.l, h: ls.h, si, t: s.t, lesson: ls.t }));
  return rows;
};

/** Hub: one heading + one scrolling row per category, «همه» opens that category's full list. */
function GrammarHub() {
  return (
    <Page>
      <TopBar back="/learn" title="گرامر" subtitle="قاعده ← مثال ← معنی، در بخش‌های کوتاه" />
      {SHOWN.map((c) => {
        const rows = rowsOf(c);
        return (
          <Row key={c} id={`g${c}`} title={GRAMMAR_CATS[c]} all={`#/grammar?c=${c}`}>
            {rows.slice(0, PREVIEW).map((r) => (
              <a key={`${r.l}-${r.h}-${r.si}`} href={href(`/learn/${r.l}/${r.h}`, { s: r.si })} class={cx(CARD, 'flex h-20 w-44 shrink-0 flex-col justify-center gap-1 px-4 hover:border-line-strong', PRESS)}>
                <span class="line-clamp-2 font-bold leading-snug">{r.t}</span>
                <span class="truncate text-caption text-muted">درس {faNum(r.h)}</span>
              </a>
            ))}
          </Row>
        );
      })}
    </Page>
  );
}

/** Grammar index: short rules grouped by category, each opening the exact lesson section. */
export default function Grammar({ query }) {
  if (query.c === undefined) return <GrammarHub />;
  const cat = SHOWN.includes(+query.c) ? +query.c : SHOWN[0];
  const rows = rowsOf(cat);

  const byLevel = [1, 2, 3].map((l) => rows.filter((r) => r.l === l)).filter((g) => g.length);

  return (
    <Page>
      <TopBar back="/grammar" title={GRAMMAR_CATS[cat]} subtitle="قاعده ← مثال ← معنی، در بخش‌های کوتاه" />
      <p class="mt-3 mb-4 text-caption text-muted">
        {faNum(rows.length)} نکته در «{GRAMMAR_CATS[cat]}»
      </p>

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
                      <span class="block truncate text-caption text-muted">
                        درس {faNum(r.h)}: {r.lesson}
                      </span>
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
