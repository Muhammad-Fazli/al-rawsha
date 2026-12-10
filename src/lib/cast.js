import people from '../data/cast.json';

/**
 * The people who speak in the lesson dialogues. A dialogue lists its speakers in `cast` (ids from here);
 * line i is spoken by cast[i % 2], unless the line carries `s` (an index into `cast`, for three or more people).
 * The list lives in src/data/cast.json and is replaced by the panel's at start-up (lib/content.js).
 * `ar`: the name is written in Arabic script (set lang="ar"). `bg`: avatar gradient, also the name colour.
 */
export const CAST = { ...people };

/** Ids → who speaks line i. `me` is Nima when he is in the cast (his lines are the learner's own, sent), else the first speaker. */
export function chatCast(cast) {
  const ids = (cast && cast.length ? cast : ['stranger', 'nima']).filter((id) => CAST[id]);
  const list = ids.length >= 2 ? ids : ['stranger', 'nima'];
  const me = Math.max(0, list.indexOf('nima'));
  return { ids: list, me, speaker: (ln, i) => (typeof ln.s === 'number' ? ln.s : i % 2) };
}
