import { SearchX, WifiOff, Inbox } from 'lucide-preact';
import { LockedState, StepGateState } from './Locked.jsx';
import { Button, cardOf, cx, IconTile, Skeleton } from './ui.jsx';
import { STR } from '../lib/strings.js';

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div class="flex flex-col items-center px-6 py-12 text-center animate-fade-up">
      <IconTile size="size-14" radius="rounded-lg" class="mb-4">
        <Icon size={26} strokeWidth={1.6} />
      </IconTile>
      <p class="text-body-lg font-bold">{title}</p>
      {text && <p class="mt-1 max-w-xs text-muted">{text}</p>}
      {action && <div class="mt-5">{action}</div>}
    </div>
  );
}

export function NoResults({ onReset, resetLabel = 'پاک کردن جستجو' }) {
  return (
    <EmptyState
      icon={SearchX}
      title="هنوز چیزی پیدا نشد."
      text="یک واژه یا عبارت دیگر را امتحان کن؛ می‌توانی فارسی یا لبنانی بنویسی."
      action={onReset && <Button variant="secondary" onClick={onReset}>{resetLabel}</Button>}
    />
  );
}

export function ErrorState({ onRetry }) {
  const offline = typeof navigator !== 'undefined' && !navigator.onLine;
  return (
    <EmptyState
      icon={WifiOff}
      title={offline ? 'به اینترنت وصل نیستی.' : 'مشکلی پیش آمد.'}
      text={offline ? 'این بخش هنوز روی دستگاهت ذخیره نشده. وقتی آنلاین شدی یک بار بازش کن تا بعداً آفلاین هم کار کند.' : 'لطفاً دوباره تلاش کن.'}
      action={onRetry && <Button onClick={onRetry}>تلاش دوباره</Button>}
    />
  );
}

/** Skeleton matching VocabularyCard rows. */
export function CardListSkeleton({ rows = 4 }) {
  return (
    <div class="space-y-3" aria-busy="true" aria-label="در حال بارگذاری">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} class={cx(cardOf('rounded-lg'), 'p-4')}>
          <div class="flex justify-between">
            <Skeleton class="h-7 w-28" />
            <Skeleton class="size-9 rounded-full" />
          </div>
          <Skeleton class="mt-3 h-4 w-2/3" />
          <Skeleton class="mt-4 h-10 w-full" />
        </div>
      ))}
    </div>
  );
}

/** «این درس پیدا نشد.» with a way back to the lesson list (`action: false` for a bare message). */
export function LessonNotFound({ action = true }) {
  return <EmptyState title={STR.lessonNotFound} action={action && <Button as="a" href="#/learn">{STR.backToLessons}</Button>} />;
}

/**
 * The lock screens of a lesson page. `locked` (needs a subscription) wins over `gated` (the previous step isn't done);
 * with neither, the page content (`children`) shows. Each is `false` or the copy for that screen:
 * locked = { title, back, label }, gated = { back, label } (`back`: a `#/…` link or a click handler).
 */
export function LessonGuard({ locked, gated, children }) {
  if (locked) return <LockedState title={locked.title} back={locked.back} backLabel={locked.label} />;
  if (gated) return <StepGateState back={gated.back} backLabel={gated.label} />;
  return children ?? null;
}
