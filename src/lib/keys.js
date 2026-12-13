// Every browser-storage key the app uses, in one place. All start with "sf:".
// The theme boot script in src/site/partials/head.html reads `sf:prefs` without importing this file: keep them in step.

export const PREFIX = 'sf:';

/** localStorage key of one slice of the store (src/lib/store.js): prefs, progress, saved, recent, srs, activity, score, quiz, onboarding, account, profile. */
export const sliceKey = (name) => PREFIX + name;

export const KEYS = {
  books: 'sf:books', // reading progress per book
  grammar: 'sf:grammar', // grammar lessons done
  intent: 'sf:intent', // sessionStorage: the action waiting for a login
  device: 'sf:device', // this device's import id
  imported: 'sf:imported', // { [phone]: timestamp } accounts this device already moved its data into
  backup: 'sf:backup', // copy of the local data taken before an import
  owner: 'sf:owner', // whose account the cached learning data belongs to
  outbox: 'sf:outbox', // learner actions waiting to be sent to the server
  recentSections: 'sf:recentSections', // «اخیراً دیده شده» sections on the Words hub
};

/** Keys that were renamed: copied to the new name once, then removed. */
export const RENAMED_KEYS = { 'sf.recentSections': KEYS.recentSections };

/** One-time migration of renamed keys (safe to call at every start). */
export function migrateKeys() {
  try {
    for (const [old, now] of Object.entries(RENAMED_KEYS)) {
      const v = localStorage.getItem(old);
      if (v === null) continue;
      if (localStorage.getItem(now) === null) localStorage.setItem(now, v);
      localStorage.removeItem(old);
    }
  } catch {
    /* private mode: nothing to migrate */
  }
}
