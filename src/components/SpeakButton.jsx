import { Volume2, VolumeX } from 'lucide-preact';
import { useSpeech } from '../lib/speech.js';
import { cx, PRESS } from './ui.jsx';

/** Pronounce Arabic text with the device's speech engine. Shows an honest disabled state if no Arabic voice exists. */
export function SpeakButton({ text, size = 'md', class: c }) {
  const { available, ready, speak, stop, speaking, has } = useSpeech();
  const on = speaking === text;
  const dim = size === 'lg' ? 'size-14' : size === 'sm' ? 'size-10' : 'size-11';
  if (ready && !available && !has(text)) {
    return (
      <span
        class={cx('inline-grid shrink-0 place-items-center rounded-full text-muted/60', dim, c)}
        title="صدای عربی روی این دستگاه نصب نیست"
        aria-label="تلفظ در دسترس نیست"
        role="img"
      >
        <VolumeX size={size === 'lg' ? 24 : 18} />
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-label={on ? 'توقف تلفظ' : 'پخش تلفظ'}
      aria-pressed={on}
      onClick={(e) => {
        e.stopPropagation();
        on ? stop() : speak(text);
      }}
      class={cx(
        'inline-grid shrink-0 place-items-center rounded-full',
        on ? 'bg-brand text-on-brand ring-4 ring-brand-soft' : 'bg-brand-soft text-brand hover:brightness-95',
        dim,
        PRESS,
        c,
      )}
    >
      <Volume2 size={size === 'lg' ? 24 : 18} />
    </button>
  );
}
