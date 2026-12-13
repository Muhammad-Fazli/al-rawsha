import { useEffect, useState } from 'preact/hooks';
import { ArrowLeft, Check, Sparkles } from 'lucide-preact';
import { Button, cx, IconTile, ProgressBar, Sheet } from './ui.jsx';
import { lessonOf, meta } from '../lib/data.js';
import { href } from '../lib/router.js';
import { faNum, LEVELS, titleLang } from '../lib/text.js';

/**
 * Where am I in the course? One light, segmented track for the current level
 * (done = green, current = red, upcoming = grey).
 */
export function LessonTrack({ l, h, done }) {
  const lessons = meta.levels[l - 1].lessons;
  const doneN = lessons.filter((x) => done[`${l}-${x.h}`]).length;
  return (
    <div class="mb-4 flex items-center gap-3" role="img" aria-label={`${LEVELS[l].short}، درس ${faNum(h)} از ${faNum(lessons.length)}؛ ${faNum(doneN)} درس تمام‌شده`}>
      <div dir="ltr" class="flex flex-1 gap-1" aria-hidden="true">
        {lessons.map((x) => (
          <span
            key={x.h}
            class={cx(
              'h-1.5 flex-1 rounded-full transition-colors duration-300',
              x.h === h ? 'bg-brand' : done[`${l}-${x.h}`] ? 'bg-secondary' : 'bg-line',
            )}
          />
        ))}
      </div>
      <span dir="ltr" class="eyebrow shrink-0" aria-hidden="true">
        {faNum(h)}/{faNum(lessons.length)}
      </span>
    </div>
  );
}

/**
 * A small moment of success after «پایان درس» — not a celebration screen.
 * Shows points (if new), course progress moving forward, and the next step.
 */
export function LessonCompleteSheet({ l, h, points, before, after, onClose }) {
  const next = lessonOf(l, h + 1) ? [l, h + 1] : lessonOf(l + 1, 1) ? [l + 1, 1] : null;
  const [pct, setPct] = useState(before.pct);

  useEffect(() => {
    const t = setTimeout(() => setPct(after.pct), 250);
    return () => clearTimeout(t);
  }, []);

  return (
    <Sheet onClose={onClose} labelledBy="done-title" focus="[data-primary]" class="bg-surface px-5 pt-6 text-center sm:pb-0">
        <IconTile tone="bg-secondary text-canvas" size="size-16" radius="rounded-full" class="mx-auto animate-pop">
          <Check size={34} strokeWidth={3} aria-hidden="true" />
        </IconTile>
        <h2 id="done-title" class="mt-4 text-h2 font-black">درس تمام شد 🎉</h2>
        <p lang={titleLang(lessonOf(l, h).t)} class="mt-1 text-muted">{lessonOf(l, h).t}</p>

        {points > 0 ? (
          <p class="mt-4 inline-flex h-9 items-center gap-1.5 bg-accent-soft px-4 font-black text-accent rounded-full animate-pop">
            <Sparkles size={16} aria-hidden="true" /> +{faNum(points)} امتیاز
          </p>
        ) : (
          <p class="mt-4 text-caption text-muted">امتیاز این درس را قبلاً گرفته‌ای.</p>
        )}

        <div class="mt-5 bg-sunken p-4 text-start rounded-lg">
          <div class="mb-2 flex items-baseline justify-between">
            <span class="eyebrow">پیشرفت دوره</span>
            <span class="text-body-lg font-black">{faNum(pct)}٪</span>
          </div>
          <ProgressBar value={pct} max={100} tone="secondary" track="bg-line" label="پیشرفت دوره" class="h-2" />
          <p class="mt-2 text-caption text-muted">
            {faNum(after.done)} از {faNum(after.total)} درس تمام شده
          </p>
        </div>

        <div class="mt-5 flex flex-col gap-2 pb-5">
          {next ? (
            <Button as="a" href={href(`/learn/${next[0]}/${next[1]}`)} size="lg" data-primary onClick={onClose}>
              درس بعدی
              <ArrowLeft size={20} aria-hidden="true" />
            </Button>
          ) : (
            <Button as="a" href="#/profile" size="lg" data-primary onClick={onClose}>
              دیدن پیشرفت من
            </Button>
          )}
          <Button as="a" href={href('/learn', { l })} variant="ghost" size="lg" onClick={onClose}>
            بازگشت به مسیر یادگیری
          </Button>
        </div>
    </Sheet>
  );
}
