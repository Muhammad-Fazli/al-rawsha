import { useEffect, useRef, useState } from 'preact/hooks';
import { CalendarCheck, LogIn } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { useKey } from '../hooks/useKey.js';
import { Flashcard } from '../components/Flashcard.jsx';
import { GradeBar } from '../components/session/GradeBar.jsx';
import { RoundSummary } from '../components/session/RoundSummary.jsx';
import { CardListSkeleton, EmptyState, ErrorState, LessonGuard } from '../components/States.jsx';
import { Button, ProgressBar } from '../components/ui.jsx';
import { canUse } from '../lib/access.js';
import { useItems } from '../lib/data.js';
import { buildDeck, deckTitle } from '../lib/decks.js';
import { requireLogin } from '../lib/intent.js';
import { finishRound, grade as gradeOnAccount, newRound } from '../lib/leitner.js';
import { nextDueAt, personalLocked, POINTS } from '../lib/store.js';
import { relativeTime } from '../lib/time.js';
import { STR } from '../lib/strings.js';
import { faNum } from '../lib/text.js';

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
  useKey((e) => {
    if (!flipped) return;
    const g = { 1: 'hard', 2: 'review', 3: 'know' }[e.key];
    if (g) grade(g);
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
    return <Page><TopBar back={back} title={title} /><LessonGuard locked={{ title: STR.lockedFlashcards, back: `#${back}`, label: STR.backToLessonSteps }} /></Page>;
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
          text={next ? `مرور بعدی ${relativeTime(next)}.` : 'از درس‌ها واژه به لایتنر اضافه کن تا اینجا برای مرور بیایند.'}
          action={<Button as="a" href="#/" variant="secondary">{STR.backToHome}</Button>}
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
        <RoundSummary earned={earned} tally={tally} verdict={verdict} guest={guest} back={back} onAgain={again} />
      ) : (
        <>
          <Flashcard key={`${deck[i].id}-${i}`} item={deck[i]} flipped={flipped} onFlip={() => setFlipped(!flipped)} onSwipe={(g) => (flipped ? grade(g) : setFlipped(true))} />
          <GradeBar flipped={flipped} onGrade={grade} />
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
