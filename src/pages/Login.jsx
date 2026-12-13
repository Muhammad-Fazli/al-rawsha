import { useEffect, useRef, useState } from 'preact/hooks';
import { ArrowLeft, ArrowRight, Check, Pencil } from 'lucide-preact';
import { Logo } from '../components/Brand.jsx';
import { toast } from '../components/Toast.jsx';
import { Button, cx, IconButton, IconTile } from '../components/ui.jsx';
import { navigate } from '../lib/router.js';
import { apiEnabled } from '../lib/api.js';
import { authErrorText, RESEND_SECONDS, sendCode, verifyCode } from '../lib/auth.js';
import { moveDeviceDataToAccount } from '../lib/me.js';
import { getState } from '../lib/store.js';
import { dropIntent, pendingIntent, resumeIntent } from '../lib/intent.js';
// Register the actions a guest may resume after login (D-10), even if login was reloaded.
import '../lib/leitner.js';
import '../lib/mywords.js';
import { faDigits, faNum, formatPhone } from '../lib/text.js';
import { SEC } from '../lib/time.js';

// Phone + one-time code (API.md §3.2). With no backend configured, src/lib/auth.js simulates it.

/** Persian/Arabic digits → Latin, strip spaces/dashes, normalise +98 / 0098 / 98 / 9xx forms to 09xxxxxxxxx. Mirrors backend/app/Support/Phone.php. */
function normalizePhone(raw) {
  let d = raw.replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[^\d+]/g, '');
  if (d.startsWith('+98')) d = '0' + d.slice(3);
  else if (d.startsWith('0098')) d = '0' + d.slice(4);
  else if (d.startsWith('98') && d.length === 12) d = '0' + d.slice(2);
  else if (d.startsWith('9') && d.length === 10) d = '0' + d;
  return d;
}
const validPhone = (p) => /^09\d{9}$/.test(p);
const REDIRECT_DELAY_MS = 1800; // how long the success screen shows before going on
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
      <h1 class="text-h2 font-black">همین حالا با الروشه شروع کن!</h1>
      <p class="mt-1 text-muted">با شماره‌ی موبایلت وارد شو؛ مسیر یادگیری‌ات در حسابت ذخیره می‌شود. حساب نداری؟ خودکار ساخته می‌شود.</p>

      <label for="phone" class="mt-6 mb-2 block font-semibold">شماره موبایل</label>
      <div dir="ltr" class={cx('flex h-14 items-center gap-2 border bg-surface px-4 rounded-lg transition-shadow duration-150 focus-within:shadow-focus', showError ? 'border-danger' : 'border-line focus-within:border-brand')}>
        <span class="shrink-0 border-e border-line pe-3 text-body-lg font-bold text-muted">+۹۸</span>
        <input
          id="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          dir="ltr"
          placeholder="۹۱۲ ۳۴۵ ۶۷۸۹"
          value={value}
          onInput={(e) => {
            setValue(e.currentTarget.value);
            setServerError('');
          }}
          onBlur={() => setTouched(true)}
          aria-invalid={showError ? 'true' : 'false'}
          aria-describedby="phone-hint"
          autoFocus
          class="h-full min-w-0 flex-1 bg-transparent text-start text-body-lg font-semibold tracking-wide text-ink outline-none placeholder:font-normal placeholder:text-muted"
        />
      </div>
      {/* Only a problem is worth a line under the field. */}
      <p id="phone-hint" class="mt-2 min-h-5 text-caption font-semibold text-danger" role={serverError || showError ? 'alert' : undefined}>
        {serverError || (showError ? 'شماره باید ۱۱ رقم باشد و با ۰۹ شروع شود.' : '')}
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
    const t = setTimeout(() => setLeft(left - 1), SEC);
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
            ارسال مجدد کد تا <span dir="ltr" class="inline-block font-bold text-ink">{clock(left)}</span>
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
    const t = setTimeout(() => navigate(target, null, { replace: true }), REDIRECT_DELAY_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <div class="flex flex-col items-center py-8 text-center" role="status">
      <IconTile tone="bg-secondary text-canvas" size="size-20" radius="rounded-full" class="animate-pop">
        <Check size={40} strokeWidth={3} aria-hidden="true" />
      </IconTile>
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
  // Someone already signed in who opens /login by hand goes home (only checked on arrival, not mid-login).
  const [alreadyIn] = useState(() => !!getState().account.phone);
  useEffect(() => {
    if (alreadyIn) navigate('/', null, { replace: true });
  }, []);
  // Leaving without signing in cancels the action; after success it was already used. A reload keeps it.
  useEffect(() => dropIntent, []);

  const entering = step === 'phone' || step === 'otp';
  const back = () => (step === 'otp' ? setStep('phone') : navigate('/welcome'));

  return (
    <div class="mx-auto flex min-h-dvh max-w-sm flex-col px-6 pb-8">
      <header class="grid h-14 grid-cols-[2.75rem_1fr_2.75rem] items-center pt-2">
        {entering ? (
          <IconButton label="بازگشت" onClick={back}>
            <ArrowRight size={22} />
          </IconButton>
        ) : (
          <span />
        )}
        <div class="flex justify-center">
          <Logo />
        </div>
      </header>
      <div class="flex-1 pt-10">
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
            onVerified={() => { moveDeviceDataToAccount(); setStep('done'); }}
          />
        )}
        {/* D-11: offer once to move this device's progress into the account */}
        {step === 'done' && <SuccessStep />}
      </div>
      {entering && (
        <p class="mt-8 text-center text-caption text-muted">
          ورود شما به منزله‌ی پذیرش <a href="#/settings/rules" class="font-semibold text-brand underline-offset-4 hover:underline">قوانین الروشه</a> است.
        </p>
      )}
    </div>
  );
}
