import { useMemo } from 'preact/hooks';
import { Bookmark, Layers } from 'lucide-preact';
import { topicIcon } from '../components/topicIcons.js';
import { Page, TopBar } from '../components/AppShell.jsx';
import { CategoryCard, Row, RowSkeleton, WordCard } from '../components/WordRows.jsx';
import { CARD, cx, PRESS, TONE_SOFT } from '../components/ui.jsx';
import { meta, TOPICS, useItems, vocabCount } from '../lib/data.js';
import { href } from '../lib/router.js';
import { dueIds, useCards } from '../lib/store.js';
import { useSavedIds } from '../lib/mywords.js';
import { useRecentIds } from '../lib/recent.js';
import { faNum, LEVELS } from '../lib/text.js';
import { PhraseCatGrid } from './Phrases.jsx';

/** Two small cards under the header: «کلمات من» and «لایتنر». */
function QuickCard({ to, icon: Icon, title, sub, tone }) {
  return (
    <a href={to} class={cx(CARD, 'flex min-w-0 flex-1 items-center gap-3 p-3 hover:border-line-strong', PRESS)}>
      <span class={cx('grid size-10 shrink-0 place-items-center rounded-md', TONE_SOFT[tone])}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <span class="min-w-0">
        <span class="block font-bold">{title}</span>
        <span class="block truncate text-caption text-muted">{sub}</span>
      </span>
    </a>
  );
}

const PREVIEW = 12;

export default function Words() {
  const { state, data } = useItems();
  const recent = useRecentIds();
  useCards();
  const due = dueIds().length;
  const savedCount = Object.keys(useSavedIds()).length;
  const byId = useMemo(() => (data ? Object.fromEntries(data.map((d) => [d.id, d])) : {}), [data]);
  const ready = state === 'ready';

  const recentItems = recent.map((id) => byId[id]).filter(Boolean).slice(0, PREVIEW);
  const TOP_TOPICS = TOPICS.map((tp, i) => ({ ...tp, i })).sort((x, y) => y.count - x.count).slice(0, 6);

  return (
    <Page>
      <TopBar title="واژه‌آموزی" subtitle={`${faNum(meta.total)} واژه، عبارت و جمله`} />
      <div class="mt-3 flex gap-3">
        <QuickCard to="#/saved" icon={Bookmark} tone="brand" title="کلمات من" sub={savedCount ? `${faNum(savedCount)} کلمه` : 'هنوز خالی است'} />
        <QuickCard to="#/practice" icon={Layers} tone="secondary" title="لایتنر" sub={due ? `${faNum(due)} کلمه برای مرور` : 'مرور روزانه'} />
      </div>

      {/* Shown only once the learner has opened a word. */}
      {(!ready || recentItems.length > 0) && (
        <Row id="r-recent" title="اخیراً دیده شده" all={ready ? '#/words/list/recent' : null}>
          {!ready ? <RowSkeleton /> : recentItems.map((d) => <WordCard key={d.id} d={d} />)}
        </Row>
      )}

      <Row id="r-top" title="پرکاربردترین‌ها" all="#/words/list/topics">
        {TOP_TOPICS.map((tp) => (
          <CategoryCard key={tp.i} to={`#/words/topic/${tp.i}`} icon={topicIcon(tp.icon)} photo={tp.photo} title={tp.t} sub={`${faNum(tp.count)} مورد`} />
        ))}
      </Row>

      <Row id="r-levels" title="واژه‌آموزی سطحی" all="#/words/list/levels">
        {[1, 2, 3].map((l) => (
          <CategoryCard key={l} to={`#/words/list/level-${l}`} title={`سطح ${LEVELS[l].name}`} sub={`${faNum(meta.levels[l - 1].lessons.reduce((a, x) => a + vocabCount(x), 0))} واژه`} />
        ))}
      </Row>

      <Row id="r-topics" title="واژه‌آموزی موضوعی" all="#/words/list/topics">
        {TOPICS.map((tp, i) => (
          <CategoryCard key={i} to={`#/words/topic/${i}`} icon={topicIcon(tp.icon)} title={tp.t} sub={`${faNum(tp.count)} مورد`} />
        ))}
      </Row>

      {/* Expressions and sentences, by subject (item 12) — not part of lessons or word lists. */}
      <section aria-labelledby="r-phrases" class="mt-8">
        <div class="mb-3 flex items-baseline justify-between">
          <h2 id="r-phrases" class="text-h3 font-black">عبارت‌ها و اصطلاحات</h2>
        </div>
        <PhraseCatGrid items={data} />
      </section>
    </Page>
  );
}
