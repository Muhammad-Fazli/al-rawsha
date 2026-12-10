// Grammatical role of a lesson word, shown on its card: اسم, فعل or حرف.
// Verbs come from the data (s === 'verb'). Words: `r` from the API (set in the admin panel), else src/data/word-roles.json.
import roles from '../data/word-roles.json';

// Short phrases (idiom / sentence) can now be lesson words too (level 1): they show as «عبارت».
export const roleOf = (d) => (d.s === 'verb' ? 'فعل' : d.s === 'idiom' || d.s === 'sentence' ? 'عبارت' : d.r || roles[d.id] || 'اسم');
