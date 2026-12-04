// Bulk-generate level-1 audio with Fish (voice 1) into public/audio/<id>.mp3 + manifest.json (text -> id). Resumable.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '../../public/audio');
const env = {};
for (const l of (await readFile(join(here, '.env'), 'utf8')).split(/\r?\n/)) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m) env[m[1]] = m[2]; }
const VOICE = '18d5edfe0bb84e6a9c79425fa1870ebe';
const items = JSON.parse(await readFile(join(here, '../../src/data/items.json'), 'utf8'));
const tk = JSON.parse(await readFile(join(here, 'tashkeel/all.json'), 'utf8'));
await mkdir(outDir, { recursive: true });
const todo = items.filter((x) => tk[x.id]);
const manifest = {};
let done = 0, fail = 0, i = 0;
async function one(it) {
  const f = join(outDir, `${it.id}.mp3`);
  if (!existsSync(f)) {
    for (let t = 0; t < 4; t++) {
      const r = await fetch('https://api.fish.audio/v1/tts', { method: 'POST', headers: { Authorization: `Bearer ${env.FISH_API_KEY}`, 'Content-Type': 'application/json', model: 's1' }, body: JSON.stringify({ text: tk[it.id], reference_id: VOICE, format: 'mp3', mp3_bitrate: 64, prosody: { speed: 0.9 } }) });
      if (r.ok) { await writeFile(f, Buffer.from(await r.arrayBuffer())); break; }
      if (t === 3) { fail++; console.error('\nfail', it.id, r.status, (await r.text()).slice(0, 100)); return; }
      await new Promise((s) => setTimeout(s, 1500 * (t + 1)));
    }
  }
  if (!(it.a in manifest)) manifest[it.a] = it.id;
  if (++done % 50 === 0) console.log(done, '/', todo.length);
}
await Promise.all(Array.from({ length: 4 }, async () => { while (i < todo.length) await one(todo[i++]); }));
await writeFile(join(outDir, 'manifest.json'), JSON.stringify(manifest));
console.log('finished', { done, fail, entries: Object.keys(manifest).length });
