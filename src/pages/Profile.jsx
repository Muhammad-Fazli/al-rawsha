import { useState } from 'preact/hooks';
import { ChevronDown, Flame, Info, LogIn, Sparkles, WifiOff } from 'lucide-preact';
import { ArchMark } from '../components/Brand.jsx';
import { ImportPrompt } from '../components/ImportPrompt.jsx';
import { fullName, PhotoControls, ProfileDetails } from '../components/ProfileDetails.jsx';
import { Page, TopBar } from '../components/AppShell.jsx';
import { Button, CARD, cx, ProgressBar, ProgressRing } from '../components/ui.jsx';
import { allLessons, meta } from '../lib/data.js';
import { apiEnabled } from '../lib/api.js';
import { importPending } from '../lib/me.js';
import { courseProgress, learnedCount, personalLocked, POINTS, resetAll, stageOf, streak, useCards, useStore } from '../lib/store.js';
import { faNum, formatPhone, LEVELS } from '../lib/text.js';

function Row({ icon: Icon, title, children, as: Tag = 'div', ...rest }) {
  return (
    <Tag class="flex min-h-14 items-center gap-3 px-4 py-3" {...rest}>
      <Icon size={20} class="shrink-0 text-muted" aria-hidden="true" />
      <span class="flex-1 font-semibold">{title}</span>
      {children}
    </Tag>
  );
}

/** Avatar choices. Images are bundled under public/avatars (offline-safe). */
export const AVATARS = [
  { k: 'arch', label: 'طاق' },
  { k: '07-falcon', label: 'شاهین' },
  { k: '01-tea', label: 'چای نعناع' },
  { k: '02-dallah', label: 'دلّه' },
  { k: '03-tagine', label: 'تاجین' },
  { k: '04-lantern', label: 'فانوس' },
  { k: '05-oud', label: 'عود' },
  { k: '06-camel', label: 'شتر' },
  { k: '08-cat', label: 'گربه' },
  { k: '09-palm', label: 'نخل خرما' },
  { k: '10-dhow', label: 'قایق' },
  { k: '11-star', label: 'ستاره' },
  { k: '12-moon', label: 'ماه کویر' },
];

function Avatar({ a, photo, size = 'size-14' }) {
  if (photo) return <img src={photo} alt="" width="56" height="56" class={cx(size, 'rounded-full bg-sunken object-cover')} />;
  return a.k === 'arch' ? (
    <ArchMark class={size} />
  ) : (
    <img src={`./avatars/${a.k}.png`} alt="" width="56" height="56" class={cx(size, 'rounded-full bg-sunken')} />
  );
}

/* ───────────── Identity ───────────── */

function Identity({ current }) {
  const account = useStore('account');
  const profile = useStore('profile');
  const name = account.phone && fullName(profile);
  const online = apiEnabled && !!account.phone; // the photo lives on the server
  const [pick, setPick] = useState(false);
  return (
    <section class={cx(CARD, 'p-4')} aria-labelledby="who">
      <div class="flex items-center gap-4">
        <button
          type="button"
          onClick={() => setPick(!pick)}
          aria-expanded={pick}
          aria-controls="avatars"
          aria-label={`آواتار: ${current.label}. برای تغییر بزن`}
          class="relative shrink-0 rounded-full transition duration-150 active:scale-95"
        >
          <Avatar a={current} photo={account.phone && profile.photo_url} />
          <span class="absolute -bottom-0.5 -end-0.5 grid size-6 place-items-center border-2 border-surface bg-sunken text-muted rounded-full" aria-hidden="true">
            <ChevronDown size={14} class={cx('transition-transform duration-200', pick && 'rotate-180')} />
          </span>
        </button>
        <div class="min-w-0 flex-1">
          <h2 id="who" class="truncate text-body-lg font-extrabold">{name || 'زبان‌آموز الروشه'}</h2>
          {account.phone ? (
            <p class="text-caption text-muted" dir="ltr" lang="fa">
              {formatPhone(account.phone)}
            </p>
          ) : (
            <p class="text-caption text-muted">در حال یادگیری لهجه‌ی لبنانی</p>
          )}
        </div>
        {!account.phone && (
          <Button as="a" href="#/login" variant="soft" size="sm">
            <LogIn size={16} aria-hidden="true" /> ورود
          </Button>
        )}
      </div>

      {pick && (
        <div id="avatars" class="animate-fade-up">
        <div role="radiogroup" aria-label="انتخاب آواتار" class="mt-4 grid grid-cols-5 gap-2 border-t border-line pt-4 sm:grid-cols-7">
          {AVATARS.map((a) => {
            const on = current.k === a.k;
            return (
              <button
                key={a.k}
                type="button"
                role="radio"
                aria-checked={on ? 'true' : 'false'}
                aria-label={a.label}
                title={a.label}
                onClick={() => {
                  savePrefs({ avatar: a.k });
                  setPick(false);
                }}
                class={cx('grid aspect-square place-items-center rounded-full border-2 bg-surface transition-colors duration-150', on ? 'border-brand' : 'border-transparent hover:border-line-strong')}
              >
                <Avatar a={a} size="size-10" />
              </button>
            );
          })}
        </div>
        {online && <PhotoControls />}
        </div>
      )}
    </section>
  );
}

/* ───────────── Growth: score, stage, course progress ───────────── */

function Growth() {
  useStore('progress');
  const score = useStore('score');
  const course = courseProgress(allLessons.length);
  const st = stageOf(score.total);

  return (
    <section class={cx(CARD, 'mt-4 p-5')} aria-labelledby="growth">
      <h2 id="growth" class="sr-only">رشد من</h2>
      <div class="flex items-center gap-5">
        <div class="flex flex-col items-center gap-1.5">
          <ProgressRing pct={course.pct} size={120} stroke={10} label={`پیشرفت دوره: ${course.pct} درصد`}>
            <span class="text-h1 font-black leading-none">{faNum(course.pct)}٪</span>
          </ProgressRing>
          <span class="text-caption font-semibold text-muted">پیشرفت دوره</span>
        </div>

        <div class="min-w-0 flex-1">
          <p class="flex items-center gap-1.5 text-caption font-bold text-accent">
            <Sparkles size={15} aria-hidden="true" /> امتیاز
          </p>
          <p class="text-h1 font-black leading-tight">{faNum(score.total)}</p>
          <p class="mt-2 font-extrabold">
            مرحله {faNum(st.n)} · {st.name}
          </p>
          {st.next ? (
            <>
              <ProgressBar value={st.next.into} max={st.next.span} tone="accent" label="پیشرفت تا مرحله‌ی بعد" class="mt-2" />
              <p class="mt-1 text-caption text-muted">
                {faNum(st.next.need)} امتیاز تا مرحله {faNum(st.next.n)}
              </p>
            </>
          ) : (
            <p class="mt-1 text-caption text-muted">به بالاترین مرحله رسیدی!</p>
          )}
        </div>
      </div>
      <p class="mt-4 border-t border-line pt-3 text-caption text-muted">
        {faNum(course.done)} از {faNum(course.total)} درس تمام شده
        {course.done < course.total && ' · هر درس تمام‌شده دوره را جلو می‌برد.'}
      </p>
    </section>
  );
}

function Stats() {
  useCards();
  const progress = useStore('progress');
  const days = streak();
  const items = [
    [Object.keys(progress.done).length, 'درس تمام‌شده'],
    [learnedCount(), 'واژه‌ی یادگرفته'],
    [days, 'روز پیاپی'],
  ];
  return (
    <dl class={cx(CARD, 'mt-4 grid grid-cols-3 divide-x divide-x-reverse divide-line py-3 text-center')}>
      {items.map(([n, t], i) => (
        <div key={t} class="flex flex-col-reverse items-center">
          <dt class="text-caption text-muted">{t}</dt>
          <dd class="flex items-center gap-1 text-h2 font-black">
            {i === 2 && n > 0 && <Flame size={20} class="text-accent" aria-hidden="true" />}
            {faNum(n)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Transparent, small: how points are earned — and the course levels, kept separate from the growth stage. */
function Details() {
  const progress = useStore('progress');
  return (
    <details class={cx(CARD, 'group mt-4')}>
      <summary class="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 font-bold [&::-webkit-details-marker]:hidden">
        <span class="flex-1">امتیاز و سطح‌های دوره</span>
        <ChevronDown size={20} class="text-muted transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div class="space-y-4 border-t border-line px-4 pt-3 pb-4">
        <div>
          <p class="mb-1 text-caption font-bold text-muted">از کجا امتیاز می‌گیری؟</p>
          <ul class="space-y-1 text-body">
            <li class="flex justify-between"><span>تمام کردن هر درس</span><span class="font-bold">+{faNum(POINTS.lesson)}</span></li>
            <li class="flex justify-between"><span>تمام کردن یک دور تمرین فلش‌کارت</span><span class="font-bold">+{faNum(POINTS.practice)}</span></li>
            <li class="flex justify-between"><span>تمام کردن مرور روزانه</span><span class="font-bold">+{faNum(POINTS.review)}</span></li>
            <li class="flex justify-between"><span>هر واژه‌ای که «یادگرفته» شود</span><span class="font-bold">+{faNum(POINTS.word)}</span></li>
            <li class="flex justify-between"><span>اولین قبولی در آزمون هر درس</span><span class="font-bold">+{faNum(POINTS.quiz)}</span></li>
          </ul>
        </div>
        <div>
          <p class="mb-1 text-caption font-bold text-muted">سطح‌های دوره (با «مرحله»ی رشد تو فرق دارد)</p>
          <ul class="space-y-1 text-body">
            {meta.levels.map((lv) => {
              const d = lv.lessons.filter((x) => progress.done[`${lv.l}-${x.h}`]).length;
              return (
                <li key={lv.l} class="flex justify-between">
                  <span>
                    {LEVELS[lv.l].short} · {LEVELS[lv.l].name}
                  </span>
                  <span class="text-muted">
                    {faNum(d)} از {faNum(lv.lessons.length)} درس
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </details>
  );
}

/** For a guest: score, stage and streak belong to an account (D-10). */
function GuestGrowth() {
  return (
    <section class={cx(CARD, 'mt-4 flex items-center gap-4 p-5')} aria-labelledby="growth-guest">
      <Sparkles size={28} class="shrink-0 text-accent" aria-hidden="true" />
      <div class="min-w-0 flex-1">
        <h2 id="growth-guest" class="font-extrabold">امتیاز، مرحله و روزهای پیاپی</h2>
        <p class="mt-0.5 text-caption text-muted">با ورود، هر مرور و هر درس امتیاز می‌گیرد و پیشرفتت روی همه‌ی دستگاه‌ها می‌ماند.</p>
      </div>
      <Button as="a" href="#/login" variant="soft" size="sm">
        <LogIn size={16} aria-hidden="true" /> ورود
      </Button>
    </section>
  );
}

/* ───────────── Screen ───────────── */

export default function Profile() {
  const prefs = useStore('prefs');
  const account = useStore('account');
  useStore('profile');
  const [later, setLater] = useState(false);
  const current = AVATARS.find((a) => a.k === prefs.avatar) || AVATARS[0];

  return (
    <Page>
      <TopBar title="پروفایل" subtitle="رشد تو در یادگیری لهجه‌ی لبنانی" />

      {!later && importPending() && <ImportPrompt card onDone={() => setLater(true)} />}
      <Identity current={current} />
      {apiEnabled && account.phone && <ProfileDetails />}
      {personalLocked() ? (
        <GuestGrowth />
      ) : (
        <>
          <Growth />
          <Stats />
          <Details />
        </>
      )}

      <section class="mt-6" aria-labelledby="about">
        <h2 id="about" class="mb-2 px-1 text-caption font-bold text-muted">درباره</h2>
        <div class={cx(CARD, 'space-y-3 p-4 text-body')}>
          <p class="flex gap-2">
            <Info size={18} class="mt-1 shrink-0 text-muted" aria-hidden="true" />
            <span>
              سه سطح و {faNum(allLessons.length)} درس با {faNum(meta.total)} واژه و جمله؛ بر پایه‌ی جزوه‌های مدرس دوره و گفتگوهای گروه «شامی فارس». ترجمه‌ها فارسی است و ممکن است غلط تایپی کوچکی داشته باشد.
            </span>
          </p>
          <p class="flex gap-2">
            <WifiOff size={18} class="mt-1 shrink-0 text-muted" aria-hidden="true" />
            <span>بعد از اولین بازدید، همه‌ی درس‌ها و واژه‌ها بدون اینترنت هم در دسترس‌اند. پیشرفتت فعلاً فقط روی همین دستگاه ذخیره می‌شود.</span>
          </p>
        </div>
      </section>
    </Page>
  );
}
