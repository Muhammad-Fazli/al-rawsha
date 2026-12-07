import { Crown, Info, LogOut, Megaphone, ScrollText, Settings } from 'lucide-preact';
import { SITE } from '../lib/site.js';
import { Page, TopBar } from '../components/AppShell.jsx';
import { toast } from '../components/Toast.jsx';
import { CARD, cx, PRESS } from '../components/ui.jsx';
import { PAYWALL_ENABLED } from '../lib/access.js';
import { signOut } from '../lib/auth.js';
import { useStore } from '../lib/store.js';

function Row({ icon: Icon, title, to, onClick, children }) {
  const cls = cx('flex min-h-14 w-full items-center gap-3 px-4 py-3 text-start hover:bg-sunken/60', PRESS);
  const external = to && to.startsWith('http');
  const inner = (
    <>
      <Icon size={20} class="shrink-0 text-muted" aria-hidden="true" />
      <span class="flex-1 font-semibold">{title}</span>
      {children}
    </>
  );
  return to ? <a href={to} class={cls} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{inner}</a> : <button type="button" onClick={onClick} class={cls}>{inner}</button>;
}

/** «سایر»: purchase, settings and sign-out (the last tab of the bottom bar). */
export default function More() {
  const account = useStore('account');
  return (
    <Page>
      <TopBar title="سایر" />
      <div class={cx(CARD, 'mt-2 divide-y divide-line')}>
        {PAYWALL_ENABLED && <Row icon={Crown} title="خرید اشتراک" to="#/buy" />}
        <Row icon={Settings} title="تنظیمات" to="#/settings" />
        <Row icon={ScrollText} title="قوانین و مقررات" to="#/settings/rules" />
        {SITE.channelUrl ? (
          <Row icon={Megaphone} title="کانال اطلاع‌رسانی" to={SITE.channelUrl} />
        ) : (
          <Row icon={Megaphone} title="کانال اطلاع‌رسانی">
            <span class="text-caption text-muted">به‌زودی</span>
          </Row>
        )}
        <Row icon={Info} title="درباره ما" to="#/settings/about" />
        {account.phone && (
          <Row icon={LogOut} title="خروج از حساب" onClick={() => signOut().catch(() => toast({ text: 'خروج انجام نشد؛ اتصال اینترنت را بررسی کن.' }))} />
        )}
      </div>
    </Page>
  );
}
