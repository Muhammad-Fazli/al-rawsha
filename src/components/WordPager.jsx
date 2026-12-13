import { useEffect, useRef, useState } from 'preact/hooks';
import { ChevronLeft } from 'lucide-preact';
import { WordBody } from './word/WordBody.jsx';
import { WordHero } from './word/WordHero.jsx';
import { useKey } from '../hooks/useKey.js';
import { faNum } from '../lib/text.js';

/* ───────────── Pager: one word per screen, moved by swiping (item 6) ─────────────
   A horizontal scroll-snap track — no next/previous buttons. The slider on top follows the scroll and can jump. */

export function WordPager({ items, onLast, onDone, doneLabel = 'رفتن به گفتگو' }) {
  const [i, setI] = useState(0);
  const n = items.length;
  const track = useRef(null);

  const go = (to, smooth = true) => {
    const el = track.current?.children[Math.max(0, Math.min(n - 1, to))];
    el?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', inline: 'center', block: 'nearest' });
  };

  // Which slide is in view: works for RTL, where scrollLeft is negative.
  const onScroll = () => {
    const t = track.current;
    if (!t) return;
    const at = Math.round(Math.abs(t.scrollLeft) / t.clientWidth);
    if (at !== i) setI(Math.max(0, Math.min(n - 1, at)));
  };

  useEffect(() => {
    if (i === n - 1) onLast?.();
  }, [i, n]);

  // When the width changes (window resize, phone rotation) the track keeps its old pixel offset and a card
  // would stop half-way between two words: re-snap to the current word.
  const cur = useRef(0);
  cur.current = i;
  useEffect(() => {
    const t = track.current;
    if (!t || typeof ResizeObserver === 'undefined') return;
    let w = t.clientWidth;
    const ro = new ResizeObserver(() => {
      if (t.clientWidth === w) return;
      w = t.clientWidth;
      t.children[cur.current]?.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
    });
    ro.observe(t);
    return () => ro.disconnect();
  }, []);

  // RTL: the next word sits to the left.
  useKey((e) => {
    if (e.target.closest?.('input,textarea')) return;
    if (e.key === 'ArrowLeft') go(i + 1);
    if (e.key === 'ArrowRight') go(i - 1);
  });

  return (
    <div>
      <div class="mb-3">
        <input
          type="range"
          dir="rtl"
          min="0"
          max={n - 1}
          value={i}
          onInput={(e) => go(+e.currentTarget.value, false)}
          aria-label="واژه‌ی شماره"
          aria-valuetext={`${faNum(i + 1)} از ${faNum(n)}`}
          class="h-2 w-full cursor-pointer accent-secondary"
        />
      </div>

      <div
        ref={track}
        onScroll={onScroll}
        class="no-scrollbar -mx-4 flex snap-x snap-mandatory items-start overflow-x-auto overscroll-x-contain lg:mx-0"
        aria-roledescription="carousel"
        aria-label="واژه‌های درس"
      >
        {items.map((item, k) => (
          <section key={item.id} class="w-full shrink-0 snap-center snap-always px-4 lg:px-0" aria-label={`${faNum(k + 1)} از ${faNum(n)}`}>
            <WordHero item={item} />
            <WordBody item={item} />
            {k === n - 1 && onDone && (
              <a href="#" onClick={(e) => (e.preventDefault(), onDone())} class="mt-6 mb-2 flex items-center justify-center gap-1 font-bold text-brand">
                {doneLabel} <ChevronLeft size={18} aria-hidden="true" />
              </a>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
