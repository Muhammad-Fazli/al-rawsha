import { ArrowLeft, BookOpen, Bookmark, CircleCheckBig, Flame, Headphones, Languages, Layers, MapPin, Moon, ScrollText, Search, Sun, Sparkles } from 'lucide-preact';
import { Logo, ArchPattern } from '../components/Brand.jsx';
import { Page } from '../components/AppShell.jsx';
import { SpeakButton } from '../components/SpeakButton.jsx';
import { SaveButton } from '../components/WordActions.jsx';
import { Button, CARD, cx, IconButton, LevelBadge, PRESS, ProgressBar, SectionHeader, Skeleton, TONE_SOFT } from '../components/ui.jsx';
import { allLessons, lessonOf, meta, useItems, wordOfDay } from '../lib/data.js';
import { canUse } from '../lib/access.js';
import { PHOTOS } from '../lib/photos.js';
import { href } from '../lib/router.js';
import { courseProgress, dueIds, nextDueAt, streak, useStore } from '../lib/store.js';
import { useSavedIds } from '../lib/mywords.js';
import { faNum, greeting, greetingAr, LEVELS } from '../lib/text.js';
import { resolvedTheme, toggleTheme } from '../lib/theme.js';

// Layout: phones keep the compact, single-column home (unchanged).
// From md (tablet) up the home becomes a photo-led page: a Raouché hero with the greeting inside,
// review + word of the day side by side, and learning paths as photo cards of Beirut.

const rtf = new Intl.RelativeTimeFormat('fa', { numeric: 'auto' });
function ago(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'همین الان';
  if (m < 60) return rtf.format(-m, 'minute');
  const h = Math.round(m / 60);
  if (h < 24) return rtf.format(-h, 'hour');
  return rtf.format(-Math.round(h / 24), 'day');
}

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
        <IconButton label="جستجو" as="a" href="#/search">
          <Search size={22} />
        </IconButton>
        <IconButton label={dark ? 'حالت روز' : 'حالت شب'} onClick={toggleTheme}>
          {dark ? <Sun size={22} /> : <Moon size={22} />}
        </IconButton>
      </div>
    </header>
  );
}

function StreakLine({ started, class: c }) {
  const days = streak();
  return (
    <p class={cx('mt-1 flex items-center gap-1.5', c)}>
      {days > 0 ? (
        <>
          <Flame size={18} class="text-accent" aria-hidden="true" />
          {faNum(days)} روز پشت سر هم تمرین کردی. ادامه بده!
        </>
      ) : started ? (
        'امروز چند دقیقه وقت بگذار؛ همین کافی است.'
      ) : (
        'از اولین درس شروع کن؛ هر درس حدود ۱۵ دقیقه است.'
      )}
    </p>
  );
}

/** Phones: the greeting sits above the hero card. Tablet/desktop: it moves into the photo hero (HeroGreeting). */
function Greeting({ started }) {
  return (
    <section class="pt-2 pb-5 md:hidden" aria-labelledby="greet">
      <p lang="ar" class="text-ar text-accent">{greetingAr()}</p>
      <h1 id="greet" class="text-h1 font-black">{greeting()}!</h1>
      <StreakLine started={started} class="text-muted" />
    </section>
  );
}

function HeroGreeting({ started }) {
  return (
    <div class="mb-6 hidden border-b border-white/15 pb-6 md:block">
      <p lang="ar" class="text-ar-lg font-bold text-hero-muted">{greetingAr()}</p>
      <h1 class="text-display font-black">{greeting()}!</h1>
      <StreakLine started={started} class="text-body-lg text-hero-muted" />
    </div>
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
      <p class="absolute bottom-4 left-4 hidden items-center gap-1 bg-black/40 px-3 py-1 text-caption text-white backdrop-blur-sm rounded-full md:flex">
        <MapPin size={14} aria-hidden="true" />
        {p.place}
      </p>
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
          <HeroGreeting started={started} />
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
        <HeroGreeting started={started} />
        <p class="text-caption font-bold text-hero-muted">{nx.resume ? 'ادامه یادگیری' : started ? 'درس بعدی تو' : 'شروع یادگیری'}</p>
        <p class="mt-3 text-caption font-semibold text-hero-muted md:mt-1">
          {LEVELS[nx.l].short} · {LEVELS[nx.l].name} — درس {faNum(nx.h)}
        </p>
        <h2 id="continue-title" class="mt-1 text-h2 font-black">{lesson.t}</h2>
        <p class="mt-1 text-caption text-hero-muted">
          {nx.resume && progress.last ? `آخرین بار اینجا بودی · ${ago(progress.last.at)}` : `${faNum(lesson.secs.length)} بخش · حدود ۱۵ دقیقه`}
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
        <span class="absolute bottom-2.5 left-3 text-label text-white/90">{photo.place}</span>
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
    <section aria-labelledby="paths">
      <SectionHeader id="paths" title="مسیرهای یادگیری" />
      <div class="grid grid-cols-2 gap-3 md:hidden">
        <PathCard wide {...paths.words}>
          <span lang="ar" class="hidden text-ar-lg font-bold text-brand sm:block" aria-hidden="true">كيفك؟</span>
        </PathCard>
        <PathCard {...paths.learn} />
        <PathCard {...paths.grammar} />
        <PathCard wide {...paths.reading} />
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

/* ───────────── Today's review ───────────── */

const rtfFuture = new Intl.RelativeTimeFormat('fa', { numeric: 'auto' });
function inTime(ts) {
  const h = Math.round((ts - Date.now()) / 3600000);
  return h < 24 ? rtfFuture.format(Math.max(1, h), 'hour') : rtfFuture.format(Math.round(h / 24), 'day');
}

function DailyReview() {
  const cards = useStore('srs').cards;
  const savedIds = useSavedIds();
  const due = dueIds().length;
  const inBox = Object.keys(cards).length;
  const savedOutside = Object.keys(savedIds).filter((id) => !cards[id]).length;
  const next = nextDueAt();

  let icon = Layers;
  let tone = 'accent';
  let title, text, cta;
  if (due) {
    title = `${faNum(due)} کلمه برای مرور داری`;
    text = 'چند دقیقه مرور، واژه‌ها را در حافظه نگه می‌دارد.';
    cta = <Button as="a" href="#/practice/session?deck=due" size="sm">شروع مرور</Button>;
  } else if (inBox) {
    icon = CircleCheckBig;
    tone = 'secondary';
    title = 'مرور امروز انجام شد';
    text = next ? `مرور بعدی ${inTime(next)}.` : 'آفرین!';
  } else if (savedOutside) {
    icon = Bookmark;
    tone = 'brand';
    title = `${faNum(savedOutside)} کلمه در کلمات من`;
    text = 'به لایتنر بفرستشان تا مرور روزانه شروع شود.';
    cta = <Button as="a" href="#/saved" variant="secondary" size="sm">مشاهده</Button>;
  } else {
    title = 'مرور روزانه';
    text = 'واژه‌ها را به لایتنر اضافه کن تا هر روز مرورشان کنی.';
    cta = <Button as="a" href="#/practice" variant="secondary" size="sm">شروع</Button>;
  }
  const Icon = icon;
  return (
    <section class={cx(CARD, 'flex items-center gap-4 p-4 md:h-full md:flex-col md:items-start md:gap-3 md:p-5')} aria-labelledby="daily-title">
      <span class={cx('grid size-12 shrink-0 place-items-center rounded-md', TONE_SOFT[tone])}>
        <Icon size={24} aria-hidden="true" />
      </span>
      <div class="min-w-0 flex-1 md:flex-none">
        <h2 id="daily-title" class="font-extrabold md:text-h3">{title}</h2>
        <p class="text-caption text-muted md:mt-1 md:text-body">{text}</p>
      </div>
      {cta && <div class="md:mt-auto md:pt-2">{cta}</div>}
    </section>
  );
}

function WordOfDay() {
  const { state, data } = useItems();
  if (state !== 'ready') {
    return (
      <div class={cx(CARD, 'p-5 md:h-full')} aria-busy="true">
        <Skeleton class="h-4 w-24" />
        <Skeleton class="mt-4 h-9 w-32" />
        <Skeleton class="mt-2 h-4 w-40" />
        <Skeleton class="mt-4 h-12 w-full" />
      </div>
    );
  }
  const w = wordOfDay(data);
  return (
    <article class={cx(CARD, 'p-5 md:h-full')} aria-labelledby="wod">
      <div class="flex items-center justify-between">
        <p id="wod" class="flex items-center gap-1.5 text-caption font-bold text-accent">
          <Sparkles size={16} aria-hidden="true" /> واژه‌ی امروز
        </p>
        <LevelBadge l={w.l} />
      </div>
      <div class="mt-3 flex items-center gap-1">
        <a href={href(`/word/${w.id}`)} class="min-w-0 flex-1 rounded-md hover:text-brand">
          <span lang="ar" class="block text-ar-lg font-bold">{w.a}</span>
          <span class="block text-body-lg">{w.m}</span>
        </a>
        <SpeakButton text={w.a} />
        <SaveButton item={w} />
      </div>
      <p lang="ar" class="mt-3 border-s-2 border-secondary bg-sunken px-3 py-2 text-ar-sm rounded-sm">{w.e[0]}</p>
    </article>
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
// Priority: 1) continue learning  2) today's review  3) progress (inside the hero)  4) paths  5) word of the day.
// Phones keep that order top to bottom. On md+ the review and word of the day share a row under the hero,
// and the photo paths follow (CSS order), so the first screen answers "what now?".

export default function Home() {
  const progress = useStore('progress');
  return (
    <Page wide class="pb-6 md:pb-10">
      <HomeHeader />
      <Greeting started={!!progress.last} />
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
        <div class="md:col-span-2">
          <ContinueCard />
        </div>
        <div>
          <DailyReview />
        </div>
        <div class="mt-4 md:order-1 md:col-span-2 md:mt-4">
          <LearningPaths />
        </div>
        <div class="mt-4 md:mt-0">
          <WordOfDay />
        </div>
        <div class="md:order-2 md:col-span-2">
          <PhotoCredits />
        </div>
      </div>
    </Page>
  );
}
