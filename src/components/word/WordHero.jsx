import { Bookmark, BookmarkCheck, CircleCheck, Layers, Volume2 } from 'lucide-preact';
import { ArchPattern } from '../Brand.jsx';
import { addWordToLeitner, toggleMyWord } from '../WordActions.jsx';
import { cx, PRESS } from '../ui.jsx';
import { useSavedIds } from '../../lib/mywords.js';
import { roleOf } from '../../lib/roles.js';
import { useSpeech } from '../../lib/speech.js';
import { useCards } from '../../lib/store.js';

/* ───────────── Word hero: olive gradient whose bottom edge is a Lebanese triple arcade ─────────────
   The three action buttons stand inside the three arches (the middle one, taller, holds pronunciation).
   Shared by the lesson word pager and the word detail page (item 7). */

// Fixed-size arcade (w-75 × h-19 = 300 × 76 px) with arch centres at 70 / 150 / 230. The three buttons are laid out
// by flex (side buttons 48 px, middle 60 px, 26 px apart), which puts their centres at the same three points.
const ARCADE_W = 300;
const ARCADE_H = 76;
const ARCH = (x, r, h) => `M${x - r} ${ARCADE_H}V${ARCADE_H - h + r}A${r} ${r} 0 0 1 ${x + r} ${ARCADE_H - h + r}V${ARCADE_H}Z`;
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
    <section class="relative -mx-4 overflow-hidden bg-linear-to-b from-word-hero-from to-word-hero-to text-white lg:mx-0 lg:rounded-t-2xl">
      <ArchPattern class="pointer-events-none absolute inset-0 size-full text-white opacity-[0.07]" />
      <div class="relative flex flex-col items-center px-6 pt-7 pb-24 text-center">
        <span class="rounded-full bg-white/15 px-3 py-0.5 text-caption font-bold">{roleOf(item)}</span>
        <p lang="ar" dir="rtl" class="mt-3 text-ar-word font-bold break-words">{item.a}</p>
        <p class="mt-2 text-h3 font-bold text-white/95">{item.m}</p>
        {(item.pl || item.p) && <p class="mt-1 text-caption text-white/80">{item.pl || item.p}</p>}
      </div>
      {/* the arcade: canvas-coloured openings cut into the bottom of the olive block */}
      <div class="absolute inset-x-0 bottom-0 mx-auto h-19 w-75">
        <svg viewBox={`0 0 ${ARCADE_W} ${ARCADE_H}`} width={ARCADE_W} height={ARCADE_H} class="absolute inset-0" aria-hidden="true">
          <path d={ARCADE} fill="var(--color-canvas)" />
        </svg>
        {/* The row keeps the physical order (left → right) in RTL; the side buttons sit lower than the middle one, as the arches do. */}
        <div dir="ltr" class="relative flex items-start justify-center gap-6.5 pt-3.5">
          <div class="mt-5">
            <RoundAction label={leit ? 'در لایتنر است' : 'افزودن به لایتنر'} pressed={leit} onClick={() => !leit && addWordToLeitner(item)}>
              {leit ? <CircleCheck size={22} aria-hidden="true" /> : <Layers size={22} aria-hidden="true" />}
            </RoundAction>
          </div>
          <SpeakAction text={item.a} />
          <div class="mt-5">
            <RoundAction label={saved ? 'حذف از کلمات من' : 'افزودن به کلمات من'} pressed={saved} onClick={() => toggleMyWord(item)}>
              {saved ? <BookmarkCheck size={22} aria-hidden="true" /> : <Bookmark size={22} aria-hidden="true" />}
            </RoundAction>
          </div>
        </div>
      </div>
    </section>
  );
}
