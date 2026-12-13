// Pilot: real app headwords exactly as stored (no tashkeel) with the chosen Fish voice. Listening test only.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const env = {};
for (const l of (await readFile(join(here, '.env'), 'utf8')).split(/\r?\n/)) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m) env[m[1]] = m[2]; }
const VOICE = '18d5edfe0bb84e6a9c79425fa1870ebe';
const items = JSON.parse(await readFile(join(here, '../../src/data/items.json'), 'utf8'));
const arr = Array.isArray(items) ? items : items.items;
const tk = JSON.parse(await readFile(join(here, 'tashkeel/level1.json'), 'utf8'));
const pick = [...arr.filter(x => x.l === 1 && x.s === 'word').slice(0, 8), ...arr.filter(x => x.l === 1 && x.s === 'idiom').slice(0, 4), ...arr.filter(x => x.s === 'sentence').slice(0, 4), ...arr.filter(x => x.s === 'verb').slice(0, 4)];
await mkdir(join(here, 'out/pilot-tk'), { recursive: true });
let rows = '';
for (const it of pick) {
  const r = await fetch('https://api.fish.audio/v1/tts', { method: 'POST', headers: { Authorization: `Bearer ${env.FISH_API_KEY}`, 'Content-Type': 'application/json', model: 's1' }, body: JSON.stringify({ text: tk[it.id] || it.a, reference_id: VOICE, format: 'mp3', prosody: { speed: 0.9 } }) });
  if (!r.ok) { console.log('x', it.id, r.status); continue; }
  await writeFile(join(here, `out/pilot-tk/${it.id}.mp3`), Buffer.from(await r.arrayBuffer()));
  rows += `<tr><td><p lang="ar" dir="rtl">${tk[it.id] || it.a}</p><small>${it.m} (${it.s})</small></td><td><audio controls preload="none" src="pilot-tk/${it.id}.mp3"></audio></td></tr>`;
  process.stdout.write('.');
}
await writeFile(join(here, 'out/pilot-tk.html'), `<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>pilot</title><style>body{font-family:Tahoma;margin:24px}td{border:1px solid #ddd;padding:8px}p{font-size:24px;margin:0}</style><h1>نمونه با متن بدون اعراب (همان‌طور که در برنامه ذخیره شده)</h1><table>${rows}</table></html>`);
console.log('\ndone');
