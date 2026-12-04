import { Page, TopBar } from '../components/AppShell.jsx';
import { CARD } from '../components/ui.jsx';
import { allLessons, meta } from '../lib/data.js';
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
      </article>
    </Page>
  );
}
