import { useEffect, useMemo, useState } from 'preact/hooks';
import { BookOpen, ChevronLeft, ListChecks, RotateCcw, Languages, Type } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { CastAvatar } from '../components/CastAvatar.jsx';
import { SpeakButton } from '../components/SpeakButton.jsx';
import { CardListSkeleton, EmptyState } from '../components/States.jsx';
import { Button, CARD, cx, PRESS } from '../components/ui.jsx';
import { hasChapter, loadChapter, saveChapterScore } from '../lib/books.js';
import { CAST } from '../lib/cast.js';
import { faNum } from '../lib/text.js';

const TABS = [
  { k: 'text', t: 'متن', icon: BookOpen },
  { k: 'words', t: 'واژه‌های مهم', icon: Type },
  { k: 'quiz', t: 'آزمون', icon: ListChecks },
];

const shuffle = (a) => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

function TextTab({ ch }) {
  const [showFa, setShowFa] = useState(true);
  const paragraphs = ch.paragraphs || [];
  return (
    <>
      <div class="mb-3 flex justify-end">
        <button
          type="button"
          onClick={() => setShowFa(!showFa)}
          aria-pressed={showFa}
          class={cx('inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-caption font-semibold', showFa ? 'bg-brand-soft text-brand' : 'bg-sunken text-muted', PRESS)}
        >
          <Languages size={16} aria-hidden="true" /> ترجمه‌ی فارسی
        </button>
      </div>
      {paragraphs.length > 0 && (
        <article class={cx(CARD, 'mb-4 space-y-4 p-4')}>
          {paragraphs.map((p, i) => (
            <div key={i}>
              <p lang="ar" dir="rtl" class="text-ar leading-loose">{p.ar}</p>
              {showFa && <p class="mt-1 text-body leading-relaxed text-muted">{p.fa}</p>}
            </div>
          ))}
        </article>
      )}
      <div class="space-y-4">
        {(ch.answers || []).map((a) => (
          <article key={a.who} class={cx(CARD, 'p-4')}>
            <header class="mb-2 flex items-center gap-3">
              <CastAvatar id={a.who} size="size-10" />
              <p lang="ar" class="flex-1 font-bold" style={{ color: CAST[a.who]?.bg[1] }}>{CAST[a.who]?.name || a.who}</p>
              <SpeakButton text={a.ar} size="sm" />
            </header>
            <p lang="ar" class="text-ar leading-loose">{a.ar}</p>
            {showFa && <p class="mt-2 border-t border-line pt-2 text-body leading-relaxed text-muted">{a.fa}</p>}
          </article>
        ))}
      </div>
    </>
  );
}

function WordsTab({ ch }) {
  return (
    <ul class="divide-y divide-line overflow-hidden border border-line bg-surface rounded-lg">
      {ch.words.map((w) => (
        <li key={w.a} class="flex min-h-14 items-center gap-3 px-4 py-2">
          <span lang="ar" class="min-w-0 flex-1 text-ar font-bold">{w.a}</span>
          <span class="max-w-[45%] text-end text-body text-muted">{w.m}</span>
          <SpeakButton text={w.a} size="sm" />
        </li>
      ))}
    </ul>
  );
}

/** Comprehension questions from the chapter, then «what does this word mean?» from its word list. */
function buildQuiz(ch) {
  const words = shuffle(ch.words).slice(0, 5);
  const vocab = words.map((w) => {
    const wrong = shuffle(ch.words.filter((x) => x.m !== w.m)).slice(0, 2).map((x) => x.m);
    const o = shuffle([w.m, ...wrong]);
    return { q: 'معنی این واژه چیست؟', ar: w.a, o, a: o.indexOf(w.m) };
  });
  return [...ch.quiz, ...vocab];
}

const isAr = (s) => /[يكة]/.test(s) && !/[یکپچژگ]/.test(s);

function QuizTab({ ch, book, n }) {
  const [seed, setSeed] = useState(0);
  const qs = useMemo(() => buildQuiz(ch), [ch, seed]);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);
  const [score, setScore] = useState(0);
  const restart = () => {
    setSeed(seed + 1);
    setI(0);
    setPick(null);
    setScore(0);
  };

  if (i >= qs.length) {
    const next = n + 1;
    return (
      <div class={cx(CARD, 'p-6 text-center')}>
        <p class="text-h3 font-black">{faNum(score)} از {faNum(qs.length)}</p>
        <p class="mt-1 text-muted">{score === qs.length ? 'عالی بود!' : score >= qs.length * 0.7 ? 'خیلی خوب!' : 'یک بار دیگر متن را بخوان و دوباره امتحان کن.'}</p>
        <div class="mt-5 flex flex-wrap justify-center gap-2">
          <Button variant="secondary" onClick={restart}>
            <RotateCcw size={18} /> دوباره
          </Button>
          {hasChapter(book.id, next) && (
            <Button as="a" href={`#/reading/${book.id}/${next}`}>
              فصل بعد <ChevronLeft size={18} />
            </Button>
          )}
        </div>
      </div>
    );
  }

  const q = qs[i];
  const answer = (k) => {
    if (pick !== null) return;
    setPick(k);
    const s = score + (k === q.a ? 1 : 0);
    setScore(s);
    if (i === qs.length - 1) saveChapterScore(book.id, n, s);
  };
  return (
    <div class={cx(CARD, 'p-5')}>
      <p class="text-caption text-muted">پرسش {faNum(i + 1)} از {faNum(qs.length)}</p>
      <p class="mt-2 text-body-lg font-bold">{q.q}</p>
      {q.ar && (
        <p lang="ar" class="mt-2 text-h3 font-bold">{q.ar}</p>
      )}
      <div class="mt-4 space-y-2">
        {q.o.map((o, k) => {
          const state = pick === null ? '' : k === q.a ? 'border-secondary bg-secondary-soft' : k === pick ? 'border-danger bg-danger/10' : 'opacity-60';
          return (
            <button
              key={k}
              type="button"
              onClick={() => answer(k)}
              lang={isAr(o) ? 'ar' : undefined}
              class={cx('flex min-h-12 w-full items-center rounded-lg border border-line bg-surface px-4 text-start', state, pick === null && 'hover:border-line-strong', PRESS)}
            >
              {o}
            </button>
          );
        })}
      </div>
      {pick !== null && (
        <Button class="mt-4 w-full" onClick={() => (setI(i + 1), setPick(null))}>
          {i === qs.length - 1 ? 'دیدن نتیجه' : 'بعدی'}
        </Button>
      )}
    </div>
  );
}

export default function Chapter({ book, n }) {
  const [ch, setCh] = useState(undefined);
  const [tab, setTab] = useState('text');
  useEffect(() => {
    setCh(undefined);
    setTab('text');
    loadChapter(book.id, n).then(setCh);
    window.scrollTo(0, 0);
  }, [book.id, n]);
  const [ar, fa] = book.chapters[n - 1] || [];

  return (
    <Page>
      <TopBar back={`/reading/${book.id}`} title={ar || book.title} subtitle={`فصل ${faNum(n)} · ${fa || ''}`} />
      {ch === undefined ? (
        <CardListSkeleton rows={3} />
      ) : !ch ? (
        <EmptyState icon={BookOpen} title="این فصل هنوز آماده نیست." />
      ) : (
        <>
          <div role="tablist" class="sticky top-14 z-10 -mx-4 mb-4 grid grid-cols-3 gap-1 bg-canvas/90 px-4 py-2 backdrop-blur-md lg:mx-0 lg:px-0">
            {TABS.map((t) => (
              <button
                key={t.k}
                type="button"
                role="tab"
                aria-selected={tab === t.k}
                onClick={() => setTab(t.k)}
                class={cx('flex h-10 items-center justify-center gap-1.5 rounded-full text-caption font-bold', tab === t.k ? 'bg-ink text-canvas' : 'bg-sunken text-muted', PRESS)}
              >
                <t.icon size={16} aria-hidden="true" /> {t.t}
              </button>
            ))}
          </div>
          {tab === 'text' && <TextTab ch={ch} />}
          {tab === 'words' && <WordsTab ch={ch} />}
          {tab === 'quiz' && <QuizTab key={n} ch={ch} book={book} n={n} />}
        </>
      )}
    </Page>
  );
}
