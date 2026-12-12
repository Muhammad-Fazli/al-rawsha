import {
  Apple, Book, Briefcase, Clock, Coffee, File, Hash, Heart, House, Link, Map, Palette, PawPrint, Phone, Plane,
  Handshake, Pointer, ShoppingBag, Shirt, Smile, Sparkles, Star, Sun, Trophy, User, Users, Utensils, Zap,
} from 'lucide-preact';
import { TilePattern } from './Brand.jsx';
import { CARD, cx, PRESS, ProgressBar, TONE_SOFT, TONE_TEXT } from './ui.jsx';
import { faNum, LEVELS } from '../lib/text.js';
import { topicArt } from '../lib/topicArt.js';

// The vocabulary hub's building blocks: a mosaic tile per topic and a compact progress tile per level (three side by side).
// Both show how much the learner has learned (cards at or past the learned box); until the words load, the bar is hidden.

/** Icon names come from the topics list (topics.json / the panel). Unknown names fall back to a sparkle. */
export const TOPIC_ICONS = {
  users: Users, user: User, heart: Heart, coffee: Coffee, apple: Apple, utensils: Utensils, home: House,
  shirt: Shirt, palette: Palette, hash: Hash, clock: Clock, sun: Sun, paw: PawPrint, map: Map, plane: Plane,
  bag: ShoppingBag, briefcase: Briefcase, book: Book, phone: Phone, file: File, smile: Smile,
  sparkles: Sparkles, ball: Trophy, star: Star, zap: Zap, link: Link, handshake: Handshake, pointer: Pointer,
};

const percent = (learned, total) => (total ? Math.round((learned / total) * 100) : 0);

/** One topic as a tile: mosaic backdrop, scene (or icon), title, word count and a «٣٠٪ یاد گرفتی» bar. */
export function TopicTile({ to, slug, title, icon, tone, total, learned = 0 }) {
  const Icon = TOPIC_ICONS[icon] || Sparkles;
  const art = topicArt(slug);
  const known = total !== undefined;
  return (
    <a href={to} class={cx('group relative flex min-h-40 flex-col overflow-hidden rounded-2xl p-4 hover:-translate-y-0.5', TONE_SOFT[tone], PRESS)}>
      {/* A faint patch of mosaic in the icon's corner only, fading out in a circle, so the tile stays calm. */}
      <TilePattern class="pointer-events-none absolute -top-2 -start-2 size-28 opacity-20 [mask-image:radial-gradient(circle_at_center,black,transparent_70%)]" />
      {art ? (
        <span class="relative grid size-14 place-items-center rounded-full bg-surface shadow-xs transition-transform duration-300 ease-[var(--ease-soft)] group-hover:-rotate-6 group-hover:scale-110">
          <img src={art} alt="" width="48" height="48" loading="lazy" decoding="async" class="size-12" />
        </span>
      ) : (
        <span class="relative grid size-14 place-items-center rounded-full bg-surface shadow-xs transition-transform duration-300 ease-[var(--ease-soft)] group-hover:-rotate-6 group-hover:scale-110">
          <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
        </span>
      )}
      <span class="relative mt-3 line-clamp-2 text-body font-extrabold leading-snug text-ink">{title}</span>
      {known && (
        <span class="relative mt-auto block pt-3">
          <span class="mb-1.5 flex items-center justify-between text-caption text-muted">
            <span>{faNum(total)} واژه</span>
            {learned > 0 && <span class="font-bold">{`${faNum(percent(learned, total))}٪ یاد گرفتی`}</span>}
          </span>
          <ProgressBar value={learned} max={total} tone={tone} track="bg-surface/70" label={`پیشرفت ${title}`} />
        </span>
      )}
    </a>
  );
}

/** A level as a wide row: number badge, name, «۱۲ از ۳۴۰ واژه» and a progress bar. */
export function LevelRow({ to, level, total, learned = 0 }) {
  const { name, tone } = LEVELS[level];
  const known = total !== undefined;
  return (
    <a href={to} class={cx(CARD, 'group relative flex flex-col overflow-hidden p-3 hover:-translate-y-0.5 hover:border-line-strong sm:p-4', PRESS)}>
      <TilePattern class={cx('pointer-events-none absolute -top-3 -end-3 size-20 opacity-15 [mask-image:radial-gradient(circle_at_center,black,transparent_70%)]', TONE_TEXT[tone])} />
      <span class={cx('relative grid size-10 place-items-center rounded-xl text-body-lg font-black sm:size-12 sm:text-h3', TONE_SOFT[tone])}>{faNum(level)}</span>
      <span class="relative mt-3 text-caption text-muted">سطح</span>
      <span class="relative text-body-lg font-extrabold leading-tight">{name}</span>
      {known && (
        <span class="relative mt-auto block pt-3">
          <span class="mb-1.5 block text-caption text-muted" dir="ltr">{faNum(learned)} / {faNum(total)}</span>
          <ProgressBar value={learned} max={total} tone={tone} label={`پیشرفت سطح ${name}`} />
        </span>
      )}
    </a>
  );
}
