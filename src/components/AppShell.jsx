import { House, GraduationCap, Languages, Layers, User, Ellipsis, ArrowRight } from 'lucide-preact';
import { cx, IconButton, PRESS } from './ui.jsx';
import { Logo } from './Brand.jsx';
import { titleLang } from '../lib/text.js';
import { goBack } from '../lib/router.js';

export const TABS = [
  { key: 'home', path: '/', label: 'خانه', icon: House },
  { key: 'learn', path: '/learn', label: 'یادگیری', icon: GraduationCap },
  { key: 'words', path: '/words', label: 'واژه‌ها', icon: Languages },
  { key: 'practice', path: '/practice', label: 'تمرین', icon: Layers },
  { key: 'profile', path: '/profile', label: 'پروفایل', icon: User },
  { key: 'more', path: '/more', label: 'سایر', icon: Ellipsis },
];

// Bottom bar, right to left (RTL): پروفایل، خانه، واژه‌ها، سایر. «یادگیری» and «تمرین» are reached from Home («درس‌نامه‌ها» / the quick-access box).
const BOTTOM = ['profile', 'home', 'words', 'more'].map((k) => TABS.find((t) => t.key === k));

/** Mobile: fixed bottom bar. Desktop (lg): side rail on the inline-start (right in RTL). */
export function Navigation({ active, hideOnMobile }) {
  return (
    <>
      <nav
        aria-label="ناوبری اصلی"
        class={cx(
          'pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur-md lg:hidden',
          hideOnMobile && 'hidden',
        )}
      >
        <ul class="mx-auto grid h-nav max-w-lg grid-cols-4 px-1">
          {BOTTOM.map((t) => {
            const on = t.key === active || (t.key === 'words' && active === 'practice') || (t.key === 'home' && active === 'learn');
            const Icon = t.icon;
            return (
              <li key={t.key} class="flex">
                <a
                  href={'#' + t.path}
                  aria-current={on ? 'page' : undefined}
                  class={cx('flex flex-1 flex-col items-center justify-center gap-1 text-label font-semibold', on ? 'text-brand' : 'text-muted', PRESS)}
                >
                  <span class={cx('grid h-8 w-14 place-items-center rounded-full transition-colors duration-200', on && 'bg-brand-soft')}>
                    <Icon size={21} strokeWidth={on ? 2.2 : 1.7} />
                  </span>
                  {t.label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <aside class="fixed inset-y-0 start-0 z-30 hidden w-rail flex-col border-e border-line bg-surface px-4 py-6 lg:flex">
        <a href="#/" class="mb-8 px-2" aria-label="الروشه — خانه">
          <Logo />
        </a>
        <nav aria-label="ناوبری اصلی">
          <ul class="space-y-1">
            {TABS.map((t) => {
              const on = t.key === active;
              const Icon = t.icon;
              return (
                <li key={t.key}>
                  <a
                    href={'#' + t.path}
                    aria-current={on ? 'page' : undefined}
                    class={cx(
                      'flex h-12 items-center gap-3 px-3 text-body font-semibold rounded-md transition-colors duration-150',
                      on ? 'bg-brand-soft text-brand' : 'text-muted hover:bg-sunken hover:text-ink',
                    )}
                  >
                    <Icon size={20} strokeWidth={on ? 2.2 : 1.7} />
                    {t.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
    </>
  );
}

/** Sticky page header with an explicit Back affordance and title. */
export function TopBar({ title, subtitle, back, actions }) {
  return (
    <header class="sticky top-0 z-20 -mx-4 mb-2 border-b border-transparent bg-canvas/90 px-2 backdrop-blur-md lg:mx-0 lg:px-0">
      <div class="flex h-14 items-center gap-1">
        {back && (
          <IconButton label="بازگشت" onClick={() => goBack(back)}>
            <ArrowRight size={22} />
          </IconButton>
        )}
        <div class={cx('min-w-0 flex-1', !back && 'ps-2 lg:ps-0')}>
          <h1 lang={typeof title === 'string' ? titleLang(title) : undefined} class="truncate text-body-lg font-extrabold leading-tight">{title}</h1>
          {subtitle && <p lang={typeof subtitle === 'string' ? titleLang(subtitle) : undefined} class="truncate text-caption text-muted">{subtitle}</p>}
        </div>
        {actions}
      </div>
    </header>
  );
}

/** Page container: reading width by default, wider for hubs. */
export function Page({ wide, children, class: c }) {
  return <div class={cx('mx-auto w-full px-4 lg:px-8', wide ? 'max-w-app' : 'max-w-reading', c)}>{children}</div>;
}
