import { HomeHeader } from '../components/HomeCards.jsx';
import { Page } from '../components/AppShell.jsx';
import { ContinueCard } from '../components/home/ContinueCard.jsx';
import { LearningPaths } from '../components/home/LearningPaths.jsx';
import { QuickAccess } from '../components/home/QuickAccess.jsx';
import { useCards, useStore } from '../lib/store.js';

// Layout: one column on phones. From md (tablet) up, the continue card is a wide Raouché hero and the paths sit in three columns.

/** The first-time visitor: nothing opened, nothing finished. Review and saved words wait until there is something in them. */
const isNewLearner = (progress) => !progress.last && !Object.keys(progress.done || {}).length;

/* ───────────── Screen ───────────── */
// Greeting, the continue-learning hero, quick access to Leitner + My Words, and the learning paths.

export default function Home() {
  const isNew = isNewLearner(useStore('progress'));
  useCards();
  return (
    <Page wide class="pb-6 md:pb-10">
      <HomeHeader isNew={isNew} />
      <div class="space-y-4 md:space-y-6">
        <ContinueCard />
        {!isNew && <QuickAccess />}
        <LearningPaths />
      </div>
    </Page>
  );
}
