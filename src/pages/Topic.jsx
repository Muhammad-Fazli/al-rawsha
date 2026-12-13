import { useEffect, useMemo } from 'preact/hooks';
import { ChevronLeft } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { IncrementalList } from '../components/IncrementalList.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { VocabularyCard } from '../components/VocabularyCard.jsx';
import { CARD, cx, IconTile, PRESS, ProgressBar, toneAt } from '../components/ui.jsx';
import { formsByHead, isHeadword, isVocab, OTHER_SUB, topicBySlug, useItems } from '../lib/data.js';
import { markSectionSeen } from '../lib/recent.js';
import { LEARNED_BOX, useCards } from '../lib/store.js';
import { faNum } from '../lib/text.js';

// The key of a sub-topic in the word data (`st`); the «سایر» group has the empty key and the URL segment `other`.
const keyOf = (s) => (s.slug === OTHER_SUB.slug ? '' : s.slug);
const segOf = (s) => s.slug || 'other';

/**
 * One vocabulary topic: a card per sub-topic (like the lesson levels), and inside a sub-topic its words.
 * Route: #/words/topic/<topic>          → the cards
 *        #/words/topic/<topic>/<sub>    → the words of that sub-topic
 */
export default function Topic({ slug, sub }) {
  const tp = topicBySlug(slug);
  const { state, data, retry } = useItems();
  const cards = useCards();

  const all = useMemo(() => (data && tp ? data.filter((d) => isVocab(d) && d.tp === tp.slug) : []), [data, slug]);
  const subs = useMemo(() => [...(tp?.subs || []), OTHER_SUB], [slug]);
  // Words per sub-topic, counted and grouped once; a word with an unknown sub-topic falls into «سایر».
  const byKey = useMemo(() => {
    const out = Object.fromEntries(subs.map((s) => [keyOf(s), []]));
    for (const d of all) if (isHeadword(d)) (out[d.st || ''] || out['']).push(d);
    return out;
  }, [all, subs]);
  const heads = useMemo(() => all.filter(isHeadword).length, [all]);
  const shown = subs.filter((s) => byKey[keyOf(s)]?.length);
  const current = sub !== undefined ? subs.find((s) => segOf(s) === sub) : undefined;

  useEffect(() => {
    if (tp && !current) markSectionSeen({ to: `#/words/topic/${slug}`, title: tp.t, kind: 'topic' });
  }, [slug, sub]);

  if (!tp) return <EmptyState title="این موضوع پیدا نشد." />;

  if (current) {
    const list = byKey[keyOf(current)] || [];
    const forms = formsByHead(all);
    return (
      <Page>
        <TopBar back={`/words/topic/${slug}`} title={current.t} subtitle={state === 'ready' ? `${faNum(list.length)} واژه · ${tp.t}` : undefined} />
        {state === 'error' && <ErrorState onRetry={retry} />}
        {state === 'loading' && <CardListSkeleton />}
        {state === 'ready' &&
          (list.length ? (
            <IncrementalList items={list} resetKey={keyOf(current)} render={(d) => <VocabularyCard key={d.id} item={d} forms={forms[d.id]} />} />
          ) : (
            <EmptyState title="هنوز واژه‌ای اینجا نیست." />
          ))}
      </Page>
    );
  }

  return (
    <Page>
      <TopBar back="/words" title={tp.t} subtitle={state === 'ready' ? `${faNum(heads)} واژه · ${faNum(shown.length)} دسته` : undefined} />
      {state === 'error' && <ErrorState onRetry={retry} />}
      {state === 'loading' && <CardListSkeleton />}
      {state === 'ready' &&
        (shown.length ? (
          <div class="mt-3 grid gap-3">
            {shown.map((s, i) => {
              const list = byKey[keyOf(s)];
              const learned = list.filter((d) => cards[d.id]?.b >= LEARNED_BOX).length;
              const tone = toneAt(i);
              return (
                <a
                  key={segOf(s)}
                  href={`#/words/topic/${slug}/${segOf(s)}`}
                  aria-label={`${s.t} — ${faNum(list.length)} واژه`}
                  class={cx(CARD, 'group flex items-center gap-3 rounded-2xl p-4 hover:-translate-y-0.5 hover:border-line-strong', PRESS)}
                >
                  <IconTile tone={tone} size="size-12" radius="rounded-2xl" class="shrink-0 text-h3 font-black">
                    {faNum(i + 1)}
                  </IconTile>
                  <span class="min-w-0 flex-1">
                    <span class="block text-body-lg font-extrabold leading-snug">{s.t}</span>
                    <span class="mt-1 flex items-center justify-between text-caption text-muted">
                      <span>{faNum(list.length)} واژه</span>
                      {learned > 0 && <span class="font-bold">{`${faNum(Math.round((learned / list.length) * 100))}٪ یاد گرفتی`}</span>}
                    </span>
                    <span class="mt-2 block">
                      <ProgressBar value={learned} max={list.length} tone={tone} label={`پیشرفت ${s.t}`} />
                    </span>
                  </span>
                  <ChevronLeft size={22} class="shrink-0 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        ) : (
          <EmptyState title="هنوز واژه‌ای اینجا نیست." />
        ))}
    </Page>
  );
}
