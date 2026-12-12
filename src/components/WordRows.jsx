import { ChevronLeft } from 'lucide-preact';
import { CARD, cx, MoreLink, PRESS, SectionHeader } from './ui.jsx';

/** A titled horizontal strip: title at the start, optional «همه», cards scrolling sideways (RTL: first card at the right edge). */
export function Row({ id, title, all, children }) {
  return (
    <section class="mt-8" aria-labelledby={id}>
      <SectionHeader id={id} title={title} action={all && <MoreLink href={all} />} />
      <div role="group" aria-label={title} class="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 py-1">
        {children}
      </div>
    </section>
  );
}

/** Card for a strip: title (2 lines max) over a muted caption; `art` is an optional small round picture above the title. */
export function StripCard({ to, title, sub, art }) {
  return (
    <a href={to} class={cx(CARD, 'group flex min-h-24 w-40 shrink-0 snap-start flex-col justify-center gap-1 rounded-2xl p-4 hover:border-line-strong', PRESS)}>
      {art && (
        <img src={art} alt="" width="44" height="44" loading="lazy" decoding="async"
          class="mb-1.5 size-11 transition-transform duration-300 ease-[var(--ease-soft)] group-hover:-rotate-6 group-hover:scale-110" />
      )}
      <span class="line-clamp-2 block text-body font-extrabold leading-snug">{title}</span>
      {sub && <span class="block truncate text-caption text-muted">{sub}</span>}
    </a>
  );
}

/** Full-width category card (a level, a topic, a phrase category): title over a muted caption; `lead` is an optional round picture at the start (topics). */
export function CategoryCard({ to, title, sub, lead, class: c }) {
  return (
    <a href={to} class={cx(CARD, 'flex min-h-20 items-center gap-3 rounded-2xl p-4 hover:border-line-strong', PRESS, c)}>
      {lead}
      <span class="min-w-0 flex-1">
        <span class="block text-body-lg font-extrabold leading-snug">{title}</span>
        {sub && <span class="mt-0.5 block text-caption text-muted">{sub}</span>}
      </span>
      <ChevronLeft size={20} class="shrink-0 text-muted" aria-hidden="true" />
    </a>
  );
}
