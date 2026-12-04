import { useState } from 'preact/hooks';
import { ChevronLeft } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { Chip, LevelBadge, Scroller } from '../components/ui.jsx';
import { meta } from '../lib/data.js';
import { href } from '../lib/router.js';
import { faNum, GRAMMAR_CATS } from '../lib/text.js';

/** Grammar index: short rules grouped by category, each opening the exact lesson section. */
export default function Grammar({ query }) {
  const [cat, setCat] = useState(+query.c || 0);
  const rows = [];
  for (const lv of meta.levels)
    for (const ls of lv.lessons)
      ls.secs.forEach((s, si) => s.k === 'g' && s.g === cat && rows.push({ l: lv.l, h: ls.h, si, t: s.t, lesson: ls.t }));

  const byLevel = [1, 2, 3].map((l) => rows.filter((r) => r.l === l)).filter((g) => g.length);

  return (
    <Page>
      <TopBar back="/learn" title="گرامر" subtitle="قاعده ← مثال ← معنی، در بخش‌های کوتاه" />
      <Scroller label="دسته‌ی گرامر">
        {GRAMMAR_CATS.map((g, i) => (
          <Chip key={i} on={cat === i} onClick={() => setCat(i)}>
            {g}
          </Chip>
        ))}
      </Scroller>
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
