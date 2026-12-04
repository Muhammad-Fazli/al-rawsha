// Who may use which step of a lesson (D-24, D-25).
// Lesson 1 of every level is fully free; from lesson 2 on only «مرور لغات» is free,
// every other step needs a subscription. Words themselves are always free (D-13).
// Frontend-only for now: there is no backend yet, so nobody has a subscription.
// When the API arrives, `hasSubscription()` and the per-lesson rule come from the server.
import { getState } from './store.js';

/** The steps of a lesson, in order. `href` builds the route for lesson (l, h). */
export const STEPS = [
  { k: 'words', n: 1, title: 'مرور لغات', href: (l, h) => `#/learn/${l}/${h}?tab=words` },
  { k: 'lesson', n: 2, title: 'درس‌نامه', sub: 'گفتگو، گرامر و متن', href: (l, h) => `#/learn/${l}/${h}` },
  { k: 'flashcards', n: 3, title: 'فلش‌کارت', href: (l, h) => `#/practice/session?deck=lesson&l=${l}&h=${h}` },
  { k: 'reverse', n: 4, group: true, title: 'ترجمه‌ی معکوس', href: (l, h) => `#/learn/${l}/${h}/reverse` },
  { k: 'verbs', n: 4, group: true, title: 'افعال', href: (l, h) => `#/learn/${l}/${h}/verbs` },
  { k: 'dictation', n: 4, group: true, title: 'املا', href: (l, h) => `#/learn/${l}/${h}/dictation` },
  { k: 'quiz', n: 5, title: 'آزمون', href: (l, h) => `#/learn/${l}/${h}/quiz` },
];

/** No backend yet → no subscriptions. Kept as one function so the API can replace it. */
export function hasSubscription() {
  return !!getState().account.subscription;
}

/** Is this step free for everyone in lesson (l, h)? */
export const isFreeStep = (l, h, step) => h === 1 || step === 'words';

/** Can the current user open this step? */
export const canUse = (l, h, step) => isFreeStep(l, h, step) || hasSubscription();
