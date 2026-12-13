// Small, reusable primitives.
// Each component type has ONE fixed utility set (design-system consistency);
// class order: Layout → Box → Typography → Visual → Interactive → Responsive.
import { ChevronLeft } from 'lucide-preact';
import { useModal } from '../hooks/useModal.js';
import { LEVELS } from '../lib/text.js';

export const cx = (...a) => a.filter(Boolean).join(' ');

/** Shared press feedback — subtle, 150ms. */
export const PRESS = 'transition duration-150 ease-out active:scale-98';

/** Standard card surface. */
export const CARD = 'border border-line bg-surface rounded-xl shadow-xs';
/** The same surface with another radius, and (unlike CARD) without the shadow unless asked for. */
export const cardOf = (radius = 'rounded-xl', shadow = false) => cx('border border-line bg-surface', radius, shadow && 'shadow-xs');

// Buttons: round, tall, and they sit on a solid "step" (see --shadow-step-* in tokens.css).
// Pressing sinks the button onto its step. Flat variants (soft, ghost) have no step, so they only sink slightly.
const BTN_BASE = 'inline-flex items-center justify-center gap-2 font-bold whitespace-nowrap select-none transition duration-150 ease-soft active:translate-y-0.5 active:shadow-none disabled:pointer-events-none disabled:opacity-50';
const BTN_SIZE = {
  sm: 'h-10 px-4 text-caption rounded-xl',
  md: 'h-12 px-5 text-body rounded-xl',
  lg: 'h-14 px-7 text-body-lg rounded-2xl',
};
const BTN_VARIANT = {
  primary: 'bg-brand text-on-brand shadow-step-brand hover:bg-brand-strong',
  secondary: 'border border-line-strong bg-surface text-ink shadow-step-line hover:bg-sunken/50',
  soft: 'bg-brand-soft text-brand hover:brightness-95',
  ghost: 'text-ink hover:bg-sunken',
  onHero: 'bg-white text-on-hero-btn shadow-step-dark hover:bg-white/90',
  danger: 'bg-danger text-canvas shadow-step-dark hover:brightness-95',
};

export function Button({ as: Tag = 'button', variant = 'primary', size = 'md', class: c, children, ...rest }) {
  return (
    <Tag class={cx(BTN_BASE, BTN_SIZE[size], BTN_VARIANT[variant], c)} {...(Tag === 'button' ? { type: 'button' } : {})} {...rest}>
      {children}
    </Tag>
  );
}

/** 44×44 touch target icon button; `label` is required for screen readers. */
export function IconButton({ label, as: Tag = 'button', class: c, children, ...rest }) {
  return (
    <Tag
      aria-label={label}
      title={label}
      class={cx('inline-grid size-11 shrink-0 place-items-center text-ink rounded-md hover:bg-sunken', PRESS, c)}
      {...(Tag === 'button' ? { type: 'button' } : {})}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function Chip({ on, class: c, children, ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={on ? 'true' : 'false'}
      class={cx(
        'h-10 shrink-0 px-4 text-caption font-bold border rounded-full',
        on ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink',
        PRESS,
        c,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export const TONE_SOFT = {
  secondary: 'bg-secondary-soft text-secondary',
  accent: 'bg-accent-soft text-accent',
  brand: 'bg-brand-soft text-brand',
  gold: 'bg-gold-soft text-gold',
  neutral: 'bg-sunken text-muted',
};
/** Lists of tinted items (topic tiles, grammar chapters) take these tones in turn, so neighbours never share a colour. */
const TONE_CYCLE = ['secondary', 'brand', 'accent'];
export const toneAt = (i) => TONE_CYCLE[i % TONE_CYCLE.length];

export const TONE_TEXT = { secondary: 'text-secondary', accent: 'text-accent', brand: 'text-brand', gold: 'text-gold' };
export const TONE_BG = { secondary: 'bg-secondary', accent: 'bg-accent', brand: 'bg-brand', gold: 'bg-gold' };

/** Icon on a soft tinted square/circle. `tone` is a TONE_SOFT key or a class string; size and radius are per use. */
export function IconTile({ tone = 'neutral', size = 'size-11', radius = 'rounded-xl', class: c, children }) {
  return <span class={cx('grid place-items-center', size, radius, TONE_SOFT[tone] ?? tone, c)}>{children}</span>;
}

export function Badge({ tone = 'neutral', class: c, children }) {
  return <span class={cx('inline-flex h-6 items-center gap-1 px-2 text-caption font-semibold rounded-sm', TONE_SOFT[tone], c)}>{children}</span>;
}

export function LevelBadge({ l, class: c }) {
  return (
    <Badge tone={LEVELS[l].tone} class={c}>
      {LEVELS[l].short} · {LEVELS[l].name}
    </Badge>
  );
}

/** Fills from left to right (a progress line reads like a number line, also in RTL). The width is a runtime value: the one inline style. */
export function ProgressBar({ value, max = 1, tone = 'brand', label, class: c, track = 'bg-sunken' }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label} dir="ltr" class={cx('h-1.5 w-full overflow-hidden rounded-full', track, c)}>
      <div class={cx('h-full rounded-full transition-[width] duration-300 ease-out', TONE_BG[tone] || tone)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function SectionHeader({ title, eyebrow, action, id }) {
  return (
    <div class="mb-3 flex items-end justify-between gap-3">
      <div>
        {eyebrow && <p class="eyebrow">{eyebrow}</p>}
        <h2 id={id} class="text-h3 font-extrabold">
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ class: c }) {
  return <div aria-hidden="true" class={cx('animate-pulse bg-sunken rounded-md', c)} />;
}

/** Horizontal scroller that keeps chips reachable at 320px without wrapping. */
export function Scroller({ class: c, children, label }) {
  return (
    <div role="group" aria-label={label} class={cx('no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1', c)}>
      {children}
    </div>
  );
}

/** Text link styled as a quiet action ("همه ›"). */
export function MoreLink({ href, children = 'همه' }) {
  return (
    <a href={href} class="inline-flex h-9 items-center gap-0.5 px-2 text-caption font-bold text-brand rounded-md hover:bg-brand-soft">
      {children}
      <ChevronLeft size={16} aria-hidden="true" />
    </a>
  );
}

/**
 * Modal bottom sheet (a centred dialog from `sm` up): backdrop, panel, Esc to close, focus and scroll lock.
 * `class` styles the panel (background, padding, layout); `focus` is the selector of the control to focus first.
 */
export function Sheet({ onClose, labelledBy, focus, class: c, children }) {
  const box = useModal(onClose, focus);
  return (
    <div class="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
      <div class="absolute inset-0 bg-ink/40 animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div ref={box} class={cx('pb-safe relative w-full max-w-md rounded-t-2xl shadow-md animate-sheet-up sm:rounded-2xl', c)}>
        {children}
      </div>
    </div>
  );
}
