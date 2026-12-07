import { Page, TopBar } from '../components/AppShell.jsx';
import { CARD } from '../components/ui.jsx';
import { allLessons, meta } from '../lib/data.js';
import { PHOTOS } from '../lib/photos.js';
import { faNum } from '../lib/text.js';

const PAGES = {
  rules: {
    title: 'قوانین و مقررات',
    body: ['متن قوانین و مقررات به‌زودی این‌جا منتشر می‌شود.'],
  },
  about: {
    title: 'درباره ما',
    body: [
      `سه سطح و ${faNum(allLessons.length)} درس با ${faNum(meta.total)} واژه و جمله؛ بر پایه‌ی جزوه‌های مدرس دوره و گفتگوهای گروه «شامی فارس». ترجمه‌ها فارسی است و ممکن است غلط تایپی کوچکی داشته باشد.`,
      'بعد از اولین بازدید، همه‌ی درس‌ها و واژه‌ها بدون اینترنت هم در دسترس‌اند.',
    ],
    credits: true,
  },
};

export default function Info({ kind }) {
  const p = PAGES[kind];
  if (!p) return <Page><TopBar back="/more" title="سایر" /></Page>;
  return (
    <Page>
      <TopBar back="/more" title={p.title} />
      <article class={`${CARD} mt-2 space-y-3 p-5 text-body leading-loose`}>
        {p.body.map((t, i) => <p key={i}>{t}</p>)}
        {p.credits && (
          <section aria-labelledby="photo-credits" class="border-t border-line pt-3 text-caption leading-relaxed text-muted">
            <h2 id="photo-credits" class="font-bold">اعتبار عکس‌ها</h2>
            <ul class="mt-1 space-y-1">
              {Object.values(PHOTOS).map((ph) => (
                <li key={ph.src}>
                  {ph.place}:{' '}
                  <a href={ph.page} target="_blank" rel="noopener noreferrer" dir="ltr" class="underline underline-offset-2 hover:text-ink">
                    {ph.author} · {ph.license}
                  </a>
                </li>
              ))}
            </ul>
            <p class="mt-2">آیکون درس‌ها: <a href="https://github.com/microsoft/fluentui-emoji" target="_blank" rel="noopener noreferrer" dir="ltr" class="underline underline-offset-2 hover:text-ink">Microsoft Fluent Emoji · MIT</a></p>
          </section>
        )}
      </article>
    </Page>
  );
}
