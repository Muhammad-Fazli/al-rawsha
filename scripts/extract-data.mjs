// Extracts the educational dataset from the legacy single-file app
// (lebanese-course.html) into separate JSON files under src/data/.
// The legacy file stays the source of truth: content is copied verbatim,
// only reorganised so the UI can lazy-load it.
//
//   npm run data
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const SRC = new URL('../lebanese-course.html', import.meta.url);
const OUT = new URL('../src/data/', import.meta.url);

const html = readFileSync(SRC, 'utf8');
const line = html.split('\n').find((l) => l.startsWith('const DATA='));
if (!line) throw new Error('DATA block not found in lebanese-course.html');
const DATA = JSON.parse(line.slice('const DATA='.length, line.indexOf(';const D=DATA.items')));

// Level descriptions (copied from the legacy LV constant).
const levelIntro = {
  1: 'درسنامه‌ی گام‌به‌گام: هر فصل شامل نکته‌های دستوری، مکالمه‌های ترجمه‌دار، متن‌های کوتاه، واژه‌ها و فلش‌کارت است. از فصل ۱ شروع کنید و به ترتیب بروید.',
  2: 'گسترش واژگان برای صحبت درباره‌ی احساسات، سفر، خرید، کار، درس و زندگی روزمره.',
  3: 'اصطلاحات عامیانه، دعاها و تعارفات مناسبتی، فرهنگ، اخبار، واژگان تکمیلی و گفتگوهای بومی‌ها.',
};

// Grammar categoriser (copied from legacy gcatOf).
function gcatOf(t) {
  if (/صفت/.test(t)) return 3;
  if (/ضمیر|مال|اشاره|(^|\s)(عند|مع)(\s|$)/.test(t)) return 0;
  if (/مضارع|گذشته|آینده|استمراری|التزامی|(^|\s)(عم|رح)(\s|$)|زمان|شرط|اذا|بخش|ماضی|صرف/.test(t)) return 1;
  if (/فعل|افعال|بسه|اوعى|قال|راح/.test(t)) return 2;
  if (/اسم|جمع|مفرد|شغل|حیوان|نام|وسایل|لغات|واژه|غذا|جدول/.test(t)) return 3;
  return 4;
}

// Items: keep legacy frequency order, give each a stable id.
const items = [...DATA.items]
  .sort((a, b) => b.n - a.n)
  .map((d) => {
    const o = { id: '', a: d.a, m: d.m, s: d.s, l: d.l, h: d.h, e: d.e };
    if (d.pl) o.pl = d.pl;
    if (d.p) o.p = d.p;
    return o;
  });
// Stable id = level-lesson-hash(arabic+meaning), so progress survives re-ordering.
const hash = (s) => {
  let h = 5381;
  for (const c of s) h = ((h << 5) + h + c.codePointAt(0)) >>> 0;
  return h.toString(36);
};
const seen = new Set();
for (const it of items) {
  let id = `${it.l}${it.h.toString().padStart(2, '0')}${hash(it.a + '|' + it.m + '|' + it.s)}`;
  while (seen.has(id)) id += 'x';
  seen.add(id);
  it.id = id;
}

const levels = [1, 2, 3].map((l) => {
  const lessons = DATA['l' + l].map((c, i) => {
    const h = i + 1;
    const mine = items.filter((d) => d.l === l && d.h === h);
    return {
      h,
      t: DATA.ch[l][i],
      intro: c.intro,
      secs: c.secs.map((s) => ({ k: s.k, t: s.t, ...(s.k === 'g' ? { g: gcatOf(s.t) } : {}) })),
      count: mine.length,
      counts: {
        word: mine.filter((d) => d.s === 'word').length,
        idiom: mine.filter((d) => d.s === 'idiom').length,
        sentence: mine.filter((d) => d.s === 'sentence').length,
        verb: mine.filter((d) => d.s === 'verb').length,
      },
    };
  });
  return { l, intro: levelIntro[l], lessons };
});

const meta = {
  total: items.length,
  counts: {
    word: items.filter((d) => d.s === 'word').length,
    idiom: items.filter((d) => d.s === 'idiom').length,
    sentence: items.filter((d) => d.s === 'sentence').length,
    verb: items.filter((d) => d.s === 'verb').length,
  },
  levels,
};

mkdirSync(new URL('lessons/', OUT), { recursive: true });
writeFileSync(new URL('meta.json', OUT), JSON.stringify(meta));
writeFileSync(new URL('items.json', OUT), JSON.stringify(items));
for (const l of [1, 2, 3]) {
  writeFileSync(new URL(`lessons/l${l}.json`, OUT), JSON.stringify(DATA['l' + l]));
}
console.log(`items: ${items.length}, lessons: ${levels.reduce((a, x) => a + x.lessons.length, 0)}`);
