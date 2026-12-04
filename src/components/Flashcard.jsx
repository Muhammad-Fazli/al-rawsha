import { useRef } from 'preact/hooks';
import { SpeakButton } from './SpeakButton.jsx';
import { cx } from './ui.jsx';

/**
 * Big, tappable flashcard. Tap / Space / Enter = flip.
 * Swipe right = "know", swipe left = "review" — but buttons are always available too.
 */
export function Flashcard({ item, flipped, onFlip, onSwipe }) {
  const start = useRef(null);
  const onPointerDown = (e) => (start.current = { x: e.clientX, y: e.clientY });
  const onPointerUp = (e) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) onSwipe?.(dx > 0 ? 'know' : 'review');
    else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) onFlip();
  };

  const face = 'flip-face absolute inset-0 flex flex-col items-center justify-center p-6 text-center border border-line bg-surface rounded-2xl shadow-md';
  return (
    <div class="flip-scene">
      <div
        role="button"
        tabIndex={0}
        aria-label={flipped ? `معنی: ${item.m}. برای برگرداندن بزن.` : 'برای دیدن معنی بزن'}
        aria-pressed={flipped ? 'true' : 'false'}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            onFlip();
          }
        }}
        data-flipped={flipped ? 'true' : 'false'}
        class="flip-card relative h-80 w-full touch-pan-y select-none sm:h-96"
      >
        <div class={face}>
          <p lang="ar" class={cx('font-bold', item.a.length > 28 ? 'text-ar-lg' : 'text-ar-xl')}>{item.a}</p>
          <div class="mt-5" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
            <SpeakButton text={item.a} size="lg" />
          </div>
          <p class="absolute inset-x-0 bottom-5 text-caption text-muted">برای دیدن معنی بزن</p>
        </div>
        <div class={cx(face, 'flip-back')}>
          <p lang="ar" class="text-ar-lg font-bold">{item.a}</p>
          <p class="mt-1 text-h2 font-black text-secondary">{item.m}</p>
          {item.e[0] && (
            <div class="mt-5 w-full max-w-md text-start">
              <p class="mb-1 text-caption font-semibold text-muted">در جمله</p>
              <p lang="ar" class="border-s-2 border-secondary bg-sunken px-3 py-2 text-ar-sm rounded-sm">{item.e[0]}</p>
            </div>
          )}
          <div class="mt-4" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
            <SpeakButton text={item.a} />
          </div>
        </div>
      </div>
    </div>
  );
}
