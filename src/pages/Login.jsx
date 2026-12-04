import { useEffect, useRef, useState } from 'preact/hooks';
import { ArrowLeft, Check, Pencil, Smartphone } from 'lucide-preact';
import { Logo } from '../components/Brand.jsx';
import { Page, TopBar } from '../components/AppShell.jsx';
import { toast } from '../components/Toast.jsx';
import { Button, cx } from '../components/ui.jsx';
import { navigate } from '../lib/router.js';
import { apiEnabled } from '../lib/api.js';
import { authErrorText, RESEND_SECONDS, sendCode, verifyCode } from '../lib/auth.js';
import { importPending } from '../lib/me.js';
import { dropIntent, pendingIntent, resumeIntent } from '../lib/intent.js';
import { ImportPrompt } from '../components/ImportPrompt.jsx';
// Register the actions a guest may resume after login (D-10), even if login was reloaded.
import '../lib/leitner.js';
import '../lib/mywords.js';
import { faDigits, faNum, formatPhone } from '../lib/text.js';

// Phone + one-time code (API.md §3.2). With no backend configured, src/lib/auth.js simulates it.

/** Persian/Arabic digits → Latin, strip spaces/dashes, normalise +98 / 0098 / 9xx forms to 09xxxxxxxxx. */
function normalizePhone(raw) {
  let d = raw.replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[^\d+]/g, '');
  if (d.startsWith('+98')) d = '0' + d.slice(3);
  else if (d.startsWith('0098')) d = '0' + d.slice(4);
  else if (d.startsWith('9') && d.length === 10) d = '0' + d;
  return d;
}
const validPhone = (p) => /^09\d{9}$/.test(p);
const clock = (s) => faDigits(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);

/* ───────────── Step 1: mobile number ───────────── */

function PhoneStep({ initial, onSent }) {
  const [value, setValue] = useState(initial ? formatPhone(initial) : '');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const phone = normalizePhone(value);
  const ok = validPhone(phone);
  const showError = (touched && value && !ok) || !!serverError;

  const submit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (!ok || busy) return;
    setBusy(true);
    setServerError('');
    try {
      await sendCode(phone);
      onSent(phone);
    } catch (err) {
      setServerError(authErrorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate class="animate-fade-up">
      <h1 class="text-h2 font-black">ورود یا ثبت‌نام</h1>
      <p class="mt-1 text-muted">شماره موبایلت را وارد کن تا کد ورود برایت پیامک شود.</p>

      <label for="phone" class="mt-6 mb-2 block font-semibold">شماره موبایل</label>
      <div class={cx('flex h-14 items-center gap-2 border bg-surface px-4 rounded-lg transition-shadow duration-150 focus-within:shadow-focus', showError ? 'border-danger' : 'border-line focus-within:border-brand')}>
        <Smartphone size={20} class="shrink-0 text-muted" aria-hidden="true" />
        <input
          id="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          dir="ltr"
          placeholder="۰۹۱۲ ۳۴۵ ۶۷۸۹"
          value={value}
          onInput={(e) => {
            setValue(e.currentTarget.value);
            setServerError('');
          }}
          onBlur={() => setTouched(true)}
          aria-invalid={showError ? 'true' : 'false'}
          aria-describedby="phone-hint"
          autoFocus
          class="h-full min-w-0 flex-1 bg-transparent text-end text-body-lg font-semibold tracking-wide text-ink outline-none placeholder:font-normal placeholder:text-muted"
        />
      </div>
      <p id="phone-hint" class={cx('mt-2 text-caption', showError ? 'font-semibold text-danger' : 'text-muted')} role={showError ? 'alert' : undefined}>
        {serverError || (showError ? 'شماره باید ۱۱ رقم باشد و با ۰۹ شروع شود.' : 'مثلاً ۰۹۱۲۳۴۵۶۷۸۹ — اعداد فارسی هم قبول است.')}
      </p>

      <Button type="submit" size="lg" class="mt-6 w-full" disabled={busy} aria-busy={busy ? 'true' : 'false'}>
        {busy ? 'در حال ارسال کد…' : 'دریافت کد ورود'}
        {!busy && <ArrowLeft size={20} aria-hidden="true" />}
      </Button>
    </form>
  );
}

/* ───────────── Step 2: one-time code ───────────── */

function OtpStep({ phone, onEdit, onVerified }) {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [left, setLeft] = useState(RESEND_SECONDS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const refs = useRef([]);

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const verify = async (code) => {
    setBusy(true);
    setError('');
    try {
      await verifyCode(phone, code);
      onVerified();
    } catch (err) {
      setError(authErrorText(err));
      if (err.code === 'otp_expired') setLeft(0); // offer a new code right away
      setDigits(['', '', '', '', '', '']);
      setTimeout(() => refs.current[0]?.focus());
    } finally {
      setBusy(false);
    }
  };

  const setAt = (i, v) => {
    const clean = v.replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/\D/g, '');
    if (!clean) {
      const next = digits.slice();
      next[i] = '';
      setDigits(next);
      return;
    }
    // Typing or pasting several digits fills forward.
    const next = digits.slice();
    let j = i;
    for (const ch of clean) {
      if (j > 5) break;
      next[j++] = ch;
    }
    setDigits(next);
    setError('');
    if (j <= 5) refs.current[j]?.focus();
    else refs.current[5]?.blur();
    if (next.every(Boolean)) verify(next.join(''));
  };

  const onKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      e.preventDefault();
      const next = digits.slice();
      next[i - 1] = '';
      setDigits(next);
      refs.current[i - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && i < 5) refs.current[i + 1]?.focus(); // LTR group
    else if (e.key === 'ArrowRight' && i > 0) refs.current[i - 1]?.focus();
  };

  const resend = async () => {
    setBusy(true);
    try {
      await sendCode(phone);
      setLeft(RESEND_SECONDS);
      setDigits(['', '', '', '', '', '']);
      setError('');
      toast({ text: 'کد جدید ارسال شد' });
    } catch (err) {
      setError(authErrorText(err));
    } finally {
      setBusy(false);
      setTimeout(() => refs.current[0]?.focus());
    }
  };

  return (
    <div class="animate-fade-up">
      <h1 class="text-h2 font-black">کد ورود را وارد کن</h1>
      <p class="mt-1 text-muted">
        کد ۶ رقمی ارسال‌شده به{' '}
        <span dir="ltr" class="inline-block font-bold text-ink">{formatPhone(phone)}</span> را وارد کنید.
      </p>
      <button type="button" onClick={onEdit} class="mt-1 inline-flex h-10 items-center gap-1.5 text-body font-semibold text-brand rounded-md hover:underline">
        <Pencil size={15} aria-hidden="true" /> ویرایش شماره
      </button>

      <fieldset class="mt-6" disabled={busy}>
        <legend class="sr-only">کد ۶ رقمی</legend>
        <div dir="ltr" class={cx('flex justify-between gap-2', error && 'animate-shake')}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => (refs.current[i] = el)}
              type="text"
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              maxLength={i === 0 ? 6 : 1}
              value={d ? faNum(d) : ''}
              aria-label={`رقم ${faNum(i + 1)}`}
              aria-invalid={error ? 'true' : 'false'}
              onInput={(e) => setAt(i, e.currentTarget.value)}
              onKeyDown={(e) => onKeyDown(i, e)}
              onPaste={(e) => {
                e.preventDefault();
                setAt(i, e.clipboardData?.getData('text') || '');
              }}
              onFocus={(e) => e.currentTarget.select()}
              class={cx(
                'aspect-square w-full min-w-0 max-w-14 border-2 bg-surface text-center text-h2 font-black text-ink rounded-lg outline-none transition-colors duration-150 focus:border-brand focus:shadow-focus',
                error ? 'border-danger' : d ? 'border-line-strong' : 'border-line',
              )}
            />
          ))}
        </div>
      </fieldset>

      <p class={cx('mt-3 min-h-6 text-caption', error ? 'font-semibold text-danger' : 'text-muted')} role="status" aria-live="polite">
        {busy ? 'در حال بررسی…' : error}
      </p>

      <div class="mt-2 text-center">
        {left > 0 ? (
          <p class="text-body text-muted">
            ارسال مجدد کد تا <span class="font-bold text-ink">{clock(left)}</span>
          </p>
        ) : (
          <Button variant="ghost" onClick={resend} disabled={busy}>
            ارسال مجدد کد
          </Button>
        )}
      </div>

      {!apiEnabled && (
        <p class="mt-8 bg-sunken p-3 text-caption text-muted rounded-md">
          نسخه‌ی نمایشی: پیامکی ارسال نمی‌شود. هر کد ۶ رقمی پذیرفته می‌شود (به‌جز ۰۰۰۰۰۰ برای دیدن حالت خطا).
        </p>
      )}
    </div>
  );
}

/* ───────────── Step 3: success ───────────── */

function SuccessStep() {
  // D-10: finish what the guest was doing (e.g. saving a word) and go back to that page.
  const [target] = useState(resumeIntent);
  const home = target === '/';
  useEffect(() => {
    const t = setTimeout(() => navigate(target, null, { replace: true }), 1800);
    return () => clearTimeout(t);
  }, []);
  return (
    <div class="flex flex-col items-center py-8 text-center" role="status">
      <span class="grid size-20 place-items-center bg-secondary text-canvas rounded-full animate-pop">
        <Check size={40} strokeWidth={3} aria-hidden="true" />
      </span>
      <h1 class="mt-5 text-h2 font-black">ورود با موفقیت انجام شد.</h1>
      <p class="mt-1 text-muted">
        <span lang="ar" class="text-ar-sm font-bold">أهلا وسهلا!</span> {home ? 'در حال رفتن به خانه…' : 'در حال برگشت به همان صفحه…'}
      </p>
      <Button as="a" href={`#${target}`} size="lg" class="mt-6 w-full max-w-xs">
        {home ? 'رفتن به خانه' : 'ادامه'}
      </Button>
    </div>
  );
}

export default function Login() {
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [reason] = useState(() => pendingIntent()?.reason);
  // Leaving without signing in cancels the action; after success it was already used. A reload keeps it.
  useEffect(() => dropIntent, []);

  return (
    <Page>
      <TopBar back="/profile" title={step === 'otp' ? 'تأیید شماره' : 'ورود'} />
      <div class="mx-auto max-w-sm pt-2">
        {(step === 'phone' || step === 'otp') && (
          <div class="mb-8 flex justify-center">
            <Logo />
          </div>
        )}
        {/* step indicator */}
        {(step === 'phone' || step === 'otp') && (
          <div class="mb-6 flex gap-1.5" aria-label={`مرحله ${faNum(step === 'phone' ? 1 : 2)} از ۲`} role="img">
            <span class="h-1 flex-1 bg-brand rounded-full" />
            <span class={cx('h-1 flex-1 rounded-full transition-colors duration-300', step === 'otp' ? 'bg-brand' : 'bg-line')} />
          </div>
        )}
        {step === 'phone' && reason && (
          <p class="mb-4 bg-brand-soft p-3 text-caption font-semibold text-brand rounded-lg" role="note">
            {reason}
          </p>
        )}
        {step === 'phone' && (
          <PhoneStep
            initial={phone}
            onSent={(p) => {
              setPhone(p);
              setStep('otp');
            }}
          />
        )}
        {step === 'otp' && (
          <OtpStep
            phone={phone}
            onEdit={() => setStep('phone')}
            onVerified={() => setStep(importPending() ? 'import' : 'done')}
          />
        )}
        {/* D-11: offer once to move this device's progress into the account */}
        {step === 'import' && <ImportPrompt onDone={() => setStep('done')} />}
        {step === 'done' && <SuccessStep />}
      </div>
    </Page>
  );
}
