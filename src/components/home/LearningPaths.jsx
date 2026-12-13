import { CARD, cx, IconTile, PRESS, ProgressBar } from '../ui.jsx';
import { Cedar, Dallah, Oud, OpenBook, TileStar } from '../LebanonArt.jsx';
import { allLessons } from '../../lib/data.js';
import { grammarProgress, LESSONS } from '../../lib/grammar.js';
import { href } from '../../lib/router.js';
import { courseProgress, learnedCount } from '../../lib/store.js';
import { faNum } from '../../lib/text.js';

/** A path as a card: a Lebanese mark on a tinted tile, the title, a line of status, and (where there is data) a progress bar. */
function PathCard({ to, title, sub, Art, tone, progress, i, wide, soon }) {
  return (
    <a
      href={to}
      style={{ animationDelay: `${240 + i * 70}ms` }}
      class={cx(CARD, 'group flex animate-rise flex-col gap-3 rounded-2xl p-4 hover:-translate-y-0.5 hover:border-line-strong', wide && 'col-span-2 md:col-span-1', PRESS)}
    >
      <IconTile tone={tone} size="size-14" radius="rounded-2xl" class="hover-wiggle">
        <Art class="size-10" />
      </IconTile>
      <span class="block">
        <span class="flex items-center gap-2">
          <span class="text-body-lg font-black leading-tight">{title}</span>
          {soon && <span class="rounded-full bg-sunken px-2 py-0.5 text-label font-bold text-muted">به‌زودی</span>}
        </span>
        <span class="mt-0.5 block text-caption text-muted">{sub}</span>
      </span>
      {progress && <ProgressBar value={progress.value} max={progress.max} tone={tone} label={`پیشرفت ${title}`} class="mt-auto" />}
    </a>
  );
}

export function LearningPaths() {
  const lessons = courseProgress(allLessons.length);
  const learned = learnedCount();
  const grammarDone = Object.keys(grammarProgress()).length;
  const cards = [
    { to: href('/learn'), title: 'درسنامه', sub: `${faNum(lessons.pct)}٪ پیشرفت · ${faNum(allLessons.length)} درس`, Art: Cedar, tone: 'secondary', progress: { value: lessons.pct, max: 100 }, wide: true },
    { to: href('/words'), title: 'واژه‌آموزی', sub: learned ? `${faNum(learned)} واژه یاد گرفتی` : 'واژه، عبارت و جمله', Art: Dallah, tone: 'gold' },
    { to: href('/grammar'), title: 'گرامر', sub: `${faNum(grammarDone)} از ${faNum(LESSONS.length)} درس`, Art: TileStar, tone: 'brand', progress: { value: grammarDone, max: LESSONS.length } },
    { to: href('/reading'), title: 'خواندن', sub: 'کتاب‌های کوتاه', Art: OpenBook, tone: 'secondary' },
    { to: href('/listening'), title: 'شنیدن', sub: 'گوش دادن به لهجه', Art: Oud, tone: 'accent', soon: true },
  ];
  return (
    <section aria-label="مسیرهای یادگیری" class="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
      {cards.map((c, i) => (
        <PathCard key={c.to} {...c} i={i} />
      ))}
    </section>
  );
}
