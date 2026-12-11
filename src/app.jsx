import { useEffect, useState } from 'preact/hooks';
import { Navigation } from './components/AppShell.jsx';
import { ErrorState } from './components/States.jsx';
import { Toaster } from './components/Toast.jsx';
import { Skeleton } from './components/ui.jsx';
import { useRoute } from './lib/router.js';
import Home from './pages/Home.jsx';

// Route-level code splitting: Home ships with the shell, everything else loads on demand
// (and is precached by the service worker for offline use).
const pages = {
  learn: () => import('./pages/Learn.jsx'),
  lesson: () => import('./pages/Lesson.jsx'),
  exercise: () => import('./pages/Exercise.jsx'),
  words: () => import('./pages/Words.jsx'),
  wordlist: () => import('./pages/WordList.jsx'),
  topic: () => import('./pages/Topic.jsx'),
  verbs: () => import('./pages/Verbs.jsx'),
  practice: () => import('./pages/Practice.jsx'),
  session: () => import('./pages/Session.jsx'),
  grammar: () => import('./pages/Grammar.jsx'),
  reading: () => import('./pages/Reading.jsx'),
  profile: () => import('./pages/Profile.jsx'),
  more: () => import('./pages/More.jsx'),
  settings: () => import('./pages/Settings.jsx'),
  info: () => import('./pages/Info.jsx'),
  buy: () => import('./pages/Buy.jsx'),
  search: () => import('./pages/Search.jsx'),
  saved: () => import('./pages/Saved.jsx'),
  word: () => import('./pages/Word.jsx'),
  login: () => import('./pages/Login.jsx'),
  phrases: () => import('./pages/Phrases.jsx'),
};

/** path → { page, tab, params, immersive } */
function match({ parts }) {
  const [a, b, c, d] = parts;
  if (!a) return { page: 'home', tab: 'home' };
  if (a === 'learn' && b && c && ['reverse', 'verbs', 'dictation', 'quiz'].includes(d))
    return { page: 'exercise', tab: 'learn', params: { l: +b, h: +c, kind: d }, immersive: true };
  if (a === 'learn' && b && c) return { page: 'lesson', tab: 'learn', params: { l: +b, h: +c }, immersive: true };
  if (a === 'learn') return { page: 'learn', tab: 'learn' };
  if (a === 'grammar') return { page: 'grammar', tab: 'learn', params: { n: b ? +b : 0 } };
  if (a === 'reading') return { page: 'reading', tab: 'learn', params: { book: b, ch: c ? +c : 0 }, immersive: !!c };
  if (a === 'words' && b === 'list' && c) return { page: 'wordlist', tab: 'words', params: { kind: c } };
  if (a === 'words' && b === 'topic') return { page: 'topic', tab: 'words', params: { slug: c } };
  if (a === 'words') return { page: 'words', tab: 'words' };
  if (a === 'verbs') return { page: 'verbs', tab: 'words' };
  if (a === 'search') return { page: 'search', tab: 'words' };
  if (a === 'phrases') return { page: 'phrases', tab: 'words', params: { slug: b } };
  if (a === 'saved') return { page: 'saved', tab: 'words' };
  if (a === 'word' && b) return { page: 'word', tab: 'words', params: { id: b } };
  if (a === 'login') return { page: 'login', tab: 'profile', immersive: true };
  if (a === 'practice' && b === 'session') return { page: 'session', tab: 'practice', immersive: true };
  if (a === 'practice') return { page: 'practice', tab: 'practice' };
  if (a === 'more') return { page: 'more', tab: 'more' };
  if (a === 'settings' && b === 'rules') return { page: 'info', tab: 'more', params: { kind: 'rules' } };
  if (a === 'settings' && b === 'about') return { page: 'info', tab: 'more', params: { kind: 'about' } };
  if (a === 'settings') return { page: 'settings', tab: 'more' };
  if (a === 'buy') return { page: 'buy', tab: 'more' };
  if (a === 'profile') return { page: 'profile', tab: 'profile' };
  return { page: 'home', tab: 'home' };
}

const loaded = {};
function LazyPage({ name, ...props }) {
  const [Comp, setComp] = useState(() => loaded[name]);
  const [err, setErr] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (loaded[name]) return setComp(() => loaded[name]);
    let alive = true;
    setErr(false);
    pages[name]().then(
      (m) => {
        loaded[name] = m.default;
        alive && setComp(() => m.default);
      },
      () => alive && setErr(true),
    );
    return () => (alive = false);
  }, [name, n]);
  if (err) return <ErrorState onRetry={() => setN(n + 1)} />;
  if (!Comp || Comp !== loaded[name]) {
    return (
      <div class="mx-auto max-w-reading space-y-4 px-4 pt-6" aria-busy="true">
        <Skeleton class="h-8 w-40" />
        <Skeleton class="h-24 w-full" />
        <Skeleton class="h-24 w-full" />
      </div>
    );
  }
  return <Comp {...props} />;
}

export function App() {
  const route = useRoute();
  const m = match(route);

  // New screen → start at the top (lesson deep-links scroll themselves).
  useEffect(() => {
    if (!route.query.s) scrollTo({ top: 0 });
  }, [route.path]);

  return (
    <>
      <a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:bg-surface focus:px-4 focus:py-2 focus:rounded-md">
        پرش به محتوا
      </a>
      <Navigation active={m.tab} hideOnMobile={m.immersive} />
      <main id="main" class={m.immersive ? 'pb-8 lg:ps-rail' : 'pb-[calc(var(--spacing-nav)+env(safe-area-inset-bottom)+1.5rem)] lg:ps-rail lg:pb-12'}>
        {m.page === 'home' ? <Home /> : <LazyPage key={m.page} name={m.page} {...(m.params || {})} query={route.query} />}
      </main>
      <Toaster />
    </>
  );
}
