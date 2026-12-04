import { useState } from 'preact/hooks';
import { ChevronDown, Flame, LogIn, Sparkles } from 'lucide-preact';
import { ArchMark } from '../components/Brand.jsx';
import { AVATARS, Avatar } from '../components/AvatarCircle.jsx';
import { ImportPrompt } from '../components/ImportPrompt.jsx';
import { fullName, PhotoControls, ProfileDetails } from '../components/ProfileDetails.jsx';
import { Page, TopBar } from '../components/AppShell.jsx';
import { Button, CARD, cx } from '../components/ui.jsx';
import { apiEnabled } from '../lib/api.js';
import { importPending } from '../lib/me.js';
import { learnedCount, personalLocked, streak, useCards, useStore } from '../lib/store.js';
import { faNum, formatPhone } from '../lib/text.js';

function Row({ icon: Icon, title, children, as: Tag = 'div', ...rest }) {
  return (
    <Tag class="flex min-h-14 items-center gap-3 px-4 py-3" {...rest}>
      <Icon size={20} class="shrink-0 text-muted" aria-hidden="true" />
      <span class="flex-1 font-semibold">{title}</span>
      {children}
    </Tag>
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

/** For a guest: the learner's progress belongs to an account (D-10). */
function GuestGrowth() {
  return (
    <section class={cx(CARD, 'mt-4 flex items-center gap-4 p-5')} aria-labelledby="growth-guest">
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
      {personalLocked() ? <GuestGrowth /> : <Stats />}
    </Page>
  );
}
