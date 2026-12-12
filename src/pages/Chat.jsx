import { useEffect } from 'preact/hooks';
import { Page, TopBar } from '../components/AppShell.jsx';
import { ChatDialogue } from '../components/ChatDialogue.jsx';
import { LockedState, StepGateState } from '../components/Locked.jsx';
import { CardListSkeleton, EmptyState, ErrorState } from '../components/States.jsx';
import { canUse, stepOpen } from '../lib/access.js';
import { lessonOf, loadLesson, useAsync } from '../lib/data.js';
import { openLesson } from '../lib/progress.js';
import { goBack } from '../lib/router.js';
import { markStep, useStore } from '../lib/store.js';

/**
 * One lesson dialogue on its own full screen, like a Telegram chat (/learn/:l/:h/chat/:i).
 * `i` is the section's index in the lesson's full list, so links stay stable when sections are added.
 */
export default function Chat({ l, h, i }) {
  const lesson = lessonOf(l, h);
  const prefs = useStore('prefs');
  const back = `/learn/${l}/${h}`;
  const locked = !!lesson && !canUse(l, h, 'lesson');
  const gated = !!lesson && !locked && !stepOpen(l, h, 'dialogue');
  const { state, data, retry } = useAsync(() => (locked || gated ? Promise.resolve(null) : loadLesson(l, h)), [l, h, locked, gated]);
  const sec = state === 'ready' && data?.key === `${l}-${h}` ? data.secs[i] : null;

  useEffect(() => {
    if (!lesson || locked || gated) return;
    markStep(l, h, 'dialogue');
    openLesson(l, h, i);
  }, [l, h, i, locked, gated]);

  if (sec?.k === 'd') {
    return <ChatDialogue key={`${l}-${h}-${i}`} full title={sec.t} lines={sec.lines} cast={sec.cast} showFa={prefs.showFa} onBack={() => goBack(back)} />;
  }

  return (
    <Page>
      <TopBar back={back} title={lesson?.t || 'گفتگو'} />
      {!lesson ? (
        <EmptyState title="این درس پیدا نشد." />
      ) : locked ? (
        <LockedState title="گفتگوی این درس با اشتراک باز می‌شود" back={`#${back}?tab=words`} backLabel="رفتن به واژگان" />
      ) : gated ? (
        <StepGateState back={`#${back}?tab=words`} backLabel="برو به «واژگان»" />
      ) : state === 'error' ? (
        <ErrorState onRetry={retry} />
      ) : state !== 'ready' ? (
        <CardListSkeleton rows={1} />
      ) : (
        <EmptyState title="این گفتگو پیدا نشد." />
      )}
    </Page>
  );
}
