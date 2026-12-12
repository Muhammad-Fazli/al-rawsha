import { useState } from 'preact/hooks';
import { ChevronLeft, Eye, Monitor, Moon, Sun, Trash2, Volume2 } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { ProfileDetails } from '../components/ProfileDetails.jsx';
import { Button, CARD, cx, PRESS } from '../components/ui.jsx';
import { apiEnabled } from '../lib/api.js';
import { savePrefs } from '../lib/me.js';
import { resetAll, useStore } from '../lib/store.js';
import { DEFAULT_VOICE, useSpeech, VOICE_CHOICE, VOICES } from '../lib/speech.js';
import { setTheme } from '../lib/theme.js';

function Row({ icon: Icon, title, to, children, as: Tag = 'div', ...rest }) {
  const body = (
    <>
      <Icon size={20} class="shrink-0 text-muted" aria-hidden="true" />
      <span class="flex-1 font-semibold">{title}</span>
      {children}
    </>
  );
  if (to) {
    return (
      <a href={to} class={cx('flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-sunken/60', PRESS)}>
        {body}
        <ChevronLeft size={18} class="text-muted" aria-hidden="true" />
      </a>
    );
  }
  return <Tag class="flex min-h-14 items-center gap-3 px-4 py-3" {...rest}>{body}</Tag>;
}

const THEMES = [
  ['system', 'سیستم', Monitor],
  ['light', 'روشن', Sun],
  ['dark', 'تیره', Moon],
];

export default function Settings({ query = {} }) {
  const prefs = useStore('prefs');
  const account = useStore('account');
  // The learner's details live on the server, so only a signed-in learner sees them. ?edit=1 comes from «تکمیل پروفایل».
  const showDetails = apiEnabled && !!account.phone;
  const [confirm, setConfirm] = useState(false);
  const { speak } = useSpeech();
  const voice = VOICES.some((v) => v.id === prefs.voice) ? prefs.voice : DEFAULT_VOICE;
  const pickVoice = (id) => {
    savePrefs({ voice: id });
    setTimeout(() => speak('الحمدلله', 'voice-preview'), 0); // short sample in the chosen voice
  };

  return (
    <Page>
      <TopBar back="/more" title="تنظیمات" />

      {showDetails && <ProfileDetails startEditing={query.edit === '1'} />}

      <section class={showDetails ? 'mt-6' : 'mt-2'} aria-labelledby="look">
        <h2 id="look" class="mb-2 px-1 text-caption font-bold text-muted">ظاهر و نمایش</h2>
        <div class={cx(CARD, 'divide-y divide-line')}>
          <div class="p-4">
            <p class="mb-2 font-semibold">حالت نمایش</p>
            <div role="radiogroup" aria-label="حالت نمایش" class="grid grid-cols-3 gap-1 p-1 bg-sunken rounded-lg">
              {THEMES.map(([k, t, Icon]) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={prefs.theme === k}
                  onClick={() => savePrefs({ theme: k })}
                  class={cx('flex h-11 items-center justify-center gap-1.5 font-bold rounded-md transition-colors duration-150', prefs.theme === k ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}
                >
                  <Icon size={16} aria-hidden="true" /> {t}
                </button>
              ))}
            </div>
          </div>
          <Row icon={Eye} title="نمایش ترجمه‌ی فارسی در درس‌ها">
            <button
              type="button"
              role="switch"
              aria-checked={prefs.showFa}
              aria-label="نمایش ترجمه"
              onClick={() => savePrefs({ showFa: !prefs.showFa })}
              class={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200', prefs.showFa ? 'bg-secondary' : 'bg-line-strong')}
            >
              <span class={cx('absolute top-1 size-5 bg-white rounded-full shadow-xs transition-[inset-inline-start] duration-200', prefs.showFa ? 'start-6' : 'start-1')} />
            </button>
          </Row>
        </div>
      </section>

      {VOICE_CHOICE && <section class="mt-6" aria-labelledby="voice">
        <h2 id="voice" class="mb-2 px-1 text-caption font-bold text-muted">صدای تلفظ</h2>
        <div class={cx(CARD, 'p-4')}>
          <p class="mb-2 flex items-center gap-2 font-semibold">
            <Volume2 size={20} class="text-muted" aria-hidden="true" /> صدای لبنانی کلمات
          </p>
          <div role="radiogroup" aria-label="صدای تلفظ" class="grid grid-cols-2 gap-1 p-1 bg-sunken rounded-lg">
            {VOICES.map((v) => (
              <button
                key={v.id}
                type="button"
                role="radio"
                aria-checked={voice === v.id}
                onClick={() => pickVoice(v.id)}
                class={cx('flex h-11 flex-col items-center justify-center font-bold rounded-md transition-colors duration-150', voice === v.id ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}
              >
                {v.label}
                <span class="text-caption font-normal">{v.hint}</span>
              </button>
            ))}
          </div>
        </div>
      </section>}

      <section class="mt-6">
        {!confirm ? (
          <Button variant="ghost" class="w-full text-danger" onClick={() => setConfirm(true)}>
            <Trash2 size={18} aria-hidden="true" /> پاک کردن پیشرفت و تنظیمات
          </Button>
        ) : (
          <div class={cx(CARD, 'p-4')} role="alertdialog" aria-labelledby="reset-q">
            <p id="reset-q" class="font-bold">همه‌ی پیشرفت، کلمات من و کارت‌های مرور پاک شود؟</p>
            <p class="text-caption text-muted">این کار قابل بازگشت نیست.</p>
            <div class="mt-3 grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setConfirm(false)}>انصراف</Button>
              <Button variant="danger" onClick={() => { resetAll(); setTheme('system'); setConfirm(false); }}>پاک کن</Button>
            </div>
          </div>
        )}
      </section>
    </Page>
  );
}
