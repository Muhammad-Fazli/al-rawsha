import { useEffect, useRef, useState } from 'preact/hooks';
import { ArrowRight, CheckCheck, RotateCcw, SendHorizontal } from 'lucide-preact';
import { CAST, chatCast } from '../lib/cast.js';
import { faNum } from '../lib/text.js';
import { CastAvatar } from './CastAvatar.jsx';
import { SpeakButton } from './SpeakButton.jsx';
import { cx, PRESS } from './ui.jsx';

const TYPING_MS = 2000;
const clock = (i) => {
  const m = 18 * 60 + 40 + i;
  return `${faNum(Math.floor(m / 60))}:${faNum(String(m % 60).padStart(2, '0'))}`;
};

function Dots() {
  return (
    <span class="inline-flex items-center gap-1" aria-hidden="true">
      {[0, 1, 2].map((k) => (
        <span key={k} class="size-1.5 animate-bounce rounded-full bg-current" style={{ animationDelay: `${k * 150}ms` }} />
      ))}
    </span>
  );
}

const Name = ({ id, class: c }) => <span lang={CAST[id].ar ? 'ar' : undefined} class={c}>{CAST[id].name}</span>;

/**
 * A dialogue as a Telegram-style chat. The learner taps to get the next message: when the other person
 * is about to write, their name shows «در حال تایپ…» in the header for two seconds, then the message arrives.
 * The learner's own lines (Nima) are sent at once.
 * `full`: the chat fills the screen like the Telegram app, with a back button (`onBack`) in its header.
 */
export function ChatDialogue({ lines, cast, showFa, full = false, onBack, title }) {
  const { ids, me, speaker } = chatCast(cast);
  const [n, setN] = useState(0); // messages shown
  const [typing, setTyping] = useState(null); // speaker index while «typing»
  const timer = useRef(0);
  const end = useRef(null);
  const touched = useRef(false);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (touched.current) end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [n, typing]);

  const who = (i) => speaker(lines[i], i);
  const done = n >= lines.length;
  const next = () => {
    if (typing !== null || done) return;
    touched.current = true;
    const s = who(n);
    if (s === me) return setN(n + 1);
    setTyping(s);
    timer.current = setTimeout(() => {
      setTyping(null);
      setN((x) => x + 1);
    }, TYPING_MS);
  };
  const showAll = () => {
    clearTimeout(timer.current);
    touched.current = true;
    setTyping(null);
    setN(lines.length);
  };
  const restart = () => {
    clearTimeout(timer.current);
    touched.current = false;
    setTyping(null);
    setN(0);
  };

  // Header contact: whoever is typing, else the last other person who wrote, else the first other person.
  let contact = ids.findIndex((_, k) => k !== me);
  for (let i = n - 1; i >= 0; i--) if (who(i) !== me) { contact = who(i); break; }
  if (typing !== null) contact = typing;
  const cid = ids[contact];
  const group = ids.length > 2;

  return (
    <div
      class={cx('flex flex-col overflow-hidden bg-[#0f1822] text-white', full ? 'fixed inset-0 z-50' : 'rounded-2xl border border-[#2a3646] shadow-sm')}
      role="group"
      aria-label={title ? `گفتگو: ${title}` : 'گفتگو'}
    >
      <div class={cx('flex shrink-0 items-center gap-3 bg-[#17212d] py-2.5', full ? 'px-2 pt-[max(0.625rem,env(safe-area-inset-top))]' : 'px-4')}>
        {full && (
          <button type="button" onClick={onBack} aria-label="بازگشت به درس" class={cx('grid size-10 shrink-0 place-items-center rounded-full text-white/80 hover:bg-white/10', PRESS)}>
            <ArrowRight size={22} aria-hidden="true" />
          </button>
        )}
        <CastAvatar id={cid} size="size-10" />
        <div class="min-w-0 flex-1">
          <p class="truncate text-body font-bold leading-tight"><Name id={cid} /></p>
          <p class={cx('flex items-center gap-1.5 text-caption', typing !== null ? 'text-[#7cc5ff]' : 'text-white/50')} aria-live="polite">
            {typing !== null ? (
              <>
                در حال تایپ <Dots />
              </>
            ) : (
              'آنلاین'
            )}
          </p>
        </div>
        {n > 0 && (
          <button type="button" onClick={restart} aria-label="شروع دوباره" class={cx('grid size-9 place-items-center rounded-full text-white/60 hover:bg-white/10', PRESS)}>
            <RotateCcw size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      <div
        class={cx('space-y-2 px-3 py-4', full ? 'flex-1 overflow-y-auto md:px-[max(0.75rem,calc((100%-42rem)/2))]' : 'min-h-56')}
        style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.05) 1.2px, transparent 1.2px)', backgroundSize: '18px 18px' }}
      >
        {n === 0 && typing === null && <p class="py-12 text-center text-caption text-white/45">برای دیدن اولین پیام، پایین را بزن</p>}
        {lines.slice(0, n).map((ln, i) => {
          const s = who(i);
          const mine = s === me;
          const id = ids[s];
          const first = i === 0 || who(i - 1) !== s;
          return (
            <div key={i} class={cx('flex items-end gap-2 animate-fade-up', !mine && 'flex-row-reverse')}>
              {!mine && (first ? <CastAvatar id={id} size="size-8" /> : <span class="size-8 shrink-0" aria-hidden="true" />)}
              <div class={cx('min-w-0 max-w-[80%] px-3.5 py-2 rounded-2xl', mine ? 'bg-[#5b5fd6] rounded-se-md' : 'bg-[#2a3441] rounded-ss-md')}>
                {group && !mine && first && <Name id={id} class="mb-0.5 block text-caption font-bold" />}
                <div class="flex items-start gap-1.5">
                  <p lang="ar" class="flex-1 text-ar font-semibold">{ln.ar}</p>
                  <SpeakButton text={ln.ar} size="sm" class="-me-1.5 -mt-0.5 !bg-white/15 !text-white/80" />
                </div>
                {showFa && <p class="mt-0.5 text-body text-white/70">{ln.fa}</p>}
                <p class="mt-1 flex items-center justify-end gap-1 text-label text-white/55">
                  {clock(i)}
                  {mine && <CheckCheck size={14} aria-hidden="true" />}
                </p>
              </div>
            </div>
          );
        })}
        {typing !== null && (
          <div class="flex items-end gap-2 flex-row-reverse" aria-hidden="true">
            <CastAvatar id={ids[typing]} size="size-8" />
            <div class="rounded-2xl rounded-ss-md bg-[#2a3441] px-4 py-3 text-white/70">
              <Dots />
            </div>
          </div>
        )}
        <div ref={end} />
      </div>

      <div class={cx('flex shrink-0 items-center gap-2 bg-[#17212d] px-3 py-2.5', full && 'pb-[max(0.625rem,env(safe-area-inset-bottom))]')}>
        {done ? (
          <button type="button" onClick={restart} class={cx('flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-white/10 text-body font-semibold', PRESS)}>
            <RotateCcw size={18} aria-hidden="true" /> گفتگو تمام شد؛ از اول
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={next}
              disabled={typing !== null}
              class={cx('flex h-11 flex-1 items-center rounded-full bg-[#0f1822] px-4 text-start text-body text-white/45 ring-1 ring-white/10', PRESS)}
            >
              {typing !== null ? 'منتظر پیام…' : 'پیام بعدی…'}
            </button>
            <button type="button" onClick={showAll} class="h-11 shrink-0 rounded-full px-3 text-caption font-semibold text-white/60 hover:bg-white/10">
              نمایش همه
            </button>
            <button
              type="button"
              onClick={next}
              disabled={typing !== null}
              aria-label="پیام بعدی"
              class={cx('grid size-11 shrink-0 place-items-center rounded-full bg-[#5b5fd6] text-white disabled:opacity-50', PRESS)}
            >
              <SendHorizontal size={20} class="-scale-x-100" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
