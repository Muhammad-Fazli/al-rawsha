// Who may use which step of a lesson (D-24, D-25), and which step comes next.
// Frontend-only for now: there is no backend yet, so nobody has a subscription.
// When the API arrives, `hasSubscription()` and the per-lesson rule come from the server.
import { getState, stepDone } from './store.js';

/**
 * The first test release has no locks at all: every lesson step is open to everyone and no
 * «رایگان» / purchase hints are shown. Flip this to `true` to bring the subscription rules back
 * (lesson 1 of every level free, from lesson 2 on only the words step; Buy page and menu entry).
 */
export const PAYWALL_ENABLED = false;

/** Every lesson has exactly these four steps, in this order; each opens when the previous one is done. */
export const STEPS = [
  { k: 'words', n: 1, title: 'واژگان', href: (l, h) => `#/learn/${l}/${h}?tab=words` },
  { k: 'dialogue', n: 2, title: 'گفتگو', href: (l, h) => `#/learn/${l}/${h}` },
  { k: 'quiz', n: 3, title: 'آزمون', href: (l, h) => `#/learn/${l}/${h}/quiz` },
  { k: 'dictation', n: 4, title: 'املا', href: (l, h) => `#/learn/${l}/${h}/dictation` },
];

export { stepDone };
export { markStep } from './store.js';

/** The step before `k`, or null for the first one. */
export const prevStep = (k) => STEPS[STEPS.findIndex((s) => s.k === k) - 1] || null;

/** Is step `k` of lesson (l, h) open? The first step always is; the others need the previous one done. */
export function stepOpen(l, h, k) {
  const p = prevStep(k);
  return !p || stepDone(l, h, p.k);
}

/** No backend yet → no subscriptions. Kept as one function so the API can replace it. */
export function hasSubscription() {
  return !!getState().account.subscription;
}

/** Is this step free for everyone in lesson (l, h)? */
export const isFreeStep = (l, h, step) => !PAYWALL_ENABLED || h === 1 || step === 'words';

/** Can the current user open this step (subscription-wise)? Always yes while the paywall is off. */
export const canUse = (l, h, step) => !PAYWALL_ENABLED || isFreeStep(l, h, step) || hasSubscription();
