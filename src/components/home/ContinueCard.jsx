import { ArrowLeft } from 'lucide-preact';
import { Button, ProgressBar } from '../ui.jsx';
import { allLessons, lessonOf } from '../../lib/data.js';
import { canUse } from '../../lib/access.js';
import { PHOTOS } from '../../lib/photos.js';
import { href } from '../../lib/router.js';
import { courseProgress, useStore } from '../../lib/store.js';
import { faNum, LEVELS, titleLang } from '../../lib/text.js';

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

export function ContinueCard() {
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
