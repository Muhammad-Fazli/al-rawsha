import { useState } from 'preact/hooks';
import { Check, ChevronLeft } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { Button, CARD, cx, IconTile, PRESS } from '../components/ui.jsx';
import { PLANS } from '../lib/site.js';
import { faNum } from '../lib/text.js';
import { STR } from '../lib/strings.js';

const priceText = (p) => (p.price ? p.price : 'قیمت به‌زودی اعلام می‌شود');

/** Demo of the purchase flow only: choose a plan → review → «پرداخت نمایشی» → done. No payment is taken and nothing unlocks. */
export default function Buy({ query }) {
  const [plan, setPlan] = useState(query.plan || '');
  const [step, setStep] = useState(0); // 0 choose, 1 review, 2 done
  const chosen = PLANS.find((p) => p.k === plan);

  if (step === 0 || !chosen) {
    return (
      <Page>
        <TopBar back="/more" title={STR.buySubscription} subtitle="نسخه‌ی نمایشی؛ هنوز پرداختی انجام نمی‌شود" />
        <div class="mt-2 grid gap-4 md:grid-cols-2">
          {PLANS.map((p) => (
            <article key={p.k} class={cx(CARD, 'flex flex-col p-5')} aria-labelledby={`plan-${p.k}`}>
              <h2 id={`plan-${p.k}`} class="text-h3 font-extrabold">اشتراک {p.title}</h2>
              <p class="mt-1 text-caption text-muted">{p.period}</p>
              <ul class="mt-4 space-y-2.5">
                {p.features.map((f) => (
                  <li key={f} class="flex items-start gap-2 text-body">
                    <Check size={18} class="mt-0.5 shrink-0 text-secondary" aria-hidden="true" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <p class="mt-auto pt-5 text-body-lg font-bold">{priceText(p)}</p>
              <Button variant="primary" size="lg" class="mt-3 w-full" onClick={() => { setPlan(p.k); setStep(1); }}>
                انتخاب {p.title} <ChevronLeft size={18} aria-hidden="true" />
              </Button>
            </article>
          ))}
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <TopBar back="/more" title={STR.buySubscription} subtitle="نسخه‌ی نمایشی؛ هنوز پرداختی انجام نمی‌شود" />

      {step === 1 && (
        <>
          <article class={cx(CARD, 'mt-2 p-5')}>
            <p class="text-caption text-muted">خلاصه‌ی سفارش</p>
            <p class="mt-1 text-h3 font-extrabold">اشتراک {chosen.title}</p>
            <p class="mt-1 text-body text-muted">{priceText(chosen)}</p>
          </article>
          <p class="mt-3 text-caption text-muted">این یک نسخه‌ی نمایشی است و از حساب تو چیزی کم نمی‌شود.</p>
          <div class="mt-4 grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setStep(0)}>برگشت</Button>
            <Button variant="primary" onClick={() => setStep(2)}>پرداخت نمایشی</Button>
          </div>
        </>
      )}

      {step === 2 && (
        <article class={cx(CARD, 'mt-2 flex flex-col items-center gap-3 p-6 text-center')}>
          <IconTile tone="secondary" size="size-12" radius="rounded-full">
            <Check size={26} aria-hidden="true" />
          </IconTile>
          <p class="text-h3 font-extrabold">پایان نسخه‌ی نمایشی</p>
          <p class="text-caption text-muted">هیچ پرداختی انجام نشد و اشتراکی فعال نشد.</p>
          <a href="#/more" class={cx('mt-2 font-bold text-brand', PRESS)}>بازگشت به سایر</a>
        </article>
      )}
    </Page>
  );
}
