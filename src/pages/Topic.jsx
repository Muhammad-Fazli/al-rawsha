import { useEffect, useMemo, useState } from 'preact/hooks';
import { Page, TopBar } from '../components/AppShell.jsx';
import { IncrementalList } from '../components/IncrementalList.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { Chip, Scroller } from '../components/ui.jsx';
import { VocabularyCard } from '../components/VocabularyCard.jsx';
import { lessonOf, TOPICS, useItems } from '../lib/data.js';
import { markSectionSeen } from '../lib/recent.js';
import { faNum, KIND, LEVELS, titleLang } from '../lib/text.js';

export default function Topic({ i }) {
  const tp = TOPICS[i];
  const [lesson, setLesson] = useState(-1);
  const [kind, setKind] = useState('all');
  const { state, data, retry } = useItems();

  // Expressions and sentences live in their own section (item 12); topics list words and verbs only.
  // Items tagged `to` («2-9») wait for a later level's lesson; they stay out of today's topic.
  const all = useMemo(() => (data && tp ? data.filter((d) => (d.s === 'word' || d.s === 'verb') && !d.to && tp.L.some(([l, h]) => d.l === l && d.h === h)) : []), [data, i]);
  const list = all.filter((d) => (lesson < 0 || (d.l === tp.L[lesson][0] && d.h === tp.L[lesson][1])) && (kind === 'all' || d.s === kind));

  useEffect(() => {
    if (tp) markSectionSeen({ to: `#/words/topic/${i}`, title: tp.t, kind: 'topic' });
  }, [i]);

  if (!tp) return <EmptyState title="این موضوع پیدا نشد." />;

  return (
    <Page>
      <TopBar back="/words" title={tp.t} subtitle={`${faNum(tp.L.length)} درس · ${faNum(tp.count)} مورد`} />
      <div class="space-y-2">
        <Scroller label="درس">
          <Chip on={lesson < 0} onClick={() => setLesson(-1)}>همه‌ی درس‌ها</Chip>
          {tp.L.map(([l, h], j) => (
            <Chip key={j} on={lesson === j} onClick={() => setLesson(j)}>
              <span lang={titleLang(lessonOf(l, h).t)}>{lessonOf(l, h).t}</span> <span class="opacity-60">({LEVELS[l].name})</span>
            </Chip>
          ))}
        </Scroller>
        <Scroller label="نوع">
          <Chip on={kind === 'all'} onClick={() => setKind('all')}>همه</Chip>
          {['word', 'verb'].map((k) => (
            <Chip key={k} on={kind === k} onClick={() => setKind(k)}>{KIND[k].plural}</Chip>
          ))}
        </Scroller>
      </div>

      <div class="mt-4">
        {state === 'error' && <ErrorState onRetry={retry} />}
        {state === 'loading' && <CardListSkeleton />}
        {state === 'ready' &&
          (list.length ? (
            <>
              <p class="mb-3 text-caption text-muted">{faNum(list.length)} مورد</p>
              <IncrementalList items={list} resetKey={`${lesson}|${kind}`} render={(d) => <VocabularyCard key={d.id} item={d} />} />
            </>
          ) : (
            <EmptyState title="در این فیلتر موردی نیست." text="نوع یا درس دیگری را انتخاب کن." />
          ))}
      </div>
    </Page>
  );
}
