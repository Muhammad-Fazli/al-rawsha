import { Lock } from 'lucide-preact';
import { Button, cx } from './ui.jsx';

// What a locked step looks like (D-24). There is no payment yet (D-18), so the
// subscription button is honest about it instead of leading nowhere.

/** A lesson step whose previous step isn't done yet (no subscription wording). */
export function StepGateState({ back, backLabel = 'بازگشت به گام قبلی', class: c }) {
  return (
    <div class={cx('flex flex-col items-center px-6 py-10 text-center animate-fade-up', c)}>
      <span class="mb-4 grid size-14 place-items-center bg-sunken text-muted rounded-full">
        <Lock size={26} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <p class="text-body-lg font-bold">اول گام قبلی را تمام کن.</p>
      {back && (
        <Button as={typeof back === 'string' ? 'a' : 'button'} {...(typeof back === 'string' ? { href: back } : { onClick: back })} size="lg" class="mt-5">
          {backLabel}
        </Button>
      )}
    </div>
  );
}

export function LockedState({ title = 'این بخش با اشتراک باز می‌شود', back, backLabel = 'بازگشت', class: c }) {
  return (
    <div class={cx('flex flex-col items-center px-6 py-10 text-center animate-fade-up', c)}>
      <span class="mb-4 grid size-14 place-items-center bg-sunken text-muted rounded-full">
        <Lock size={26} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <p class="text-body-lg font-bold">{title}</p>
      <p class="mt-1 max-w-xs text-muted">درس اول هر سطح کامل، و «مرور لغات» همه‌ی درس‌ها رایگان است.</p>
      <Button size="lg" class="mt-5" disabled>
        خرید اشتراک — به‌زودی
      </Button>
      {back && (
        <Button as={typeof back === 'string' ? 'a' : 'button'} {...(typeof back === 'string' ? { href: back } : { onClick: back })} variant="ghost" class="mt-2">
          {backLabel}
        </Button>
      )}
    </div>
  );
}
