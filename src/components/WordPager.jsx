import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Layers, CircleCheck, Volume2 } from 'lucide-preact';
import { ArchPattern } from './Brand.jsx';
import { SpeakButton } from './SpeakButton.jsx';
import { addWordToLeitner, toggleMyWord } from './WordActions.jsx';
import { Button, CARD, cx, PRESS } from './ui.jsx';
import { loadLevel, useAsync } from '../lib/data.js';
import { useSavedIds } from '../lib/mywords.js';
import { useSpeech } from '../lib/speech.js';
import { useCards } from '../lib/store.js';
import { faNum, KIND, norm } from '../lib/text.js';

/* ───────────── Word hero: olive gradient whose bottom edge is a Lebanese triple arcade ─────────────
   The three action buttons stand inside the three arches (the middle one, taller, holds pronunciation).
   Shared by the lesson word pager and the word detail page (item 7). */

// Fixed-size arcade so the buttons always sit in the arches: 300 × 76, centres at 70 / 150 / 230.
const ARCH = (x, r, h) => `M${x - r} 76V${76 - h + r}A${r} ${r} 0 0 1 ${x + r} ${76 - h + r}V76Z`;
const ARCADE = [ARCH(70, 30, 58), ARCH(150, 38, 74), ARCH(230, 30, 58)].join('');

function RoundAction({ label, pressed, onClick, children, big }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed === undefined ? undefined : pressed ? 'true' : 'false'}
      onClick={onClick}
      class={cx(
        'grid place-items-center rounded-full bg-surface text-secondary shadow-sm ring-1 ring-line transition hover:brightness-95',
        big ? 'size-15' : 'size-12',
        pressed && 'bg-secondary text-canvas ring-secondary',
        PRESS,
      )}
    >
      {children}
    </button>
  );
}

function SpeakAction({ text }) {
  const { speak, stop, speaking } = useSpeech();
  const on = speaking === text;
  return (
    <RoundAction big label={on ? 'توقف تلفظ' : 'پخش تلفظ'} pressed={on} onClick={() => (on ? stop() : speak(text))}>
      <Volume2 size={26} aria-hidden="true" />
    </RoundAction>
  );
}

export function WordHero({ item }) {
  const saved = !!useSavedIds()[item.id];
  const leit = !!useCards()[item.id];
  return (
    <section class="relative -mx-4 overflow-hidden bg-linear-to-b from-[#6f8048] to-[#8e9c62] text-white lg:mx-0 lg:rounded-t-2xl">
      <ArchPattern class="pointer-events-none absolute inset-0 size-full text-white opacity-[0.07]" />
      <div class="relative flex flex-col items-center px-6 pt-7 pb-24 text-center">
        <span class="rounded-full bg-white/15 px-3 py-0.5 text-caption font-bold">{KIND[item.s]?.label}</span>
        <p lang="ar" dir="rtl" class="mt-3 text-[2.6rem] leading-tight font-bold break-words">{item.a}</p>
        <p class="mt-2 text-h3 font-bold text-white/95">{item.m}</p>
        {(item.pl || item.p) && <p class="mt-1 text-caption text-white/80">{item.pl || item.p}</p>}
      </div>
      {/* the arcade: canvas-coloured openings cut into the bottom of the olive block */}
      <div class="absolute inset-x-0 bottom-0 mx-auto h-[76px] w-[300px]">
        <svg viewBox="0 0 300 76" width="300" height="76" class="absolute inset-0" aria-hidden="true">
          <path d={ARCADE} fill="var(--color-canvas)" />
        </svg>
        <div class="absolute top-[34px] left-[70px] -translate-x-1/2">
          <RoundAction label={leit ? 'در لایتنر است' : 'افزودن به لایتنر'} pressed={leit} onClick={() => !leit && addWordToLeitner(item)}>
            {leit ? <CircleCheck size={22} aria-hidden="true" /> : <Layers size={22} aria-hidden="true" />}
          </RoundAction>
        </div>
        <div class="absolute top-[14px] left-[150px] -translate-x-1/2">
          <SpeakAction text={item.a} />
        </div>
        <div class="absolute top-[34px] left-[230px] -translate-x-1/2">
          <RoundAction label={saved ? 'حذف از کلمات من' : 'افزودن به کلمات من'} pressed={saved} onClick={() => toggleMyWord(item)}>
            {saved ? <BookmarkCheck size={22} aria-hidden="true" /> : <Bookmark size={22} aria-hidden="true" />}
          </RoundAction>
        </div>
      </div>
    </section>
  );
}

/** Strip a leading "speaker:" label from dialogue-sourced examples. */
export const bare = (s) => s.replace(/^[^:：]{1,20}[:：]\s*/, '');

/** Find a Persian translation for each example in the same lesson's dialogues (when the course has one). */
export function useTranslations(item) {
  const { data } = useAsync(() => (item ? loadLevel(item.l) : Promise.resolve(null)), [item?.id]);
  return useMemo(() => {
    if (!data || !item) return {};
    const lines = (data[item.h - 1]?.secs || []).filter((s) => s.k === 'd').flatMap((s) => s.lines);
    const out = {};
    for (const e of item.e) {
      const ne = norm(bare(e));
      if (ne.length < 4) continue;
      const hit = lines.find((ln) => {
        const na = norm(ln.ar);
        return na === ne || na.includes(ne) || (na.length > 8 && ne.includes(na));
      });
      if (hit) out[e] = hit.fa;
    }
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
          <h3 id={`ex-${item.id}`} class="mb-2 text-caption font-bold text-muted">مثال</h3>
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
                <h3 class="mb-2 text-caption font-bold text-muted">{title}</h3>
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

/* ───────────── Pager: one word per screen (item 6) ───────────── */

export function WordPager({ items, onLast, onDone }) {
  const [i, setI] = useState(0);
  const n = items.length;
  const item = items[Math.min(i, n - 1)];
  const go = (to) => setI(Math.max(0, Math.min(n - 1, to)));
  const touch = useRef(null);

  useEffect(() => {
    if (i === n - 1) onLast?.();
    scrollTo({ top: 0, behavior: 'smooth' });
  }, [i, n]);

  // RTL: the next word comes from the left, so ArrowLeft / a swipe to the right moves forward.
  useEffect(() => {
    const on = (e) => {
      if (e.target.closest?.('input,textarea')) return;
      if (e.key === 'ArrowLeft') go(i + 1);
      if (e.key === 'ArrowRight') go(i - 1);
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  });

  const onTouchStart = (e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY });
  const onTouchEnd = (e) => {
    const s = touch.current;
    touch.current = null;
    if (!s) return;
    const dx = e.changedTouches[0].clientX - s.x;
    const dy = e.changedTouches[0].clientY - s.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx > 0 ? i + 1 : i - 1);
  };

  const last = i === n - 1;
  return (
    <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div class="mb-3 flex items-center gap-3">
        <span class="w-6 text-center text-caption font-bold text-muted">{faNum(1)}</span>
        <input
          type="range"
          dir="rtl"
          min="0"
          max={n - 1}
          value={i}
          onInput={(e) => go(+e.currentTarget.value)}
          aria-label="واژه‌ی شماره"
          aria-valuetext={`${faNum(i + 1)} از ${faNum(n)}`}
          class="h-2 flex-1 cursor-pointer accent-secondary"
        />
        <span class="w-6 text-center text-caption font-bold text-muted">{faNum(n)}</span>
      </div>
      <p class="mb-2 text-center text-caption font-semibold text-muted" aria-live="polite">
        واژه‌ی {faNum(i + 1)} از {faNum(n)}
      </p>

      <div key={item.id} class="animate-fade-in">
        <WordHero item={item} />
        <WordBody item={item} />
      </div>

      <nav aria-label="جابه‌جایی بین واژه‌ها" class="pb-safe sticky bottom-0 z-10 -mx-4 mt-6 grid grid-cols-2 gap-2 bg-canvas/90 px-4 py-3 backdrop-blur-md lg:mx-0 lg:px-0">
        <Button variant="secondary" size="lg" disabled={i === 0} onClick={() => go(i - 1)}>
          <ChevronRight size={20} aria-hidden="true" /> قبلی
        </Button>
        {last ? (
          <Button size="lg" onClick={onDone}>
            رفتن به گفتگو <ChevronLeft size={20} aria-hidden="true" />
          </Button>
        ) : (
          <Button size="lg" onClick={() => go(i + 1)}>
            بعدی <ChevronLeft size={20} aria-hidden="true" />
          </Button>
        )}
      </nav>
    </div>
  );
}
