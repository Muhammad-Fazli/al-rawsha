import { lessonItems } from './exercises.js';
import { lessonOf } from './data.js';
import { savedIdsNow } from './mywords.js';
import { cardsNow } from './store.js';
import { LEVELS } from './text.js';

/** Build a study queue: due cards first, then new cards (sentences excluded — too long for cards). */
export function buildDeck(items, { deck, l, h }, size = 20) {
  const cards = cardsNow();
  const now = Date.now();
  let pool;
  if (deck === 'lesson') pool = lessonItems(items, l, h);
  else if (deck === 'saved') pool = items.filter((d) => savedIdsNow()[d.id]);
  else if (deck === 'level') pool = items.filter((d) => d.l === +l && d.s !== 'sentence');
  else if (deck === 'due') pool = items.filter((d) => cards[d.id] && cards[d.id].d <= now);
  else pool = items.filter((d) => d.s !== 'sentence');

  const due = pool.filter((d) => cards[d.id] && cards[d.id].d <= now);
  const fresh = pool.filter((d) => !cards[d.id]);
  const rest = deck === 'lesson' || deck === 'saved' ? pool.filter((d) => cards[d.id] && cards[d.id].d > now) : [];
  return due.concat(fresh, rest).slice(0, size);
}

export function deckTitle({ deck, l, h }) {
  if (deck === 'lesson') return `فلش‌کارت: ${lessonOf(+l, +h)?.t || ''}`;
  if (deck === 'saved') return 'فلش‌کارت کلمات من';
  if (deck === 'level') return `فلش‌کارت ${LEVELS[+l]?.short}`;
  if (deck === 'due') return 'مرور امروز';
  return 'فلش‌کارت';
}
