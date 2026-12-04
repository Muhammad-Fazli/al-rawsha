import { useState } from 'preact/hooks';
import { Bookmark, ChevronLeft, Crown, Eye, LogOut, Monitor, Moon, Sun } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { toast } from '../components/Toast.jsx';
import { Button, CARD, cx } from '../components/ui.jsx';
import { signOut } from '../lib/auth.js';
import { savePrefs } from '../lib/me.js';
import { useSavedIds } from '../lib/mywords.js';
import { resetAll, useStore } from '../lib/store.js';
import { faNum } from '../lib/text.js';
import { setTheme } from '../lib/theme.js';

function Row({ icon: Icon, title, children, as: Tag = 'div', ...rest }) {
  return (
    <Tag class="flex min-h-14 items-center gap-3 px-4 py-3" {...rest}>
      <Icon size={20} class="shrink-0 text-muted" aria-hidden="true" />
      <span class="flex-1 font-semibold">{title}</span>
      {children}
    </Tag>
  );
}

/** «سایر»: settings, purchase and sign-out (the last tab of the bottom bar). */
export default function More() {
  const prefs = useStore('prefs');
  const account = useStore('account');
  const saved = Object.keys(useSavedIds()).length;
  const [confirm, setConfirm] = useState(false);

  const themes = [
    ['system', 'سیستم', Monitor],
    ['light', 'روشن', Sun],
    ['dark', 'تیره', Moon],
  ];

  return (
    <Page>
      <TopBar title="سایر" />

      <section class="mt-2" aria-labelledby="buy">
        <h2 id="buy" class="mb-2 px-1 text-caption font-bold text-muted">خرید</h2>
        <div class={CARD}>
          <Row icon={Crown} title="خرید اشتراک">
            <span class="text-caption text-muted">به‌زودی</span>
          </Row>
        </div>
      </section>

      <section class="mt-6" aria-labelledby="settings">
        <h2 id="settings" class="mb-2 px-1 text-caption font-bold text-muted">تنظیمات</h2>
        <div class={cx(CARD, 'divide-y divide-line')}>
          <Row icon={Bookmark} title="کلمات من" as="a" href="#/saved">
            <span class="text-caption text-muted">{faNum(saved)}</span>
            <ChevronLeft size={18} class="text-muted" aria-hidden="true" />
          </Row>
          <div class="p-4">
            <p class="mb-2 font-semibold">ظاهر</p>
            <div role="radiogroup" aria-label="حالت نمایش" class="grid grid-cols-3 gap-1 p-1 bg-sunken rounded-lg">
              {themes.map(([k, t, Icon]) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={prefs.theme === k}
                  onClick={() => savePrefs({ theme: k })}
                  class={cx('flex h-11 items-center justify-center gap-1.5 font-bold rounded-md transition-colors duration-150', prefs.theme === k ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}
                >
                  <Icon size={16} aria-hidden="true" /> {t}
                </button>
              ))}
            </div>
          </div>
          <Row icon={Eye} title="نمایش ترجمه‌ی فارسی در درس‌ها">
            {/* Toggle implemented in JS (RTL-safe, no peer-checked). */}
            <button
              type="button"
              role="switch"
              aria-checked={prefs.showFa}
              aria-label="نمایش ترجمه"
              onClick={() => savePrefs({ showFa: !prefs.showFa })}
              class={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200', prefs.showFa ? 'bg-secondary' : 'bg-line-strong')}
            >
              <span class={cx('absolute top-1 size-5 bg-white rounded-full shadow-xs transition-[inset-inline-start] duration-200', prefs.showFa ? 'start-6' : 'start-1')} />
            </button>
          </Row>
          {account.phone && (
            <Row icon={LogOut} title="خروج از حساب" as="button" type="button" onClick={() => signOut().catch(() => toast({ text: 'خروج انجام نشد؛ اتصال اینترنت را بررسی کن.' }))} class="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-start hover:bg-sunken/60" />
          )}
        </div>
      </section>


      <section class="mt-6">
        {!confirm ? (
          <Button variant="ghost" class="w-full text-danger" onClick={() => setConfirm(true)}>
            پاک کردن پیشرفت و تنظیمات
          </Button>
        ) : (
          <div class={cx(CARD, 'p-4')} role="alertdialog" aria-labelledby="rst">
            <p id="rst" class="font-bold">همه‌ی پیشرفت، امتیاز، کلمات من و کارت‌های مرور پاک شود؟</p>
            <p class="text-caption text-muted">این کار قابل بازگشت نیست.</p>
            <div class="mt-3 grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setConfirm(false)}>انصراف</Button>
              <Button variant="danger" onClick={() => { resetAll(); setTheme('system'); setConfirm(false); }}>پاک کن</Button>
            </div>
          </div>
        )}
      </section>
    </Page>
  );
}
