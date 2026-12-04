// Compare Lebanese-Arabic TTS voices on a small sample set.
// Usage (from the project root):  node tools/tts-compare/generate.mjs
// Reads keys from tools/tts-compare/.env, writes mp3 files + a listening page to tools/tts-compare/out/.
// Providers without a key are skipped. No dependencies (Node 18+).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'out');

async function loadEnv() {
  const p = join(here, '.env');
  if (!existsSync(p)) return;
  for (const line of (await readFile(p, 'utf8')).split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && m[2] && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const esc = (s) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);

/** Each provider: list of voices + a function text → mp3 Buffer. */
const providers = {
  inworld: {
    enabled: () => !!process.env.INWORLD_API_KEY,
    voices: ['Rami', 'Nadine'],
    async synth(text, voice) {
      const r = await fetch('https://api.inworld.ai/tts/v1/voice', {
        method: 'POST',
        headers: { Authorization: `Basic ${process.env.INWORLD_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          voiceId: voice,
          modelId: 'inworld-tts-2',
          language: 'ar-LB',
          audioConfig: { audioEncoding: 'MP3', speakingRate: 0.9 },
        }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
      const j = await r.json();
      return Buffer.from(j.audioContent, 'base64'); // response is JSON with base64 audio
    },
  },
  azure: {
    enabled: () => !!process.env.AZURE_SPEECH_KEY && !!process.env.AZURE_SPEECH_REGION,
    voices: ['ar-LB-LaylaNeural', 'ar-LB-RamiNeural'],
    async synth(text, voice) {
      const ssml = `<speak version="1.0" xml:lang="ar-LB" xmlns="http://www.w3.org/2001/10/synthesis"><voice name="${voice}"><prosody rate="-10%">${esc(text)}</prosody></voice></speak>`;
      const r = await fetch(`https://${process.env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': process.env.AZURE_SPEECH_KEY,
          'Content-Type': 'application/ssml+xml',
          'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
          'User-Agent': 'tts-compare',
        },
        body: ssml,
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
      return Buffer.from(await r.arrayBuffer());
    },
  },
  // ElevenLabs: pick 2-3 native-Lebanese voices in the Voice Library (search "Lebanese"), put their IDs in .env.
  elevenlabs: {
    enabled: () => !!process.env.ELEVENLABS_API_KEY && !!process.env.ELEVENLABS_VOICE_IDS,
    get voices() {
      return process.env.ELEVENLABS_VOICE_IDS.split(',').map((v) => v.trim()).filter(Boolean);
    },
    async synth(text, voice) {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, model_id: process.env.ELEVENLABS_MODEL || 'eleven_v3' }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
      return Buffer.from(await r.arrayBuffer());
    },
  },
  // Fish Audio: community voices (search "لبناني" in their library). Skip voices imitating real people.
  fish: {
    enabled: () => !!process.env.FISH_API_KEY,
    get voices() {
      return (process.env.FISH_VOICE_IDS || '18d5edfe0bb84e6a9c79425fa1870ebe,50f429c381434af78e74be0a9501bcab,057fbf4e7a9744d2ae2316b30e504fb6,ca3f4d4b788c449aaf6e66d8a7818af7,6283c8fb2175497ab43e71852df2aaa3')
        .split(',').map((v) => v.trim()).filter(Boolean);
    },
    async synth(text, voice) {
      const r = await fetch('https://api.fish.audio/v1/tts', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.FISH_API_KEY}`, 'Content-Type': 'application/json', model: process.env.FISH_MODEL || 's1' },
        body: JSON.stringify({ text, reference_id: voice, format: 'mp3', mp3_bitrate: 128, latency: 'normal', prosody: { speed: 0.9 } }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
      return Buffer.from(await r.arrayBuffer());
    },
  },
};

await loadEnv();
const samples = JSON.parse(await readFile(join(here, 'samples.json'), 'utf8'));
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const active = Object.entries(providers).filter(([n, p]) => p.enabled() && (!only.length || only.includes(n)));

if (!active.length) {
  console.log('No API keys found. Copy tools/tts-compare/.env.example to tools/tts-compare/.env and add a key, then run again.');
  process.exit(0);
}

const results = {}; // `${provider}/${voice}` → { id → file | error }
for (const [name, p] of active) {
  for (const voice of p.voices) {
    const key = `${name}-${voice}`;
    results[key] = {};
    await mkdir(join(out, key), { recursive: true });
    for (const s of samples) {
      const file = `${key}/${s.id}.mp3`;
      try {
        await writeFile(join(out, file), await p.synth(s.text, voice));
        results[key][s.id] = file;
        process.stdout.write('.');
      } catch (e) {
        results[key][s.id] = { error: e.message };
        process.stdout.write('x');
        console.error(`\n[${key} #${s.id}] ${e.message}`);
      }
    }
    console.log(` ${key}`);
  }
}

const keys = Object.keys(results);
const rows = samples
  .map(
    (s) => `<tr><td><span class="k">${s.kind}</span><p lang="ar" dir="rtl">${esc(s.text)}</p></td>${keys
      .map((k) => {
        const r = results[k][s.id];
        return `<td>${typeof r === 'string' ? `<audio controls preload="none" src="${r}"></audio>` : `<small>خطا</small>`}</td>`;
      })
      .join('')}</tr>`,
  )
  .join('\n');

await writeFile(
  join(out, 'index.html'),
  `<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>مقایسه‌ی صداهای لبنانی</title>
<style>body{font-family:system-ui,Tahoma;margin:24px;background:#f8f7f4;color:#1f2328}table{border-collapse:collapse;width:100%}
th,td{border:1px solid #e7e4de;padding:8px;text-align:center;vertical-align:middle;background:#fff}th{background:#f1efea}
td:first-child{text-align:start;min-width:180px}p{font-size:22px;margin:4px 0}.k{font-size:12px;color:#6a6f77}audio{width:200px;max-width:100%}</style>
<h1>مقایسه‌ی صداهای لبنانی</h1><p style="font-size:14px">هر ردیف را با همه‌ی صداها گوش کن و یادداشت بردار: طبیعی بودن، لهجه‌ی لبنانی (نه فصیح)، خوانش اعراب.</p>
<table><tr><th>متن</th>${keys.map((k) => `<th>${k}</th>`).join('')}</tr>
${rows}</table></html>`,
);
console.log(`\nOpen: ${join(out, 'index.html')}`);
