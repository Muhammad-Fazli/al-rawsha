import { Bookmark, Layers } from 'lucide-preact';
import { CARD, cx, IconTile, PRESS } from '../ui.jsx';
import { useSavedIds } from '../../lib/mywords.js';
import { dueIds } from '../../lib/store.js';
import { faNum } from '../../lib/text.js';

export function QuickAccess() {
  const due = dueIds().length;
  const saved = Object.keys(useSavedIds()).length;
  const Item = ({ to, icon: Icon, tone, title, sub, i }) => (
    <a
      href={to}
      style={{ animationDelay: `${i * 70}ms` }}
      class={cx(CARD, 'group flex animate-rise items-center gap-2.5 rounded-2xl p-3 hover:border-line-strong sm:gap-3 sm:p-4', PRESS)}
    >
      <IconTile tone={tone} size="size-10 sm:size-11" class="shrink-0 hover-wiggle-lg">
        <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
      </IconTile>
      <span class="min-w-0 flex-1">
        <span class="block font-extrabold leading-tight">{title}</span>
        <span class="mt-0.5 block text-caption leading-snug text-muted">{sub}</span>
      </span>
    </a>
  );
  return (
    <section aria-label="دسترسی سریع" class="grid grid-cols-2 gap-3">
      <Item i={0} to="#/practice/session?deck=due" icon={Layers} tone="accent" title="لایتنر" sub={due ? `${faNum(due)} کلمه برای مرور` : 'مرور روزانه'} />
      <Item i={1} to="#/saved" icon={Bookmark} tone="brand" title="کلمات من" sub={saved ? `${faNum(saved)} کلمه` : 'ذخیره‌شده‌ها'} />
    </section>
  );
}
