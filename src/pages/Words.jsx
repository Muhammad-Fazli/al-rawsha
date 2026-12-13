import { useMemo } from 'preact/hooks';
import { Page, TopBar } from '../components/AppShell.jsx';
import { Row, StripCard } from '../components/WordRows.jsx';
import { Bookmark, Layers } from 'lucide-preact';
import { LevelRow, TopicTile } from '../components/WordTiles.jsx';
import { CARD, cx, IconTile, MoreLink, PRESS, SectionHeader, toneAt } from '../components/ui.jsx';
import { countVocab, meta, TOPICS, useItems } from '../lib/data.js';
import { dueIds, LEARNED_BOX, useCards } from '../lib/store.js';
import { useSavedIds } from '../lib/mywords.js';
import { useRecentSections } from '../lib/recent.js';
import { faNum, LEVELS } from '../lib/text.js';
import { phraseArt } from '../lib/phraseArt.js';
import { PHRASE_CATS, phraseCounts } from '../lib/phrases.js';

/** Two equal cards under the header: «کلمات من» and «لایتنر», each with its own icon and tone (same as on Home). */
function QuickCard({ to, title, sub, icon: Icon, tone }) {
  return (
    <a href={to} class={cx(CARD, 'group flex min-h-20 min-w-0 flex-1 items-center gap-3 rounded-2xl p-3.5 hover:border-line-strong', PRESS)}>
      <IconTile tone={tone} class="shrink-0 hover-wiggle-lg">
        <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
      </IconTile>
      <span class="min-w-0">
        <span class="block font-extrabold leading-tight">{title}</span>
        <span class="mt-0.5 block truncate text-caption text-muted">{sub}</span>
      </span>
    </a>
  );
}

// The level lists repeat the words of the topics, so they are hidden for now (set to true to bring them back).
const SHOW_LEVELS = false;

const LEVEL_NUMBERS = Object.keys(LEVELS).map(Number);
/** The hub shows the first topics as tiles; «همه‌ی موضوع‌ها» opens the full list. */
const TOPIC_PREVIEW = 8;

const KIND_LABEL = { level: 'واژه‌آموزی سطحی', topic: 'موضوعی', phrase: 'عبارت‌ها', other: 'بخش‌ها' };

export default function Words() {
  const { data } = useItems();
  const recent = useRecentSections();
  const cards = useCards();
  const due = dueIds().length;
  const savedCount = Object.keys(useSavedIds()).length;
  const counts = useMemo(() => (data ? phraseCounts(data) : null), [data]);
  const perLevel = useMemo(() => (data ? countVocab(data, (d) => d.l) : null), [data]);
  const perTopic = useMemo(() => (data ? countVocab(data, (d) => d.tp) : null), [data]);
  // How many words of each level / topic the learner has taken to the "learned" box.
  const isLearned = (d) => cards[d.id]?.b >= LEARNED_BOX;
  const learnedPerLevel = useMemo(() => data && countVocab(data, (d) => d.l, isLearned), [data, cards]);
  const learnedPerTopic = useMemo(() => data && countVocab(data, (d) => d.tp, isLearned), [data, cards]);

  return (
    <Page>
      <TopBar title="واژه‌آموزی" subtitle={`${faNum(meta.total)} واژه، عبارت و جمله`} />
      <div class="mt-3 flex gap-3">
        <QuickCard to="#/saved" icon={Bookmark} tone="brand" title="کلمات من" sub={savedCount ? `${faNum(savedCount)} کلمه` : 'هنوز خالی است'} />
        <QuickCard to="#/practice/session?deck=due" icon={Layers} tone="accent" title="لایتنر" sub={due ? `${faNum(due)} کلمه برای مرور` : 'مرور روزانه'} />
      </div>

      {recent.length > 0 && (
        <Row id="r-recent" title="اخیراً دیده شده">
          {recent.map((r) => (
            <StripCard key={r.to} to={r.to} title={r.title} sub={KIND_LABEL[r.kind] || KIND_LABEL.other} />
          ))}
        </Row>
      )}

      {SHOW_LEVELS && <section class="mt-8" aria-labelledby="r-levels">
        <SectionHeader id="r-levels" title="واژه‌آموزی سطحی" action={<MoreLink href="#/words/list/levels" />} />
        <div class="grid grid-cols-3 gap-2 sm:gap-3">
          {LEVEL_NUMBERS.map((l) => (
            <LevelRow key={l} to={`#/words/list/level-${l}`} level={l} total={perLevel && (perLevel[l] || 0)} learned={learnedPerLevel?.[l]} />
          ))}
        </div>
      </section>}

      <section class="mt-8" aria-labelledby="r-topics">
        <SectionHeader id="r-topics" title="واژه‌آموزی موضوعی" action={<MoreLink href="#/words/list/topics">همه‌ی {faNum(TOPICS.length)} موضوع</MoreLink>} />
        <div class="grid grid-cols-2 gap-3 md:grid-cols-3">
          {TOPICS.slice(0, TOPIC_PREVIEW).map((tp, i) => (
            <TopicTile key={tp.slug} slug={tp.slug} to={`#/words/topic/${tp.slug}`} title={tp.t} icon={tp.icon} tone={toneAt(i)} total={perTopic && (perTopic[tp.slug] || 0)} learned={learnedPerTopic?.[tp.slug]} />
          ))}
        </div>
      </section>

      {/* Expressions and sentences, by subject — not part of lessons or word lists. */}
      <Row id="r-phrases" title="عبارت‌ها و اصطلاحات" all="#/phrases">
        {PHRASE_CATS.map((c) => {
          const n = counts ? counts[c.slug].idiom + counts[c.slug].sentence : undefined;
          return n === 0 ? null : <StripCard key={c.slug} to={`#/phrases/${c.slug}`} art={phraseArt(c.slug, 'disc')} title={c.t} sub={n !== undefined ? `${faNum(n)} مورد` : undefined} />;
        })}
      </Row>
    </Page>
  );
}
