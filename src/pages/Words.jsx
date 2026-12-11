import { useMemo } from 'preact/hooks';
import { Page, TopBar } from '../components/AppShell.jsx';
import { Row, StripCard } from '../components/WordRows.jsx';
import { CARD, cx, PRESS } from '../components/ui.jsx';
import { countVocab, meta, TOPICS, useItems } from '../lib/data.js';
import { dueIds, useCards } from '../lib/store.js';
import { useSavedIds } from '../lib/mywords.js';
import { useRecentSections } from '../lib/recent.js';
import { faNum, LEVELS } from '../lib/text.js';
import { PHRASE_CATS, phraseCounts } from '../lib/phrases.js';

/** Two equal text cards under the header: «کلمات من» and «لایتنر». */
function QuickCard({ to, title, sub }) {
  return (
    <a href={to} class={cx(CARD, 'flex min-h-20 min-w-0 flex-1 flex-col justify-center gap-0.5 rounded-2xl p-4 hover:border-line-strong', PRESS)}>
      <span class="block text-body-lg font-extrabold">{title}</span>
      <span class="block truncate text-caption text-muted">{sub}</span>
    </a>
  );
}

const KIND_LABEL = { level: 'واژه‌آموزی سطحی', topic: 'موضوعی', phrase: 'عبارت‌ها', other: 'بخش‌ها' };

export default function Words() {
  const { data } = useItems();
  const recent = useRecentSections();
  useCards();
  const due = dueIds().length;
  const savedCount = Object.keys(useSavedIds()).length;
  const counts = useMemo(() => (data ? phraseCounts(data) : null), [data]);
  const perLevel = useMemo(() => (data ? countVocab(data, (d) => d.l) : null), [data]);
  const perTopic = useMemo(() => (data ? countVocab(data, (d) => d.tp) : null), [data]);

  return (
    <Page>
      <TopBar title="واژه‌آموزی" subtitle={`${faNum(meta.total)} واژه، عبارت و جمله`} />
      <div class="mt-3 flex gap-3">
        <QuickCard to="#/saved" title="کلمات من" sub={savedCount ? `${faNum(savedCount)} کلمه` : 'هنوز خالی است'} />
        <QuickCard to="#/practice/session?deck=due" title="لایتنر" sub={due ? `${faNum(due)} کلمه برای مرور` : 'مرور روزانه'} />
      </div>

      {recent.length > 0 && (
        <Row id="r-recent" title="اخیراً دیده شده">
          {recent.map((r) => (
            <StripCard key={r.to} to={r.to} title={r.title} sub={KIND_LABEL[r.kind] || KIND_LABEL.other} />
          ))}
        </Row>
      )}

      <Row id="r-levels" title="واژه‌آموزی سطحی" all="#/words/list/levels">
        {[1, 2, 3].map((l) => (
          <StripCard key={l} to={`#/words/list/level-${l}`} title={`سطح ${LEVELS[l].name}`} sub={perLevel ? `${faNum(perLevel[l] || 0)} واژه` : undefined} />
        ))}
      </Row>

      <Row id="r-topics" title="واژه‌آموزی موضوعی" all="#/words/list/topics">
        {TOPICS.map((tp) => (
          <StripCard key={tp.slug} to={`#/words/topic/${tp.slug}`} title={tp.t} sub={perTopic ? `${faNum(perTopic[tp.slug] || 0)} مورد` : undefined} />
        ))}
      </Row>

      {/* Expressions and sentences, by subject — not part of lessons or word lists. */}
      <Row id="r-phrases" title="عبارت‌ها و اصطلاحات" all="#/phrases">
        {PHRASE_CATS.map((c) => {
          const n = counts ? counts[c.slug].idiom + counts[c.slug].sentence : undefined;
          return n === 0 ? null : <StripCard key={c.slug} to={`#/phrases/${c.slug}`} title={c.t} sub={n !== undefined ? `${faNum(n)} مورد` : undefined} />;
        })}
      </Row>
    </Page>
  );
}
