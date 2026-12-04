// «پرکاربردترین‌ها»: the words that recur most in the course's own examples and dialogues.
// Counts whole-word matches of each normalised word in every example + dialogue line, and writes the
// top ids to src/data/top-words.json. A teacher's hand-picked list can replace that file later.
import fs from 'node:fs';
import { norm } from '../src/lib/text.js';

const read = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
const items = read('../src/data/items.json');
const texts = items.flatMap((i) => i.e);
for (const n of [1, 2, 3]) for (const ls of read(`../src/data/lessons/l${n}.json`)) for (const s of ls.secs) if (s.k === 'd') for (const ln of s.lines) texts.push(ln.ar);

const tok = (s) => ` ${norm(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
const hay = texts.map(tok).join('|');
const TOP = 40;

const scored = items
  .filter((i) => i.s === 'word')
  .map((i) => {
    const w = tok(i.a);
    if (w.trim().length < 3) return { id: i.id, n: 0 }; // 1–2 letter words (و، في) match too much
    let n = 0;
    for (let at = hay.indexOf(w); at >= 0; at = hay.indexOf(w, at + 1)) n++;
    return { id: i.id, n };
  })
  .filter((x) => x.n > 0)
  .sort((a, b) => b.n - a.n || a.id.localeCompare(b.id))
  .slice(0, TOP);

fs.writeFileSync(new URL('../src/data/top-words.json', import.meta.url), JSON.stringify(scored.map((x) => x.id)) + '\n');
console.log(scored.slice(0, 12).map((x) => `${items.find((i) => i.id === x.id).a}:${x.n}`).join(' '));
