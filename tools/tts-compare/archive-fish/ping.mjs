// Connectivity check: does THIS machine's network reach the TTS APIs? (prints status codes only, never keys)
// Run from the project root:  node tools/tts-compare/ping.mjs
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const env = {};
for (const l of (await readFile(join(dirname(fileURLToPath(import.meta.url)), '.env'), 'utf8')).split(/\r?\n/)) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
  if (m) env[m[1]] = m[2];
}

async function check(name, url, init) {
  try {
    const r = await fetch(url, init);
    const t = (await r.text()).replace(/\s+/g, ' ');
    const blocked = r.status === 403 && /<html/i.test(t);
    console.log(`${name}: HTTP ${r.status}${blocked ? '  (blocked before reaching the service)' : ''}`);
  } catch (e) {
    console.log(`${name}: network error — ${e.message}`);
  }
}

if (env.ELEVENLABS_API_KEY)
  await check('ElevenLabs', 'https://api.elevenlabs.io/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM?output_format=mp3_44100_64', {
    method: 'POST',
    headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Hello', model_id: 'eleven_multilingual_v2' }),
  });
if (env.INWORLD_API_KEY)
  await check('Inworld', 'https://api.inworld.ai/tts/v1/voice', {
    method: 'POST',
    headers: { Authorization: `Basic ${env.INWORLD_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Hello', voiceId: 'Sarah', modelId: 'inworld-tts-2' }),
  });
console.log('Done. 200 = works; 403 "blocked" = network-level block; 401 = key problem.');
