import { ArrowLeft, BookOpen, Bookmark, Flame, Headphones, Languages, Layers, Moon, ScrollText, Sun } from 'lucide-preact';
import { Logo, ArchPattern } from '../components/Brand.jsx';
import { Page } from '../components/AppShell.jsx';
import { Button, CARD, cx, IconButton, PRESS, ProgressBar, TONE_SOFT } from '../components/ui.jsx';
import { allLessons, lessonOf, meta } from '../lib/data.js';
import { canUse } from '../lib/access.js';
import { PHOTOS } from '../lib/photos.js';
import { href } from '../lib/router.js';
import { courseProgress, dueIds, streak, useStore } from '../lib/store.js';
import { useSavedIds } from '../lib/mywords.js';
import { faNum, greetingAr, LEVELS } from '../lib/text.js';
import { resolvedTheme, toggleTheme } from '../lib/theme.js';

// Layout: phones keep the compact, single-column home (unchanged).
// From md (tablet) up the home becomes a photo-led page: a Raouché hero with the greeting inside,
// review + word of the day side by side, and learning paths as photo cards of Beirut.

/* ───────────── Header & greeting ───────────── */

function HomeHeader() {
  useStore('prefs');
  const dark = resolvedTheme() === 'dark';
  return (
    <header class="flex h-16 items-center justify-between md:h-20">
      <div class="lg:hidden">
        <Logo />
      </div>
      <div class="hidden lg:block" />
      <div class="flex items-center gap-1">
        <IconButton label={dark ? 'حالت روز' : 'حالت شب'} onClick={toggleTheme}>
          {dark ? <Sun size={22} /> : <Moon size={22} />}
        </IconButton>
      </div>
    </header>
  );
}

/** The greeting sits above the hero on every screen: one bold Arabic word, no Persian line. */
function Greeting() {
  const days = streak();
  return (
    <section class="pt-2 pb-5" aria-labelledby="greet">
      <h1 id="greet" lang="ar" class="text-ar-lg font-black text-accent md:text-display">{greetingAr()}</h1>
      {days > 0 && (
        <p class="mt-1 flex items-center gap-1.5 text-muted">
          <Flame size={18} class="text-accent" aria-hidden="true" />
          {faNum(days)} روز پشت سر هم تمرین کردی. ادامه بده!
        </p>
      )}
    </section>
  );
}

/** Wide screens only: the Raouché rocks behind the hero, fading into lajvard where the text sits. */
function HeroPhoto() {
  const p = PHOTOS.raouche;
  return (
    <>
      <img
        src={p.src}
        alt=""
        width="1920"
        height="1149"
        fetchpriority="high"
        decoding="async"
        class="absolute inset-0 hidden size-full object-cover object-[15%_55%] md:block"
      />
      <div aria-hidden="true" class="absolute inset-0 hidden bg-linear-to-l from-hero from-35% via-hero/70 via-60% to-hero/0 md:block" />
    </>
  );
}

/* ───────────── Continue learning (hero) ───────────── */

const HERO = 'relative overflow-hidden bg-hero text-hero-ink rounded-2xl shadow-md';
const HERO_PATTERN = 'pointer-events-none absolute inset-y-0 end-0 h-full w-3/5 text-white/10 md:hidden';
const HERO_BODY = 'relative p-5 sm:p-6 md:flex md:min-h-104 md:max-w-lg md:flex-col md:justify-center md:p-10 lg:max-w-xl lg:p-12';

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
        <ArchPattern class={HERO_PATTERN} />
        <HeroPhoto />
        <div class={HERO_BODY}>
          <p class="text-caption font-bold text-hero-muted">دوره تمام شد</p>
          <h2 class="mt-1 text-h2 font-black">هر {faNum(allLessons.length)} درس را تمام کردی! 🎉</h2>
          <p class="mt-1 text-caption text-hero-muted">حالا با مرور روزانه واژه‌ها را تازه نگه دار.</p>
          <Button as="a" href="#/practice" variant="onHero" size="lg" class="mt-5 w-full sm:w-auto md:self-start">رفتن به مرور</Button>
        </div>
      </section>
    );
  }

  const lesson = lessonOf(nx.l, nx.h);
  return (
    <section aria-labelledby="continue-title" class={HERO}>
      <ArchPattern class={HERO_PATTERN} />
      <HeroPhoto />
      <div class={HERO_BODY}>
        <p class="text-caption font-bold text-hero-muted">{nx.resume ? 'ادامه یادگیری' : started ? 'درس بعدی تو' : 'شروع یادگیری'}</p>
        <p class="mt-3 text-caption font-semibold text-hero-muted md:mt-1">
          {LEVELS[nx.l].short} · {LEVELS[nx.l].name} — درس {faNum(nx.h)}
        </p>
        <h2 id="continue-title" class="mt-1 text-h2 font-black">{lesson.t}</h2>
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
          class="mt-5 w-full sm:w-auto md:self-start"
        >
          {nx.resume ? 'ادامه درس' : started ? 'شروع درس بعدی' : 'شروع اولین درس'}
          <ArrowLeft size={20} aria-hidden="true" />
        </Button>
      </div>
    </section>
  );
}

/* ───────────── Learning paths ───────────── */

/** Phones: compact icon cards. */
function PathCard({ to, icon: Icon, tone, title, meta: m, wide, children }) {
  return (
    <a href={to} class={cx(CARD, 'flex gap-3 p-4 hover:border-line-strong hover:shadow-sm', wide ? 'col-span-2 items-center' : 'flex-col', PRESS)}>
      <span class={cx('grid size-11 shrink-0 place-items-center rounded-md', TONE_SOFT[tone])}>
        <Icon size={22} strokeWidth={1.8} />
      </span>
      <span class="min-w-0 flex-1">
        <span class="block text-body-lg font-extrabold">{title}</span>
        <span class="block text-caption text-muted">{m}</span>
      </span>
      {children}
    </a>
  );
}

/** Tablet/desktop: photo cards — a Beirut scene on top, the path underneath. */
function PhotoPathCard({ to, icon: Icon, tone, title, meta: m, photo }) {
  return (
    <a href={to} class={cx(CARD, 'group flex flex-col overflow-hidden hover:border-line-strong hover:shadow-md', PRESS)}>
      <span class="relative block aspect-16/10 overflow-hidden bg-sunken">
        <img
          src={photo.src}
          alt={photo.alt}
          loading="lazy"
          decoding="async"
          class="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
        />
        <span aria-hidden="true" class="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/45 to-transparent" />
      </span>
      <span class="flex items-start gap-3 p-4">
        <span class={cx('grid size-10 shrink-0 place-items-center rounded-md', TONE_SOFT[tone])}>
          <Icon size={20} strokeWidth={1.8} />
        </span>
        <span class="min-w-0 flex-1">
          <span class="block text-body-lg font-extrabold">{title}</span>
          <span class="block text-caption text-muted">{m}</span>
        </span>
      </span>
    </a>
  );
}

function LearningPaths() {
  const grammarCount = allLessons.reduce((a, ls) => a + ls.secs.filter((s) => s.k === 'g').length, 0);
  const dialogCount = allLessons.reduce((a, ls) => a + ls.secs.filter((s) => s.k === 'd' || s.k === 'p').length, 0);
  const paths = {
    words: { to: '#/words', icon: Languages, tone: 'brand', title: 'واژه‌آموزی', meta: `${faNum(meta.total)} واژه، عبارت و جمله؛ بر اساس موضوع و درس`, photo: PHOTOS.gemmayzeh },
    learn: { to: '#/learn', icon: BookOpen, tone: 'secondary', title: 'درس‌نامه‌ها', meta: `${faNum(allLessons.length)} درس در ۳ سطح`, photo: PHOTOS.oldHouse },
    grammar: { to: '#/grammar', icon: ScrollText, tone: 'accent', title: 'گرامر', meta: `${faNum(grammarCount)} نکته‌ی کوتاه`, photo: PHOTOS.shutters },
    reading: { to: '#/reading', icon: Headphones, tone: 'neutral', title: 'خواندن و شنیدن', meta: `${faNum(dialogCount)} گفتگو و متن با ترجمه`, photo: PHOTOS.corniche },
  };
  return (
    <section aria-label="مسیرهای یادگیری">
      <div class="grid grid-cols-2 gap-3 md:hidden">
        <PathCard {...paths.learn} />
        <PathCard {...paths.words} />
        <PathCard {...paths.grammar} />
        <PathCard {...paths.reading} />
      </div>
      <div class="hidden gap-5 md:grid md:grid-cols-2 xl:grid-cols-4">
        <PhotoPathCard {...paths.learn} />
        <PhotoPathCard {...paths.words} />
        <PhotoPathCard {...paths.grammar} />
        <PhotoPathCard {...paths.reading} />
      </div>
    </section>
  );
}

/* ───────────── Quick access: Leitner and My Words ───────────── */

function QuickAccess() {
  const due = dueIds().length;
  const saved = Object.keys(useSavedIds()).length;
  const Item = ({ to, icon: Icon, tone, title, sub }) => (
    <a href={to} class={cx('flex flex-1 items-center gap-3 p-4', PRESS)}>
      <span class={cx('grid size-11 shrink-0 place-items-center rounded-md', TONE_SOFT[tone])}>
        <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span class="min-w-0">
        <span class="block font-extrabold">{title}</span>
        <span class="block text-caption text-muted">{sub}</span>
      </span>
    </a>
  );
  return (
    <section aria-label="دسترسی سریع" class={cx(CARD, 'flex divide-x divide-x-reverse divide-line')}>
      <Item to="#/practice" icon={Layers} tone="accent" title="لایتنر" sub={due ? `${faNum(due)} کلمه برای مرور` : 'مرور روزانه'} />
      <Item to="#/saved" icon={Bookmark} tone="brand" title="کلمات من" sub={saved ? `${faNum(saved)} کلمه` : 'کلمه‌های ذخیره‌شده'} />
    </section>
  );
}

/* ───────────── Photo credits (the licences require naming the photographers) ───────────── */

function PhotoCredits() {
  return (
    <details class="hidden text-caption text-muted md:block">
      <summary class="w-fit cursor-pointer rounded-sm hover:text-ink">عکس‌ها از ویکی‌مدیا کامنز</summary>
      <ul class="mt-2 space-y-1">
        {Object.values(PHOTOS).map((p) => (
          <li key={p.src}>
            {p.place}:{' '}
            <a href={p.page} target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 hover:text-ink" dir="ltr">
              {p.author} · {p.license}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

/* ───────────── Screen ───────────── */
// Calm home: greeting, continue-learning hero, quick access to Leitner + My Words, then the four paths.

export default function Home() {
  return (
    <Page wide class="pb-6 md:pb-10">
      <HomeHeader />
      <Greeting />
      <div class="space-y-4 md:space-y-6">
        <ContinueCard />
        <QuickAccess />
        <LearningPaths />
        <PhotoCredits />
      </div>
    </Page>
  );
}
