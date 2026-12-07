import { useEffect, useRef, useState } from 'preact/hooks';
import { CalendarCheck, Check, CloudOff, LogIn, PartyPopper, RotateCcw, Sparkles, Undo2, X } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { Flashcard } from '../components/Flashcard.jsx';
import { LockedState } from '../components/Locked.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { Button, cx, PRESS, ProgressBar } from '../components/ui.jsx';
import { canUse } from '../lib/access.js';
import { useItems } from '../lib/data.js';
import { buildDeck, deckTitle } from '../lib/decks.js';
import { requireLogin } from '../lib/intent.js';
import { finishRound, grade as gradeOnAccount, newRound } from '../lib/leitner.js';
import { nextDueAt, personalLocked, POINTS } from '../lib/store.js';
import { faNum } from '../lib/text.js';

const GRADES = [
  { k: 'hard', label: 'بلد نبودم', icon: X, cls: 'border-line bg-surface text-danger' },
  { k: 'review', label: 'مرور دوباره', icon: Undo2, cls: 'border-line bg-surface text-accent' },
  { k: 'know', label: 'بلدم', icon: Check, cls: 'border-secondary bg-secondary text-canvas' },
];
const rtf = new Intl.RelativeTimeFormat('fa', { numeric: 'auto' });
function fromNow(ts) {
  const m = Math.round((ts - Date.now()) / 60000);
  if (m < 60) return rtf.format(Math.max(1, m), 'minute');
  const h = Math.round(m / 60);
  return h < 24 ? rtf.format(h, 'hour') : rtf.format(Math.round(h / 24), 'day');
}
const EMPTY_TALLY = { know: 0, review: 0, hard: 0, learned: 0 };

export default function Session({ query }) {
  const { state, data, retry } = useItems();
  const [deck, setDeck] = useState(null);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [tally, setTally] = useState(EMPTY_TALLY);
  const [earned, setEarned] = useState(0);
  const awardedRound = useRef(false);
  const round = useRef(null);
  const [verdict, setVerdict] = useState(null); // the server's answer for this round: { points, capped } | { pending }
  // A guest may play a free lesson's flashcards, but nothing is saved (D-33).
  const guest = personalLocked();
  // Leitner review (deck=due) is opened straight from Home, so it returns there (item 1).
  const back = query.deck === 'lesson' ? `/learn?l=${query.l}&open=${query.h}` : query.deck === 'due' ? '/' : '/practice';

  useEffect(() => {
    if (data) {
      setDeck(buildDeck(data, query));
      setI(0);
      setFlipped(false);
      setTally(EMPTY_TALLY);
      setEarned(0);
      setVerdict(null);
      awardedRound.current = false;
      round.current = newRound(query);
    }
  }, [data, query.deck, query.l, query.h]);

  const grade = (g) => {
    const item = deck[i];
    if (!item) return;
    const { learned } = guest ? { learned: false } : gradeOnAccount(item.id, g, round.current);
    if (learned) setEarned((e) => e + POINTS.word);
    setTally((t) => ({ ...t, [g]: t[g] + 1, learned: t.learned + (learned ? 1 : 0) }));
    // "hard" cards come back once more at the end of this session.
    if (g === 'hard' && deck.indexOf(item, i + 1) === -1) setDeck((d) => d.concat(item));
    setFlipped(false);
    setI((x) => x + 1);
  };

  // Keyboard: 1/2/3 to grade once the card is flipped.
  useEffect(() => {
    const on = (e) => {
      if (!flipped) return;
      const g = { 1: 'hard', 2: 'review', 3: 'know' }[e.key];
      if (g) grade(g);
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  });

  // One small reward per finished round: review (due cards) +5, free practice +10, within the daily cap.
  const roundDone = !!deck?.length && i >= deck.length;
  useEffect(() => {
    if (!roundDone || awardedRound.current || guest) return;
    awardedRound.current = true;
    const r = round.current;
    finishRound(r, query.deck).then((res) => {
      if (round.current !== r) return; // a new round started meanwhile
      setVerdict(res);
      if (res.points) setEarned((e) => e + res.points);
    });
  }, [roundDone]);

  const title = deckTitle(query);
  // Leitner, My Words and level decks are personal (D-10); only a free lesson deck is open to guests.
  if (guest && query.deck !== 'lesson') {
    return (
      <Page>
        <TopBar back={back} title={title} />
        <EmptyState icon={LogIn} title="مرور با لایتنر مال حساب توست." text="وارد شو تا کارت‌هایت ذخیره شوند، به‌موقع برای مرور برگردند و امتیاز بگیری." action={<Button onClick={() => requireLogin({ type: 'goto', reason: 'برای مرور با لایتنر وارد شو.' })}>ورود</Button>} />
      </Page>
    );
  }
  if (query.deck === 'lesson' && !canUse(+query.l, +query.h, 'flashcards')) {
    return <Page><TopBar back={back} title={title} /><LockedState title="فلش‌کارت این درس با اشتراک باز می‌شود" back={`#${back}`} backLabel="بازگشت به گام‌های درس" /></Page>;
  }
  if (state === 'error') return <Page><TopBar back={back} title={title} /><ErrorState onRetry={retry} /></Page>;
  if (!deck) return <Page><TopBar back={back} title={title} /><CardListSkeleton rows={1} /></Page>;

  if (!deck.length && query.deck === 'due') {
    const next = nextDueAt();
    return (
      <Page>
        <TopBar back={back} title={title} />
        <EmptyState
          icon={CalendarCheck}
          title="امروز مروری نداری."
          text={next ? `مرور بعدی ${fromNow(next)}.` : 'از درس‌ها واژه به لایتنر اضافه کن تا اینجا برای مرور بیایند.'}
          action={<Button as="a" href="#/" variant="secondary">بازگشت به خانه</Button>}
        />
      </Page>
    );
  }
  if (!deck.length) {
    return (
      <Page>
        <TopBar back={back} title={title} />
        <EmptyState title="کارتی برای این دسته نیست." text={query.deck === 'saved' ? 'اول چند واژه به «کلمات من» اضافه کن.' : 'دسته‌ی دیگری را امتحان کن.'} action={<Button as="a" href="#/practice" variant="secondary">بازگشت به تمرین</Button>} />
      </Page>
    );
  }

  const finished = i >= deck.length;
  const again = () => {
    setDeck(buildDeck(data, query));
    setI(0);
    setTally(EMPTY_TALLY);
    setEarned(0);
    setVerdict(null);
    awardedRound.current = false;
    round.current = newRound(query);
  };
  return (
    <Page>
      <TopBar back={back} title={title} subtitle={finished ? 'تمام شد' : `کارت ${faNum(i + 1)} از ${faNum(deck.length)}`} />
      <ProgressBar value={Math.min(i, deck.length)} max={deck.length} tone="secondary" label="پیشرفت جلسه" class="mb-5" />

      {finished ? (
        <section class="flex flex-col items-center py-10 text-center animate-fade-up">
          <span class="grid size-16 place-items-center bg-secondary-soft text-secondary rounded-full">
            <PartyPopper size={30} />
          </span>
          <h2 class="mt-4 text-h2 font-black">آفرین! این دور تمام شد.</h2>
          {earned > 0 && (
            <p class="mt-4 inline-flex h-9 items-center gap-1.5 bg-accent-soft px-4 font-black text-accent rounded-full animate-pop">
              <Sparkles size={16} aria-hidden="true" /> +{faNum(earned)} امتیاز
            </p>
          )}
          {tally.learned > 0 && <p class="mt-2 text-caption font-semibold text-secondary">{faNum(tally.learned)} واژه به مرحله‌ی «یادگرفته» رسید.</p>}
          {verdict?.capped && <p class="mt-2 text-caption text-muted">امتیاز دورهای امروزِ این نوع کامل گرفته شده؛ فردا دوباره امتیاز می‌گیری. مرور همچنان ثبت شد.</p>}
          {verdict?.pending && (
            <p class="mt-2 inline-flex items-center gap-1.5 text-caption text-muted">
              <CloudOff size={14} aria-hidden="true" /> ذخیره شد؛ امتیاز این دور بعد از وصل شدن به اینترنت حساب می‌شود.
            </p>
          )}
          {guest && (
            <div class="mt-5 w-full max-w-sm border border-line bg-surface p-4 text-start rounded-lg">
              <p class="font-bold">این دور ذخیره نشد.</p>
              <p class="mt-0.5 text-caption text-muted">وارد شو تا واژه‌ها در لایتنر بمانند، به‌موقع برای مرور برگردند و امتیاز بگیری.</p>
              <Button class="mt-3 w-full" onClick={() => requireLogin({ type: 'goto', reason: 'برای ذخیره‌ی مرورها و امتیاز وارد شو.' })}>
                <LogIn size={18} aria-hidden="true" /> ورود
              </Button>
            </div>
          )}
          <dl class="mt-6 grid w-full max-w-sm grid-cols-3 gap-2">
            {GRADES.slice().reverse().map((g) => (
              <div key={g.k} class="border border-line bg-surface p-3 rounded-md">
                <dt class="text-caption text-muted">{g.label}</dt>
                <dd class="text-h3 font-black">{faNum(tally[g.k])}</dd>
              </div>
            ))}
          </dl>
          <div class="mt-8 flex w-full max-w-sm flex-col gap-2">
            <Button size="lg" onClick={again}>
              <RotateCcw size={18} aria-hidden="true" /> یک دور دیگر
            </Button>
            <Button as="a" href={'#' + back} variant="secondary" size="lg">بازگشت</Button>
          </div>
        </section>
      ) : (
        <>
          <Flashcard key={`${deck[i].id}-${i}`} item={deck[i]} flipped={flipped} onFlip={() => setFlipped(!flipped)} onSwipe={(g) => (flipped ? grade(g) : setFlipped(true))} />
          <div class="mt-5 grid grid-cols-3 gap-2" aria-label="ارزیابی">
            {GRADES.map((g) => (
              <button
                key={g.k}
                type="button"
                disabled={!flipped}
                onClick={() => grade(g.k)}
                class={cx('flex h-16 flex-col items-center justify-center gap-0.5 text-body font-bold border rounded-lg disabled:opacity-40', g.cls, PRESS)}
              >
                <g.icon size={20} aria-hidden="true" />
                {g.label}
              </button>
            ))}
          </div>
          {!flipped && (
            <Button variant="secondary" size="lg" class="mt-3 w-full" onClick={() => setFlipped(true)}>
              نمایش معنی
            </Button>
          )}
        </>
      )}
    </Page>
  );
}
