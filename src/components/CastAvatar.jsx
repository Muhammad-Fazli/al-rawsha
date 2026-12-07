import { CAST } from '../lib/cast.js';
import { cx } from './ui.jsx';

/** A small flat-illustration "profile photo" for a dialogue speaker (drawn in SVG, so it works offline and scales). */
export function CastAvatar({ id, size = 'size-10', class: c }) {
  const p = CAST[id] || CAST.stranger;
  const gid = `ca-${id}`;
  const longHair = p.style === 'long';
  if (p.photo)
    return (
      <img
        src={p.photo}
        alt=""
        aria-hidden="true"
        loading="lazy"
        class={cx(size, 'shrink-0 rounded-full object-cover', c)}
        style={{ objectPosition: p.pos || 'center', background: p.bg[1] }}
      />
    );
  return (
    <svg viewBox="0 0 64 64" class={cx(size, 'shrink-0 rounded-full', c)} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color={p.bg[0]} />
          <stop offset="1" stop-color={p.bg[1]} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill={`url(#${gid})`} />
      {longHair && <path d="M17 30c0-13 6-20 15-20s15 7 15 20v22H17z" fill={p.hair} />}
      {p.style === 'bun' && <circle cx="32" cy="11" r="6" fill={p.hair} />}
      <path d="M8 64c0-14 11-21 24-21s24 7 24 21z" fill={p.top} />
      {p.collar && <path d="M26 45l6 9 6-9z" fill="#f8fafc" />}
      <rect x="27" y="36" width="10" height="12" rx="4" fill={p.skin} />
      <ellipse cx="32" cy="28" rx="11" ry="12.5" fill={p.skin} />
      {p.style === 'short' && <path d="M20.5 27c-.5-10 4.5-15 11.5-15s12 5 11.5 15c-2.5-5.500-6.500-7.500-11.500-7.500S23 21.500 20.500 27z" fill={p.hair} />}
      {p.style === 'long' && <path d="M20.500 27c1-9 5.500-12.500 11.500-12.500S42.500 18 43.500 27c-4-3.500-8-5.500-11.500-5.500s-7.500 2-11.500 5.500z" fill={p.hair} />}
      {p.style === 'bun' && <path d="M20.500 27c0-9 5-14 11.500-14s11.500 5 11.500 14c-3-4.500-6.500-6-11.500-6s-8.500 1.500-11.500 6z" fill={p.hair} />}
      {p.style === 'bald' && <path d="M20.700 28c-.3-3 .6-6 2-7.500v9zM43.300 28c.3-3-.6-6-2-7.500v9z" fill={p.hair} />}
      <circle cx="27.500" cy="29" r="1.300" fill="#2b2118" />
      <circle cx="36.500" cy="29" r="1.300" fill="#2b2118" />
      {p.glasses && (
        <g fill="none" stroke="#1f2937" stroke-width="1.200">
          <circle cx="27.500" cy="29" r="3.800" />
          <circle cx="36.500" cy="29" r="3.800" />
          <path d="M31.300 29h1.400" />
        </g>
      )}
      {(p.style === 'bald' || id === 'abu') && <path d="M27 33q5-2.500 10 0q-3 3.200-5 1.500q-2 1.700-5-1.500z" fill={p.hair} />}
      <path d="M28.500 34.500q3.500 3 7 0" fill="none" stroke="#7a3b2e" stroke-width="1.400" stroke-linecap="round" />
    </svg>
  );
}
