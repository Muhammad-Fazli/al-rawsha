import { useMemo, useState } from 'preact/hooks';
import { IncrementalList } from './IncrementalList.jsx';
import { EmptyState } from './States.jsx';
import { Chip, Scroller } from './ui.jsx';
import { VocabularyCard } from './VocabularyCard.jsx';
import { formsByHead, isHeadword } from '../lib/data.js';
import { faNum } from '../lib/text.js';

/**
 * A long word list cut into small sections the learner picks one at a time (a topic's sub-topics, a level's
 * topics), so nobody faces hundreds of words at once. Repeats and verb forms show under their head word.
 *
 * @param {object[]} items   the items of this page (all vocabulary of the topic / level; filtered here)
 * @param {{key: string, t: string}[]} groups  the sections, in order
 * @param {(d: object) => string} groupOf  which section a word belongs to (unknown keys go to the last group)
 */
export function VocabSections({ items, groups, groupOf, label }) {
  const forms = useMemo(() => formsByHead(items), [items]);
  const byGroup = useMemo(() => {
    const out = Object.fromEntries(groups.map((g) => [g.key, []]));
    const fallback = groups[groups.length - 1].key;
    for (const d of items) if (isHeadword(d)) (out[groupOf(d)] || out[fallback]).push(d);
    return out;
  }, [items, groups]);
  const shown = groups.filter((g) => byGroup[g.key].length);
  const [pick, setPick] = useState(null);
  const current = shown.find((g) => g.key === pick) || shown[0];

  if (!current) return <EmptyState title="هنوز واژه‌ای اینجا نیست." />;
  const list = byGroup[current.key];

  return (
    <>
      <Scroller label={label}>
        {shown.map((g) => (
          <Chip key={g.key} on={g.key === current.key} onClick={() => setPick(g.key)}>
            {g.t} <span class="ms-1 font-normal opacity-70">{faNum(byGroup[g.key].length)}</span>
          </Chip>
        ))}
      </Scroller>
      <h2 class="mb-3 mt-5 flex items-baseline justify-between text-h3 font-extrabold">
        {current.t} <span class="text-caption font-semibold text-muted">{faNum(list.length)} واژه</span>
      </h2>
      <IncrementalList items={list} resetKey={current.key} render={(d) => <VocabularyCard key={d.id} item={d} forms={forms[d.id]} />} />
    </>
  );
}
