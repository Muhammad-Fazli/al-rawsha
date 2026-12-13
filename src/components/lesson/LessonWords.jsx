import { useMemo } from 'preact/hooks';
import { CardListSkeleton, EmptyState, ErrorState } from '../States.jsx';
import { WordPager } from '../WordPager.jsx';
import { useItems } from '../../lib/data.js';
import { lessonItems } from '../../lib/exercises.js';
import { navigate } from '../../lib/router.js';
import { markStep } from '../../lib/store.js';

/** One word per screen (item 6). Reaching the last word counts as «واژگان» done. */
export function LessonWords({ l, h }) {
  const { state, data, retry } = useItems();
  const list = useMemo(() => (data ? lessonItems(data, l, h) : []), [data, l, h]);
  if (state === 'error') return <ErrorState onRetry={retry} />;
  if (state !== 'ready') return <CardListSkeleton rows={1} />;
  if (!list.length) return <EmptyState title="این درس هنوز واژه‌ای ندارد." />;
  return (
    <WordPager
      key={`${l}-${h}`}
      items={list}
      onLast={() => markStep(l, h, 'words')}
      onDone={() => navigate(`/learn/${l}/${h}`, undefined, { replace: true })}
    />
  );
}
