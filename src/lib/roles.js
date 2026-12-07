// Grammatical role of a lesson word, shown on its card: اسم, فعل or حرف.
// Verbs come from the data (s === 'verb'). Words get their role from src/data/word-roles.json (id → role).
import roles from '../data/word-roles.json';

// Short phrases (idiom / sentence) can now be lesson words too (level 1): they show as «عبارت».
export const roleOf = (d) => (d.s === 'verb' ? 'فعل' : d.s === 'idiom' || d.s === 'sentence' ? 'عبارت' : roles[d.id] || 'اسم');
