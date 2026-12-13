import { useEffect, useRef, useState } from 'preact/hooks';
import { useKey } from '../hooks/useKey.js';
import { cardOf, cx, PRESS } from './ui.jsx';

// Round flags. Lebanon and Iraq use the official artwork (public/images/flag-*.png); Jordan and the Emirates are
// minimal SVG until they are implemented.
const SVG_FLAGS = {
  jo: (
    <>
      <rect width="24" height="8" fill="#1b1b1b" />
      <rect y="8" width="24" height="8" fill="#fff" />
      <rect y="16" width="24" height="8" fill="#2f9e5a" />
      <path d="M0 0l13 12L0 24z" fill="#d8262d" />
      <circle cx="4.500" cy="12" r="1.500" fill="#fff" />
    </>
  ),
  ae: (
    <>
      <rect width="24" height="8" fill="#2f9e5a" />
      <rect y="8" width="24" height="8" fill="#fff" />
      <rect y="16" width="24" height="8" fill="#1b1b1b" />
      <rect width="8" height="24" fill="#d8262d" />
    </>
  ),
};
const IMG_FLAGS = new Set(['lb', 'iq']);
const SOON_HINT_MS = 1800; // how long «به‌زودی» stays highlighted after a tap

export function Flag({ k, size = 'size-8' }) {
  if (IMG_FLAGS.has(k))
    return <img src={`/images/flag-${k}.png`} alt="" width="48" height="48" class={cx(size, 'shrink-0 rounded-full object-cover')} />;
  const id = `flag-${k}`;
  return (
    <svg viewBox="0 0 24 24" class={cx(size, 'shrink-0 rounded-full')} aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <circle cx="12" cy="12" r="12" />
        </clipPath>
      </defs>
      <g clip-path={`url(#${id})`}>{SVG_FLAGS[k]}</g>
    </svg>
  );
}

const COUNTRIES = [
  { k: 'lb', t: 'لبنان' },
  { k: 'iq', t: 'عراق' },
  { k: 'jo', t: 'اردن' },
  { k: 'ae', t: 'امارات' },
];

/** Header flag: the current dialect (Lebanon). Tapping it slides open the other countries, which are «coming soon». */
export function CountryMenu() {
  const [open, setOpen] = useState(false);
  const [soon, setSoon] = useState(null);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return;
    const away = (e) => !box.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  useKey((e) => e.key === 'Escape' && setOpen(false), open);
  useEffect(() => {
    if (!soon) return;
    const t = setTimeout(() => setSoon(null), SOON_HINT_MS);
    return () => clearTimeout(t);
  }, [soon]);

  return (
    <div ref={box} class="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="لهجه‌ی کشورها"
        class={cx('group grid size-11 place-items-center rounded-full ring-1 transition hover:ring-line-strong', open ? 'ring-brand' : 'ring-line', PRESS)}
      >
        <span class="transition-transform duration-300 group-hover:rotate-12">
          <Flag k="lb" size="size-10" />
        </span>
      </button>
      {open && (
        <div class={cx(cardOf('rounded-2xl'), 'absolute end-0 top-13 z-30 w-48 origin-top animate-drop overflow-hidden p-1.5 shadow-sm')} role="menu">
          {COUNTRIES.map((c, i) => {
            const current = c.k === 'lb';
            return (
              <button
                key={c.k}
                type="button"
                role="menuitem"
                onClick={() => (current ? setOpen(false) : setSoon(c.k))}
                style={{ animationDelay: `${60 + i * 45}ms` }}
                class={cx('flex h-11 animate-fade-up transition-colors w-full items-center gap-3 rounded-xl px-2.5 text-start', current ? 'bg-brand-soft font-bold text-brand' : 'hover:bg-sunken', PRESS)}
              >
                <Flag k={c.k} size="size-7" />
                <span class="flex-1">{c.t}</span>
                {!current && <span key={soon === c.k ? 'on' : 'off'} class={cx('text-label', soon === c.k ? 'animate-shake font-bold text-accent' : 'text-muted')}>به‌زودی</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
