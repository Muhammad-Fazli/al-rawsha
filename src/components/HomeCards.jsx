import { Flame } from 'lucide-preact';
import { AvatarButton } from './AvatarCircle.jsx';
import { CountryMenu } from './CountryMenu.jsx';
import { greetingAt } from '../lib/greetings.js';
import { streak, useStore } from '../lib/store.js';
import { faNum } from '../lib/text.js';

/**
 * The top of the home screen. The learner is greeted in Lebanese (by time of day), with its Persian reading and meaning;
 * a first-time visitor gets a short welcome in place of their name.
 */
export function HomeHeader({ isNew }) {
  const prefs = useStore('prefs');
  const account = useStore('account');
  const profile = useStore('profile');
  const photo = account.phone ? profile.photo_url : null;
  const days = streak();
  const greeting = greetingAt();
  const name = account.phone && profile.first_name;
  const line = isNew ? 'خوش آمدی! لهجه‌ی لبنانی را از صفر شروع می‌کنیم.' : `${greeting.pr} · ${greeting.fa}${name ? `، ${name}` : ''}`;
  return (
    <header class="flex items-center gap-3 py-3 md:py-5">
      <AvatarButton avatar={prefs.avatar} photo={photo} />
      <div class="min-w-0 flex-1">
        <h1 class="sr-only">الروشه — آموزش لهجه لبنانی برای فارسی‌زبانان</h1>
        <p lang="ar" class="text-ar-lg font-black leading-tight">{greeting.ar}</p>
        <p class="truncate text-caption text-muted">{line}</p>
      </div>
      {days > 0 && (
        <p class="flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1.5 text-caption font-bold text-accent" aria-label={`${faNum(days)} روز پشت سر هم`}>
          <Flame size={16} aria-hidden="true" />
          {faNum(days)}
        </p>
      )}
      <CountryMenu />
    </header>
  );
}
