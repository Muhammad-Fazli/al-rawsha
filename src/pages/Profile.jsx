import { useEffect, useState } from 'preact/hooks';
import { BookOpen, Flame, GraduationCap, LogIn, Pencil, Sparkles, UserRoundPen } from 'lucide-preact';
import { ArchPattern } from '../components/Brand.jsx';
import { AVATARS, Avatar } from '../components/AvatarCircle.jsx';
import { fullName } from '../components/ProfileDetails.jsx';
import { Page, TopBar } from '../components/AppShell.jsx';
import { WeekChart } from '../components/WeekChart.jsx';
import { Button, CARD, cx, TONE_SOFT } from '../components/ui.jsx';
import { apiEnabled } from '../lib/api.js';
import { grammarProgress } from '../lib/grammar.js';
import { moveDeviceDataToAccount, savePrefs } from '../lib/me.js';
import { href } from '../lib/router.js';
import { learnedCount, personalLocked, streak, useCards, useStore } from '../lib/store.js';
import { faNum } from '../lib/text.js';

/* ───────────── Identity: the green header card ───────────── */

function AvatarPicker({ current, onPicked }) {
  return (
    <div id="avatars" class={cx(CARD, 'mt-3 animate-fade-up rounded-2xl p-4')}>
      <p class="mb-3 text-caption font-bold text-muted">یک آواتار انتخاب کن</p>
      <div role="radiogroup" aria-label="انتخاب آواتار" class="grid grid-cols-5 gap-2 sm:grid-cols-7">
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
                onPicked();
              }}
              class={cx('grid aspect-square place-items-center rounded-full border-2 bg-surface transition-colors duration-150', on ? 'border-brand' : 'border-transparent hover:border-line-strong')}
            >
              <Avatar a={a} size="size-10" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Identity({ current }) {
  const account = useStore('account');
  const profile = useStore('profile');
  const name = account.phone && fullName(profile);
  // Details live on the server: a signed-in learner without a name is invited to complete them (in Settings).
  const canComplete = apiEnabled && !!account.phone && !name;
  const [pick, setPick] = useState(false);
  return (
    <>
      <section aria-labelledby="who" class="relative animate-rise overflow-hidden rounded-2xl bg-hero p-5 text-hero-ink">
        <ArchPattern class="pointer-events-none absolute inset-y-0 end-0 h-full w-1/2 text-white/10" />
        <div class="relative flex items-center gap-4">
          <button
            type="button"
            onClick={() => setPick(!pick)}
            aria-expanded={pick}
            aria-controls="avatars"
            aria-label={`آواتار: ${current.label}. برای تغییر بزن`}
            class="relative shrink-0 rounded-full ring-4 ring-white/20 transition duration-150 active:scale-95"
          >
            <Avatar a={current} photo={account.phone && profile.photo_url} size="size-16" />
            <span class="absolute -bottom-0.5 -end-0.5 grid size-6 place-items-center rounded-full bg-white text-on-hero-btn shadow-sm" aria-hidden="true">
              <Pencil size={12} strokeWidth={2.4} />
            </span>
          </button>
          <div class="min-w-0 flex-1">
            <h2 id="who" class="truncate text-h3 font-black">{name || 'زبان‌آموز الروشه'}</h2>
            <p class="text-caption text-hero-muted">در حال یادگیری لهجه‌ی لبنانی</p>
          </div>
          {!account.phone && (
            <Button as="a" href="#/login" variant="onHero" size="sm">
              <LogIn size={16} aria-hidden="true" /> ورود
            </Button>
          )}
        </div>
        {canComplete && (
          <Button as="a" href={href('/settings', { edit: 1 })} variant="onHero" size="sm" class="relative mt-4 w-full">
            <UserRoundPen size={16} aria-hidden="true" /> تکمیل پروفایل
          </Button>
        )}
      </section>
      {pick && <AvatarPicker current={current} onPicked={() => setPick(false)} />}
    </>
  );
}

/* ───────────── Growth: the week chart and four stat tiles ───────────── */

function StatTile({ icon: Icon, tone, value, label }) {
  return (
    <div class={cx(CARD, 'flex items-center gap-3 rounded-2xl p-3.5')}>
      <span class={cx('grid size-11 shrink-0 place-items-center rounded-xl', TONE_SOFT[tone])}>
        <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div class="flex min-w-0 flex-col-reverse">
        <dt class="truncate text-caption text-muted">{label}</dt>
        <dd class="text-h3 font-black leading-tight">{faNum(value)}</dd>
      </div>
    </div>
  );
}

function Stats() {
  useCards();
  const progress = useStore('progress');
  const stats = [
    { icon: GraduationCap, tone: 'secondary', value: Object.keys(progress.done).length, label: 'درس تمام‌شده' },
    { icon: Sparkles, tone: 'brand', value: learnedCount(), label: 'واژه‌ی یادگرفته' },
    { icon: BookOpen, tone: 'brand', value: Object.keys(grammarProgress()).length, label: 'درس گرامر' },
    { icon: Flame, tone: 'accent', value: streak(), label: 'روز پشت سر هم' },
  ];
  return (
    <dl class="mt-4 grid grid-cols-2 gap-3">
      {stats.map((s) => (
        <StatTile key={s.label} {...s} />
      ))}
    </dl>
  );
}

/** For a guest: the learner's progress belongs to an account (D-10). */
function GuestGrowth() {
  return (
    <section class={cx(CARD, 'mt-4 flex items-center gap-4 rounded-2xl p-5')} aria-labelledby="growth-guest">
      <Sparkles size={28} class="shrink-0 text-accent" aria-hidden="true" />
      <div class="min-w-0 flex-1">
        <h2 id="growth-guest" class="font-extrabold">پیشرفت روی همه‌ی دستگاه‌ها</h2>
        <p class="mt-0.5 text-caption text-muted">با ورود، پیشرفت، کلمات من و کارت‌های لایتنر روی همه‌ی دستگاه‌ها همراهت می‌ماند.</p>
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
  useStore('profile');
  useEffect(() => { moveDeviceDataToAccount(); }, []); // an earlier attempt that failed offline is retried
  const current = AVATARS.find((a) => a.k === prefs.avatar) || AVATARS[0];

  return (
    <Page>
      <TopBar title="پروفایل" subtitle="رشد تو در یادگیری لهجه‌ی لبنانی" />

      <Identity current={current} />
      {personalLocked() ? (
        <GuestGrowth />
      ) : (
        <>
          <Stats />
          <WeekChart />
        </>
      )}
    </Page>
  );
}
