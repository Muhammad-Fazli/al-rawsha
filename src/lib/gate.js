// Sign-in is required (decision 2026-12-11): a signed-out visitor only reaches the pages below.
// Pure function so the rule is easy to read and test; src/app.jsx applies it.

/** Pages a signed-out visitor may open: the intro, login, and the info pages linked from login (rules, about). */
const PUBLIC_PAGES = ['welcome', 'login', 'info'];

/**
 * Where must this visitor go instead of `page`? Returns a path, or null when the page may be shown.
 * @param {string} page      the matched page name (see match() in app.jsx)
 * @param {boolean} signedIn whether an account is signed in
 * @param {boolean} seenIntro whether the first-run intro was already shown
 */
export function entryRedirect(page, signedIn, seenIntro) {
  if (signedIn || PUBLIC_PAGES.includes(page)) return null;
  return seenIntro ? '/login' : '/welcome';
}
