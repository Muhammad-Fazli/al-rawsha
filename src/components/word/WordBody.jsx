import { useMemo } from 'preact/hooks';
import { SpeakButton } from '../SpeakButton.jsx';
import { CARD, cx } from '../ui.jsx';
import { loadLevel, useAsync } from '../../lib/data.js';
import { norm } from '../../lib/text.js';

/** Strip a leading "speaker:" label from dialogue-sourced examples. */
const bare = (s) => s.replace(/^[^:：]{1,20}[:：]\s*/, '');

/** Find a Persian translation for each example in the same lesson's dialogues (when the course has one). */
function useTranslations(item) {
  // Items outside the lessons (no `h`) have no dialogues to search.
  const { data } = useAsync(() => (item?.h ? loadLevel(item.l) : Promise.resolve(null)), [item?.id]);
  return useMemo(() => {
    if (!item) return {};
    const lines = (data?.[item.h - 1]?.secs || []).filter((s) => s.k === 'd').flatMap((s) => s.lines);
    const out = {};
    for (const e of lines.length ? item.e : []) {
      const ne = norm(bare(e));
      if (ne.length < 4) continue;
      const hit = lines.find((ln) => {
        const na = norm(ln.ar);
        return na === ne || na.includes(ne) || (na.length > 8 && ne.includes(na));
      });
      if (hit) out[e] = hit.fa;
    }
    // Translations written with the item (`ef`, parallel to `e`) take precedence.
    item.ef?.forEach((fa, i) => fa && (out[item.e[i]] = fa));
    return out;
  }, [data, item?.id]);
}

/** Examples (with Persian when found), then synonyms / antonyms — each only when the data has them. */
export function WordBody({ item }) {
  const fa = useTranslations(item);
  const syn = item.syn || [];
  const ant = item.ant || [];
  return (
    <div class="mt-4 space-y-4">
      {item.e?.length > 0 && (
        <section aria-labelledby={`ex-${item.id}`} class={cx(CARD, 'p-4')}>
          <h3 id={`ex-${item.id}`} class="eyebrow mb-2">مثال</h3>
          <ul class="divide-y divide-line">
            {item.e.map((ex, i) => (
              <li key={i} class="flex items-center gap-3 py-3 first:pt-1 last:pb-1">
                <div class="min-w-0 flex-1">
                  <p lang="ar" dir="rtl" class="text-body-lg leading-relaxed">{ex}</p>
                  {fa[ex] && <p class="mt-1 text-body text-muted">{fa[ex]}</p>}
                </div>
                <SpeakButton text={bare(ex)} size="sm" />
              </li>
            ))}
          </ul>
        </section>
      )}
      {(syn.length > 0 || ant.length > 0) && (
        <section class={cx(CARD, 'grid gap-4 p-4', syn.length && ant.length && 'sm:grid-cols-2')}>
          {[['مترادف', syn, 'bg-secondary-soft text-secondary'], ['متضاد', ant, 'bg-accent-soft text-accent']]
            .filter(([, list]) => list.length)
            .map(([title, list, tone]) => (
              <div key={title}>
                <h3 class="eyebrow mb-2">{title}</h3>
                <div class="flex flex-wrap gap-2">
                  {list.map((w) => (
                    <span key={w} lang="ar" dir="rtl" class={cx('rounded-full px-3 py-1 text-body', tone)}>{w}</span>
                  ))}
                </div>
              </div>
            ))}
        </section>
      )}
    </div>
  );
}
