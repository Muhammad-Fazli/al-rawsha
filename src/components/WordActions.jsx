import { Bookmark, BookmarkCheck, CircleCheck, Layers } from 'lucide-preact';
import { toast } from './Toast.jsx';
import { Button, cx } from './ui.jsx';
import { requireLogin } from '../lib/intent.js';
import { myWordsLocked, savedIdsNow, setSaved, useSavedIds } from '../lib/mywords.js';
import { addCards } from '../lib/leitner.js';
import { inLeitner, personalLocked, useCards } from '../lib/store.js';

/* ───────────── Actions with feedback (shared by cards, detail and search) ───────────── */

/**
 * Add to / remove from «کلمات من». Adding offers the next natural step: practising it in Leitner.
 * A guest goes to login first and the save finishes there (D-10).
 */
export function toggleMyWord(item) {
  if (myWordsLocked()) {
    return requireLogin({ type: 'save', id: item.id, reason: 'برای نگه داشتن واژه‌ها در «کلمات من» وارد شو؛ بعد از ورود همین واژه ذخیره می‌شود.' });
  }
  const added = !savedIdsNow()[item.id];
  setSaved(item.id, added);
  if (added) {
    toast({
      text: 'به کلمات من اضافه شد',
      action: inLeitner(item.id) ? undefined : { label: 'افزودن به لایتنر', run: () => addWordToLeitner(item) },
    });
  } else {
    toast({ text: 'از کلمات من حذف شد', action: { label: 'برگردان', run: () => setSaved(item.id, true) } });
  }
}

export function addWordToLeitner(item) {
  if (personalLocked()) {
    return requireLogin({ type: 'leitner', ids: [item.id], reason: 'برای مرور واژه‌ها با لایتنر وارد شو؛ بعد از ورود همین واژه به لایتنر می‌رود.' });
  }
  addCards(item.id);
  toast({ text: 'به لایتنر اضافه شد؛ امروز مرورش می‌کنی', action: { label: 'مرور', href: '#/practice/session?deck=due' } });
}

/** Icon-only bookmark for compact cards. */
export function SaveButton({ item, class: c }) {
  const saved = !!useSavedIds()[item.id];
  return (
    <button
      type="button"
      aria-label={saved ? 'حذف از کلمات من' : 'افزودن به کلمات من'}
      title={saved ? 'در کلمات من' : 'افزودن به کلمات من'}
      aria-pressed={saved ? 'true' : 'false'}
      onClick={(e) => {
        e.stopPropagation();
        toggleMyWord(item);
      }}
      class={cx(
        'relative z-10 inline-grid size-11 shrink-0 place-items-center rounded-md transition duration-150 ease-out hover:bg-sunken active:scale-90',
        saved ? 'text-brand' : 'text-muted',
        c,
      )}
    >
      {saved ? <BookmarkCheck key="on" size={21} class="animate-pop" /> : <Bookmark size={21} />}
    </button>
  );
}

/**
 * The two learning actions, side by side, labelled with their state.
 * «کلمات من» = favourites; «لایتنر» = actually practising.
 */
export function WordActions({ item, class: c }) {
  const saved = !!useSavedIds()[item.id];
  const practising = !!useCards()[item.id];
  return (
    <div class={cx('grid grid-cols-1 gap-2 sm:grid-cols-2', c)}>
      <Button variant={saved ? 'soft' : 'primary'} onClick={() => toggleMyWord(item)} aria-pressed={saved ? 'true' : 'false'}>
        {saved ? <BookmarkCheck key="on" size={18} class="animate-pop" aria-hidden="true" /> : <Bookmark size={18} aria-hidden="true" />}
        {saved ? 'در کلمات من' : 'افزودن به کلمات من'}
      </Button>
      {practising ? (
        <Button as="a" href="#/practice" variant="secondary" class="text-secondary">
          <CircleCheck key="on" size={18} class="animate-pop" aria-hidden="true" />
          در حال تمرین
        </Button>
      ) : (
        <Button variant="secondary" onClick={() => addWordToLeitner(item)}>
          <Layers size={18} aria-hidden="true" />
          افزودن به لایتنر
        </Button>
      )}
    </div>
  );
}
