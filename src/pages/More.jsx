import { Check, ChevronLeft, Crown, Headset, Info, LogOut, Mail, Megaphone, ScrollText, Send, Settings, Sparkles } from 'lucide-preact';
import { PLANS, SITE } from '../lib/site.js';
import { Page, TopBar } from '../components/AppShell.jsx';
import { Cedar } from '../components/LebanonArt.jsx';
import { Button, CARD, cx, IconTile, PRESS, SectionHeader, toneAt } from '../components/ui.jsx';
import { signOut } from '../lib/auth.js';
import { update, useStore } from '../lib/store.js';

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

/** Top card: who is signed in and the subscription state, on the warm hero colour. */
function AccountHero({ account }) {
  const active = account.subscription;
  return (
    <section aria-labelledby="more-hero" class="relative mt-2 overflow-hidden rounded-2xl bg-hero p-5 text-hero-ink">
      <Cedar class="pointer-events-none absolute -bottom-8 -end-6 size-40 text-hero-ink opacity-10" />
      <p class="relative flex items-center gap-1.5 text-caption font-bold text-hero-muted">
        <Sparkles size={14} aria-hidden="true" /> {account.phone ? <span dir="ltr">{account.phone.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d])}</span> : 'مهمان'}
      </p>
      <h2 id="more-hero" class="relative mt-1 text-h3 font-black">{active ? 'اشتراکت فعال است؛ یلا نکمل!' : 'یلا، لبنانی رو کامل باز کن!'}</h2>
      <p class="relative mt-1 text-body text-hero-muted">
        {active ? 'همه‌ی درس‌ها، گرامر و کتاب‌ها برایت باز است.' : 'با اشتراک، همه‌ی درس‌ها، گرامر و کتاب‌ها باز می‌شود.'}
      </p>
      {!active && (
        <Button as="a" href="#plans" variant="onHero" class="relative mt-4 w-full sm:w-auto">
          <Crown size={18} aria-hidden="true" /> دیدن پلن‌ها
        </Button>
      )}
    </section>
  );
}

/** «خریدهای شما»: what was bought, then the three plans side by side (fake prices for now). */
function Purchases({ account }) {
  return (
    <section id="plans" aria-labelledby="more-plans" class="mt-8 scroll-mt-20">
      <SectionHeader id="more-plans" title="خریدهای شما" />
      <p class={cx(CARD, 'rounded-2xl p-4 text-caption text-muted')}>
        {account.subscription ? 'اشتراک تو فعال است.' : 'هنوز خریدی نداری. یکی از پلن‌های زیر را انتخاب کن.'}
      </p>
      <div class="mt-3 grid gap-3 md:grid-cols-3">
        {PLANS.map((p, i) => (
          <article key={p.k} aria-labelledby={`plan-${p.k}`} class={cx(CARD, 'relative flex flex-col rounded-2xl p-4', p.badge && 'border-2 border-secondary')}>
            {p.badge && <span class="absolute -top-3 start-4 rounded-full bg-secondary px-2.5 py-0.5 text-label font-bold text-canvas">{p.badge}</span>}
            <div class="flex items-center gap-3">
              <IconTile tone={toneAt(i)} size="size-11" radius="rounded-xl" class="shrink-0"><Crown size={20} aria-hidden="true" /></IconTile>
              <div class="min-w-0">
                <h3 id={`plan-${p.k}`} class="text-body-lg font-extrabold">اشتراک {p.title}</h3>
                <p class="text-caption text-muted">{p.period}</p>
              </div>
            </div>
            <ul class="mt-3 space-y-1.5">
              {p.features.map((f) => (
                <li key={f} class="flex items-start gap-2 text-caption"><Check size={16} class="mt-0.5 shrink-0 text-secondary" aria-hidden="true" />{f}</li>
              ))}
            </ul>
            <div class="mt-auto pt-4">
              {p.was && <p class="text-caption text-muted line-through">{p.was}</p>}
              <p class="text-h3 font-black">{p.price}</p>
              <Button as="a" href={`#/buy?plan=${p.k}`} variant={p.badge ? 'primary' : 'secondary'} class="mt-3 w-full">
                انتخاب <ChevronLeft size={18} aria-hidden="true" />
              </Button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/** «پشتیبانی»: how to reach the team. Empty links show «به‌زودی». */
function Support() {
  const soon = <span class="text-caption text-muted">به‌زودی</span>;
  return (
    <section aria-labelledby="more-support" class="mt-8">
      <SectionHeader id="more-support" title="پشتیبانی" />
      <div class={cx(CARD, 'overflow-hidden rounded-2xl')}>
        <div class="flex items-center gap-3 bg-sunken/60 p-4">
          <IconTile tone="accent" size="size-12" radius="rounded-2xl" class="shrink-0"><Headset size={22} aria-hidden="true" /></IconTile>
          <div>
            <p class="font-extrabold">سؤالی داری؟ ما کنارتیم.</p>
            <p class="text-caption text-muted">مشکل ورود، خرید یا پیشنهاد؛ معمولاً همان روز جواب می‌دهیم.</p>
          </div>
        </div>
        <div class="divide-y divide-line">
          {SITE.supportTelegram ? <Row icon={Send} title="پشتیبانی در تلگرام" to={SITE.supportTelegram} /> : <Row icon={Send} title="پشتیبانی در تلگرام">{soon}</Row>}
          {SITE.supportEmail ? <Row icon={Mail} title="ایمیل پشتیبانی" to={`mailto:${SITE.supportEmail}`} /> : <Row icon={Mail} title="ایمیل پشتیبانی">{soon}</Row>}
        </div>
      </div>
    </section>
  );
}

/** «سایر»: account card, purchases and plans, support, then settings and sign-out (the last tab of the bottom bar). */
export default function More() {
  const account = useStore('account');
  // Signing out always works on this device; showing the intro again sends the visitor back to the slides (gate.js).
  const leave = async () => {
    update('onboarding', () => ({ seen: false }));
    await signOut();
  };
  return (
    <Page>
      <TopBar title="سایر" />
      <AccountHero account={account} />
      <Purchases account={account} />
      <Support />
      <div class={cx(CARD, 'mt-8 divide-y divide-line rounded-2xl')}>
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
        {account.phone && <Row icon={LogOut} title="خروج از حساب" onClick={leave} />}
      </div>
    </Page>
  );
}
