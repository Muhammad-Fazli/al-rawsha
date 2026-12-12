import { ArrowLeft, Bookmark, Layers } from 'lucide-preact';
import { HomeHeader } from '../components/HomeCards.jsx';
import { Page } from '../components/AppShell.jsx';
import { Button, CARD, cx, PRESS, ProgressBar, TONE_SOFT } from '../components/ui.jsx';
import { Cedar, Dallah, Oud, OpenBook, TileStar } from '../components/LebanonArt.jsx';
import { allLessons, lessonOf } from '../lib/data.js';
import { canUse } from '../lib/access.js';
import { grammarProgress, LESSONS } from '../lib/grammar.js';
import { PHOTOS } from '../lib/photos.js';
import { href } from '../lib/router.js';
import { courseProgress, dueIds, learnedCount, useCards, useStore } from '../lib/store.js';
import { useSavedIds } from '../lib/mywords.js';
import { faNum, LEVELS, titleLang } from '../lib/text.js';

// Layout: one column on phones. From md (tablet) up, the continue card is a wide Raouché hero and the paths sit in three columns.

/** The first-time visitor: nothing opened, nothing finished. Review and saved words wait until there is something in them. */
const isNewLearner = (progress) => !progress.last && !Object.keys(progress.done || {}).length;

/* ───────────── Continue learning (hero) ───────────── */

/** The Raouché rocks behind the hero. On phones they fade into lajvard from the bottom (where the text sits); on wide screens, from the end side. */
function HeroPhoto() {
  const p = PHOTOS.raouche;
  return (
    <>
      {/* Phones get the light portrait crop; wide screens the full landscape photo. */}
      <picture>
        <source media="(min-width: 768px)" srcset={p.src} />
        <img
          src={p.lite}
          alt=""
          width="720"
          height="900"
          fetchpriority="high"
          decoding="async"
          class="absolute inset-0 size-full object-cover object-top md:object-[15%_55%]"
        />
      </picture>
      <div
        aria-hidden="true"
        class="absolute inset-0 bg-linear-to-t from-hero from-50% via-hero/60 via-66% to-hero/0 md:bg-linear-to-l md:from-35% md:via-hero/70 md:via-60%"
      />
    </>
  );
}

const HERO = 'relative animate-rise overflow-hidden bg-hero text-hero-ink rounded-2xl [animation-delay:140ms]';
const HERO_BODY = 'relative px-5 pb-5 pt-52 sm:px-6 sm:pb-6 md:flex md:min-h-104 md:max-w-lg md:flex-col md:justify-center md:p-10 lg:max-w-xl lg:p-12';

/** The best next lesson: the last one opened, or the next unfinished one if that's already done. */
function nextLesson(progress) {
  const last = progress.last;
  if (last && !progress.done[`${last.l}-${last.h}`]) return { l: last.l, h: last.h, s: last.s, resume: true };
  const order = allLessons.map((x) => [x.l, x.h]);
  const from = last ? order.findIndex(([l, h]) => l === last.l && h === last.h) + 1 : 0;
  const pick = order.slice(from).concat(order.slice(0, from)).find(([l, h]) => !progress.done[`${l}-${h}`]);
  return pick ? { l: pick[0], h: pick[1], resume: false } : null;
}

function ContinueCard() {
  const progress = useStore('progress');
  const course = courseProgress(allLessons.length);
  const nx = nextLesson(progress);
  const started = !!progress.last;

  if (!nx) {
    return (
      <section class={HERO}>
        <HeroPhoto />
        <div class={HERO_BODY}>
          <p class="text-caption font-bold text-hero-muted">دوره تمام شد</p>
          <h2 class="mt-1 text-h2 font-black">هر {faNum(allLessons.length)} درس را تمام کردی! 🎉</h2>
          <p class="mt-1 text-caption text-hero-muted">حالا با مرور روزانه واژه‌ها را تازه نگه دار.</p>
          <Button as="a" href="#/practice/session?deck=due" variant="onHero" size="lg" class="mt-5 w-full sm:w-auto md:self-start">رفتن به مرور</Button>
        </div>
      </section>
    );
  }

  const lesson = lessonOf(nx.l, nx.h);
  return (
    <section aria-labelledby="continue-title" class={HERO}>
      <HeroPhoto />
      <div class={HERO_BODY}>
        <p class="text-caption font-bold text-hero-muted">{nx.resume ? 'ادامه یادگیری' : started ? 'درس بعدی تو' : 'شروع یادگیری'}</p>
        <p class="mt-3 text-caption font-semibold text-hero-muted md:mt-1">
          {LEVELS[nx.l].short} · {LEVELS[nx.l].name} — درس {faNum(nx.h)}
        </p>
        <h2 id="continue-title" lang={titleLang(lesson.t)} class="mt-1 text-h2 font-black">{lesson.t}</h2>
        <p class="mt-1 text-caption text-hero-muted">
          {faNum(lesson.secs.length)} بخش · حدود ۱۵ دقیقه
        </p>

        <div class="mt-5 flex items-center gap-3 md:max-w-sm">
          <ProgressBar value={course.pct} max={100} tone="bg-white" track="bg-white/20" label="پیشرفت دوره" />
          <span class="shrink-0 text-caption font-semibold text-hero-muted">دوره: {faNum(course.pct)}٪</span>
        </div>

        <Button
          as="a"
          href={canUse(nx.l, nx.h, 'lesson') ? href(`/learn/${nx.l}/${nx.h}`, nx.resume && nx.s ? { s: nx.s } : undefined) : href('/learn', { l: nx.l, open: nx.h })}
          variant="onHero"
          size="lg"
          class="group mt-5 w-full sm:w-auto md:self-start"
        >
          {nx.resume ? 'ادامه درس' : started ? 'شروع درس بعدی' : 'شروع اولین درس'}
          <ArrowLeft size={20} class="transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
        </Button>
      </div>
    </section>
  );
}

/* ───────────── Learning paths ───────────── */

/** A path as a card: a Lebanese mark on a tinted tile, the title, a line of status, and (where there is data) a progress bar. */
function PathCard({ to, title, sub, Art, tone, progress, i, wide, soon }) {
  return (
    <a
      href={to}
      style={{ animationDelay: `${240 + i * 70}ms` }}
      class={cx(CARD, 'group flex animate-rise flex-col gap-3 rounded-2xl p-4 hover:-translate-y-0.5 hover:border-line-strong', wide && 'col-span-2 md:col-span-1', PRESS)}
    >
      <span class={cx('grid size-14 place-items-center rounded-2xl transition-transform duration-300 ease-[var(--ease-soft)] group-hover:-rotate-6 group-hover:scale-110', TONE_SOFT[tone])}>
        <Art class="size-10" />
      </span>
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

function LearningPaths() {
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

/* ───────────── Quick access: Leitner and My Words ───────────── */

function QuickAccess() {
  const due = dueIds().length;
  const saved = Object.keys(useSavedIds()).length;
  const Item = ({ to, icon: Icon, tone, title, sub, i }) => (
    <a
      href={to}
      style={{ animationDelay: `${i * 70}ms` }}
      class={cx(CARD, 'group flex animate-rise items-center gap-2.5 rounded-2xl p-3 hover:border-line-strong sm:gap-3 sm:p-4', PRESS)}
    >
      <span class={cx('grid size-10 shrink-0 place-items-center rounded-xl transition-transform duration-300 ease-[var(--ease-soft)] group-hover:-rotate-8 group-hover:scale-110 sm:size-11', TONE_SOFT[tone])}>
        <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span class="min-w-0 flex-1">
        <span class="block font-extrabold leading-tight">{title}</span>
        <span class="mt-0.5 block text-caption leading-snug text-muted">{sub}</span>
      </span>
    </a>
  );
  return (
    <section aria-label="دسترسی سریع" class="grid grid-cols-2 gap-3">
      <Item i={0} to="#/practice/session?deck=due" icon={Layers} tone="accent" title="لایتنر" sub={due ? `${faNum(due)} کلمه برای مرور` : 'مرور روزانه'} />
      <Item i={1} to="#/saved" icon={Bookmark} tone="brand" title="کلمات من" sub={saved ? `${faNum(saved)} کلمه` : 'ذخیره‌شده‌ها'} />
    </section>
  );
}

/* ───────────── Screen ───────────── */
// Greeting, the continue-learning hero, quick access to Leitner + My Words, and the learning paths.

export default function Home() {
  const isNew = isNewLearner(useStore('progress'));
  useCards();
  return (
    <Page wide class="pb-6 md:pb-10">
      <HomeHeader isNew={isNew} />
      <div class="space-y-4 md:space-y-6">
        <ContinueCard />
        {!isNew && <QuickAccess />}
        <LearningPaths />
      </div>
    </Page>
  );
}
