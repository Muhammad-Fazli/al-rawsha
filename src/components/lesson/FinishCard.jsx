import { ArrowLeft, CircleCheckBig, Flag } from 'lucide-preact';
import { Button, CARD, cx } from '../ui.jsx';
import { lessonOf } from '../../lib/data.js';
import { href } from '../../lib/router.js';
import { unfinishLesson } from '../../lib/progress.js';
import { titleLang } from '../../lib/text.js';

/** End of a lesson: one clear action («پایان درس»), then the next lesson. `next` is [l, h] or null. */
export function FinishCard({ l, h, done, next, onFinish }) {
  return (
    <section aria-labelledby="finish-h" class={cx(CARD, 'mt-6 p-5', done && 'border-secondary')}>
      {!done ? (
        <>
          <h2 id="finish-h" class="flex items-center gap-2 text-h3 font-black">
            <Flag size={20} class="text-brand" aria-hidden="true" /> به آخر درس رسیدی؟
          </h2>
          <p class="mt-1 text-body text-muted">درس را تمام کن تا پیشرفتت ثبت شود و به درس بعدی بروی.</p>
          <Button size="lg" class="mt-4 w-full" onClick={onFinish}>
            <CircleCheckBig size={20} aria-hidden="true" /> پایان درس
          </Button>
        </>
      ) : (
        <>
          <h2 id="finish-h" class="flex items-center gap-2 text-h3 font-black text-secondary">
            <CircleCheckBig size={22} aria-hidden="true" /> این درس را تمام کرده‌ای
          </h2>
          {next && (
            <>
              <p class="mt-1 text-body text-muted">بعدی: <span lang={titleLang(lessonOf(next[0], next[1]).t)}>{lessonOf(next[0], next[1]).t}</span></p>
              <Button as="a" href={href(`/learn/${next[0]}/${next[1]}`)} size="lg" class="mt-4 w-full">
                درس بعدی
                <ArrowLeft size={20} aria-hidden="true" />
              </Button>
            </>
          )}
        </>
      )}
      {done && (
        <button type="button" onClick={() => unfinishLesson(l, h)} class="mt-2 inline-flex h-9 w-full items-center justify-center text-caption font-semibold text-muted underline-offset-4 hover:text-ink hover:underline">
          برداشتن علامت «تمام‌شده»
        </button>
      )}
    </section>
  );
}
