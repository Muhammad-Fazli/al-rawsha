import { useEffect, useMemo } from 'preact/hooks';
import { Page, TopBar } from '../components/AppShell.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { VocabSections } from '../components/VocabSections.jsx';
import { isHeadword, isVocab, OTHER_SUB, topicBySlug, useItems } from '../lib/data.js';
import { markSectionSeen } from '../lib/recent.js';
import { faNum } from '../lib/text.js';

/** One vocabulary topic, cut into its sub-topics (D-53). */
export default function Topic({ slug }) {
  const tp = topicBySlug(slug);
  const { state, data, retry } = useItems();

  // Topics list words and verbs only (expressions and sentences have their own section).
  const all = useMemo(() => (data && tp ? data.filter((d) => isVocab(d) && d.tp === tp.slug) : []), [data, slug]);
  const groups = useMemo(() => [...(tp?.subs || []), OTHER_SUB].map((s) => ({ key: s.slug, t: s.t })), [slug]);
  const heads = all.filter(isHeadword).length;

  useEffect(() => {
    if (tp) markSectionSeen({ to: `#/words/topic/${slug}`, title: tp.t, kind: 'topic' });
  }, [slug]);

  if (!tp) return <EmptyState title="این موضوع پیدا نشد." />;

  return (
    <Page>
      <TopBar back="/words" title={tp.t} subtitle={state === 'ready' ? `${faNum(heads)} واژه` : undefined} />
      {state === 'error' && <ErrorState onRetry={retry} />}
      {state === 'loading' && <CardListSkeleton />}
      {state === 'ready' && <VocabSections items={all} groups={groups} groupOf={(d) => d.st || ''} label="بخش‌های موضوع" />}
    </Page>
  );
}
