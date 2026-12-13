import { CloudOff, LogIn, PartyPopper, RotateCcw, Sparkles } from 'lucide-preact';
import { GRADES } from './GradeBar.jsx';
import { Button, cardOf, cx, IconTile } from '../ui.jsx';
import { requireLogin } from '../../lib/intent.js';
import { STR } from '../../lib/strings.js';
import { faNum } from '../../lib/text.js';

/** End of a flashcard round: points earned, the server's verdict, the guest nudge and the tally per grade. */
export function RoundSummary({ earned, tally, verdict, guest, back, onAgain }) {
  return (
    <section class="flex flex-col items-center py-10 text-center animate-fade-up">
      <IconTile tone="secondary" size="size-16" radius="rounded-full">
        <PartyPopper size={30} />
      </IconTile>
      <h2 class="mt-4 text-h2 font-black">آفرین! این دور تمام شد.</h2>
      {earned > 0 && (
        <p class="mt-4 inline-flex h-9 items-center gap-1.5 bg-accent-soft px-4 font-black text-accent rounded-full animate-pop">
          <Sparkles size={16} aria-hidden="true" /> +{faNum(earned)} امتیاز
        </p>
      )}
      {tally.learned > 0 && <p class="mt-2 text-caption font-semibold text-secondary">{faNum(tally.learned)} واژه به مرحله‌ی «یادگرفته» رسید.</p>}
      {verdict?.capped && <p class="mt-2 text-caption text-muted">امتیاز دورهای امروزِ این نوع کامل گرفته شده؛ فردا دوباره امتیاز می‌گیری. مرور همچنان ثبت شد.</p>}
      {verdict?.pending && (
        <p class="mt-2 inline-flex items-center gap-1.5 text-caption text-muted">
          <CloudOff size={14} aria-hidden="true" /> ذخیره شد؛ امتیاز این دور بعد از وصل شدن به اینترنت حساب می‌شود.
        </p>
      )}
      {guest && (
        <div class={cx(cardOf('rounded-lg'), 'mt-5 w-full max-w-sm p-4 text-start')}>
          <p class="font-bold">این دور ذخیره نشد.</p>
          <p class="mt-0.5 text-caption text-muted">وارد شو تا واژه‌ها در لایتنر بمانند، به‌موقع برای مرور برگردند و امتیاز بگیری.</p>
          <Button class="mt-3 w-full" onClick={() => requireLogin({ type: 'goto', reason: 'برای ذخیره‌ی مرورها و امتیاز وارد شو.' })}>
            <LogIn size={18} aria-hidden="true" /> ورود
          </Button>
        </div>
      )}
      <dl class="mt-6 grid w-full max-w-sm grid-cols-3 gap-2">
        {GRADES.slice().reverse().map((g) => (
          <div key={g.k} class={cx(cardOf('rounded-md'), 'p-3')}>
            <dt class="text-caption text-muted">{g.label}</dt>
            <dd class="text-h3 font-black">{faNum(tally[g.k])}</dd>
          </div>
        ))}
      </dl>
      <div class="mt-8 flex w-full max-w-sm flex-col gap-2">
        <Button size="lg" onClick={onAgain}>
          <RotateCcw size={18} aria-hidden="true" /> یک دور دیگر
        </Button>
        <Button as="a" href={'#' + back} variant="secondary" size="lg">{STR.back}</Button>
      </div>
    </section>
  );
}
