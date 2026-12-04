import { CARD, cx, MoreLink, PRESS, Scroller, SectionHeader } from './ui.jsx';
import { href } from '../lib/router.js';

/** A titled horizontal row with «همه» (and an arrow) at the top-left. Cards scroll right-to-left. */
export function Row({ id, title, all, children }) {
  return (
    <section class="mt-8" aria-labelledby={id}>
      <SectionHeader id={id} title={title} action={all && <MoreLink href={all} />} />
      <Scroller label={title}>{children}</Scroller>
    </section>
  );
}

/** Small word card: Arabic over Persian meaning. */
export function WordCard({ d }) {
  return (
    <a href={href(`/word/${d.id}`)} class={cx(CARD, 'flex w-32 shrink-0 flex-col justify-center gap-0.5 px-3 py-2.5 hover:border-line-strong', PRESS)}>
      <span lang="ar" class="truncate text-ar-sm font-bold">{d.a}</span>
      <span class="truncate text-caption text-muted">{d.m}</span>
    </a>
  );
}

/** Category card (a level, a topic, a grammar group): title over a small caption. */
export function CategoryCard({ to, icon: Icon, photo, title, sub, class: c }) {
  if (photo) {
    return (
      <a href={to} class={cx(CARD, 'group flex w-40 shrink-0 flex-col overflow-hidden hover:border-line-strong', PRESS, c)}>
        <span class="relative block aspect-4/3 overflow-hidden bg-sunken">
          <img src={photo.src} alt="" loading="lazy" decoding="async" class="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
        </span>
        <span class="flex flex-col gap-0.5 px-3 py-2">
          <span class="truncate font-bold leading-snug">{title}</span>
          {sub && <span class="truncate text-caption text-muted">{sub}</span>}
        </span>
      </a>
    );
  }
  return (
    <a href={to} class={cx(CARD, 'flex h-20 w-40 shrink-0 flex-col justify-center gap-1 px-4 hover:border-line-strong', PRESS, c)}>
      {Icon && <Icon size={20} class="text-secondary" strokeWidth={1.8} aria-hidden="true" />}
      <span class="truncate font-bold leading-snug">{title}</span>
      {sub && <span class="truncate text-caption text-muted">{sub}</span>}
    </a>
  );
}

export function RowSkeleton() {
  return (
    <>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} class="h-16 w-32 shrink-0 animate-pulse bg-sunken rounded-lg" aria-hidden="true" />
      ))}
    </>
  );
}
