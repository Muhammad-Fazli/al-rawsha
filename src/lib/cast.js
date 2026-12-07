/**
 * The people who speak in the lesson dialogues. A dialogue lists its speakers in `cast` (ids from here);
 * line i is spoken by cast[i % 2], unless the line carries `s` (an index into `cast`, for three or more people).
 * `ar`: the name is written in Arabic script (set lang="ar"). `bg`: avatar gradient, also the name colour.
 */
export const CAST = {
  nima: { name: 'نيما', ar: true, bg: ['#38bdf8', '#2563eb'], skin: '#e3b48a', hair: '#2b1d16', style: 'short', top: '#2f855a' },
  rami: { name: 'رامي', ar: true, bg: ['#fb923c', '#ea580c'], skin: '#d9a47a', hair: '#1f1a17', style: 'short', top: '#1e3a5f' },
  lin: { name: 'لين', ar: true, bg: ['#c084fc', '#7c3aed'], skin: '#f0c7a0', hair: '#4a2c1c', style: 'long', top: '#f472b6' },
  om: { name: 'أم سمير', ar: true, bg: ['#f87171', '#dc2626'], skin: '#e8bd96', hair: '#c4c4c4', style: 'bun', top: '#9d174d' },
  abu: { name: 'أبو خليل', ar: true, bg: ['#a3e635', '#65a30d'], skin: '#d9a47a', hair: '#8a8a8a', style: 'bald', top: '#7c4a21' },
  karim: { name: 'كريم', ar: true, bg: ['#6ee7b7', '#059669'], skin: '#dcaa80', hair: '#2a2018', style: 'short', top: '#0f766e' },
  nada: { name: 'ندى', ar: true, bg: ['#f0abfc', '#c026d3'], skin: '#f0c7a0', hair: '#7a3b1d', style: 'long', top: '#db2777' },
  hiba: { name: 'هبة', ar: true, bg: ['#7dd3fc', '#0284c7'], skin: '#ecbf98', hair: '#22160f', style: 'long', top: '#0ea5e9' },
  stranger: { name: 'رهگذر', bg: ['#94a3b8', '#475569'], skin: '#e0b088', hair: '#3b2a20', style: 'short', top: '#64748b' },
  taxi: { name: 'راننده‌ی سرویس', bg: ['#fcd34d', '#d97706'], skin: '#d29c72', hair: '#555555', style: 'bald', top: '#fbbf24' },
  clerk: { name: 'کارمند', bg: ['#5eead4', '#0d9488'], skin: '#e3b48a', hair: '#2b2118', style: 'short', top: '#334155', glasses: true },
  wait: { name: 'خانم منتظر', bg: ['#fda4af', '#e11d48'], skin: '#e8bd96', hair: '#bdbdbd', style: 'bun', top: '#475569' },
  waiter: { name: 'گارسون', bg: ['#67e8f9', '#0891b2'], skin: '#dcaa80', hair: '#1f1a17', style: 'short', top: '#111827', collar: true },
  landlord: { name: 'صاحب‌خانه', bg: ['#fde047', '#ca8a04'], skin: '#d9a47a', hair: '#7d7d7d', style: 'bald', top: '#78716c', glasses: true },
  doc: { name: 'دکتر', bg: ['#86efac', '#16a34a'], skin: '#e3b48a', hair: '#3a2a20', style: 'short', top: '#f1f5f9', glasses: true },
  pharm: { name: 'داروساز', bg: ['#a5b4fc', '#4f46e5'], skin: '#f0c7a0', hair: '#2b1d16', style: 'long', top: '#f1f5f9' },
  seller: { name: 'فروشنده', bg: ['#f9a8d4', '#db2777'], skin: '#e8bd96', hair: '#4a2c1c', style: 'long', top: '#be185d' },
  groom: { name: 'داماد', bg: ['#fdba74', '#c2410c'], skin: '#dcaa80', hair: '#1f1a17', style: 'short', top: '#111827', collar: true },
  boss: { name: 'مدیر شرکت', bg: ['#93c5fd', '#1d4ed8'], skin: '#e0b088', hair: '#9a9a9a', style: 'short', top: '#1f2937', collar: true, glasses: true },
  // The people of the book «إحكيلي عن حالك» (Reading & Listening). `photo`: a real photo (Pexels, free licence;
  // pexels.com/photo/<pexels id>), resized to 320px squares in public/images/people/; `pos` = object-position.
  rana: { name: 'رنا', ar: true, bg: ['#f9a8d4', '#be185d'], skin: '#f0c7a0', hair: '#3b2416', style: 'long', top: '#1e293b', glasses: true, photo: './images/people/rana.jpg', pos: 'center', pexels: 32886082 },
  jad: { name: 'جاد', ar: true, bg: ['#fcd34d', '#b45309'], skin: '#dcaa80', hair: '#1f1a17', style: 'short', top: '#f8fafc', photo: './images/people/jad.jpg', pos: 'center', pexels: 2238944 },
  sahar: { name: 'سحر', ar: true, bg: ['#5eead4', '#0f766e'], skin: '#e8bd96', hair: '#2b1d16', style: 'bun', top: '#7c3aed', photo: './images/people/sahar.jpg', pos: 'center', pexels: 15026471 },
  tarek: { name: 'طارق', ar: true, bg: ['#86efac', '#15803d'], skin: '#d9a47a', hair: '#151110', style: 'short', top: '#dc2626', photo: './images/people/tarek.jpg', pos: 'center 20%', pexels: 36439144 },
  maya: { name: 'مايا', ar: true, bg: ['#c4b5fd', '#6d28d9'], skin: '#f0c7a0', hair: '#8a4b23', style: 'long', top: '#0ea5e9', photo: './images/people/maya.jpg', pos: 'center 20%', pexels: 34833826 },
  abufadi: { name: 'أبو فادي', ar: true, bg: ['#fdba74', '#9a3412'], skin: '#d29c72', hair: '#d4d4d4', style: 'bald', top: '#57534e', glasses: true, photo: './images/people/abufadi.jpg', pos: '70% 30%', pexels: 32941226 },
};

/** Ids → who speaks line i. `me` is Nima when he is in the cast (his lines are the learner's own, sent), else the first speaker. */
export function chatCast(cast) {
  const ids = (cast && cast.length ? cast : ['stranger', 'nima']).filter((id) => CAST[id]);
  const list = ids.length >= 2 ? ids : ['stranger', 'nima'];
  const me = Math.max(0, list.indexOf('nima'));
  return { ids: list, me, speaker: (ln, i) => (typeof ln.s === 'number' ? ln.s : i % 2) };
}
