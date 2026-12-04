import { useState } from 'preact/hooks';
import { CloudUpload } from 'lucide-preact';
import { toast } from './Toast.jsx';
import { Button, CARD, cx } from './ui.jsx';
import { importLocal, profileErrorText } from '../lib/me.js';
import { getState } from '../lib/store.js';
import { faNum } from '../lib/text.js';

/** What this device holds, in one short Persian line. */
function localSummary() {
  const s = getState();
  const parts = [
    [Object.keys(s.progress.done).length, 'درس تمام‌شده'],
    [Object.keys(s.saved.ids).length, 'کلمه‌ی ذخیره‌شده'],
    [Object.keys(s.srs.cards).length, 'کارت مرور'],
    [s.score.total, 'امتیاز'],
  ].filter(([n]) => n > 0);
  return parts.map(([n, t]) => `${faNum(n)} ${t}`).join('، ');
}

/**
 * «پیشرفت این دستگاه به حسابت منتقل شود؟» (D-11). One-time and safe to repeat: the server merges,
 * nothing is deleted, and a copy of the local data is kept on the device first.
 * `onDone(moved)` runs after the move, or after «بعداً» with moved = false.
 */
export function ImportPrompt({ onDone, card = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const summary = localSummary();

  async function move() {
    setBusy(true);
    setError('');
    try {
      await importLocal();
      toast({ text: 'پیشرفتت به حسابت منتقل شد.' });
      onDone?.(true);
    } catch (e) {
      setError(profileErrorText(e));
      setBusy(false);
    }
  }

  return (
    <section class={cx(card ? cx(CARD, 'mb-4 p-4') : 'py-4')} aria-labelledby="imp-title">
      <div class={cx('flex gap-3', !card && 'flex-col items-center text-center')}>
        <span class={cx('grid shrink-0 place-items-center bg-brand-soft text-brand rounded-full', card ? 'size-10' : 'size-16')}>
          <CloudUpload size={card ? 20 : 30} aria-hidden="true" />
        </span>
        <div class="min-w-0 flex-1">
          <h2 id="imp-title" class={cx('font-extrabold', card ? 'text-body-lg' : 'text-h2')}>
            پیشرفت این دستگاه به حسابت منتقل شود؟
          </h2>
          {summary && <p class="mt-1 text-caption text-muted">روی این دستگاه: {summary}</p>}
          <p class="mt-1 text-caption text-muted">چیزی پاک نمی‌شود؛ اگر روی حسابت پیشرفتی داشته باشی، با هم یکی می‌شوند.</p>
          {getState().score.total > 0 && (
            // API.md §3.8: round points can't be verified, so only lessons, words and quizzes are re-scored.
            <p class="mt-1 text-caption text-muted">امتیاز درس‌ها، واژه‌های یادگرفته و آزمون‌ها حساب می‌شود؛ امتیاز دورهای مرور و تمرینِ قبلی منتقل نمی‌شود.</p>
          )}
        </div>
      </div>
      {error && (
        <p class="mt-3 text-caption font-semibold text-danger" role="alert">
          {error}
        </p>
      )}
      <div class={cx('mt-4 grid gap-2', card ? 'grid-cols-2' : 'w-full')}>
        <Button size={card ? 'md' : 'lg'} onClick={move} disabled={busy} aria-busy={busy ? 'true' : 'false'}>
          {busy ? 'در حال انتقال…' : 'منتقل کن'}
        </Button>
        <Button variant={card ? 'secondary' : 'ghost'} size={card ? 'md' : 'lg'} onClick={() => onDone?.(false)} disabled={busy}>
          بعداً
        </Button>
      </div>
    </section>
  );
}
