// Pronunciation: pre-generated Lebanese voice clips (public/audio/<voice>/<id>.mp3, listed in manifest.json by Arabic text)
// when one exists for the word; otherwise the browser's built-in speech engine.
import { useEffect, useState } from 'preact/hooks';
import { getState } from './store.js';

// The two recorded Lebanese voices (public/audio/<voice>/<id>.mp3); the learner picks one in Settings.
export const VOICES = [
  { id: 'layla', label: 'لیلا', hint: 'صدای زنانه' },
  { id: 'rami', label: 'رامی', hint: 'صدای مردانه' },
];
export const DEFAULT_VOICE = 'layla';
// Off for now: only Layla covers every string, so everyone hears Layla (a saved choice is ignored).
// Turn back on once Rami has the same clips; Settings shows the picker only when this is true.
export const VOICE_CHOICE = false;
const clipVoice = () =>
  VOICE_CHOICE && VOICES.some((v) => v.id === getState().prefs.voice) ? getState().prefs.voice : DEFAULT_VOICE;

const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
let voice = null;
let ready = false;
const subs = new Set();

function pick() {
  if (!synth) return;
  const vs = synth.getVoices();
  if (!vs.length) return;
  voice =
    vs.find((v) => /^ar[-_]LB/i.test(v.lang)) ||
    vs.find((v) => /^ar[-_](SY|JO|PS)/i.test(v.lang)) ||
    vs.find((v) => /^ar/i.test(v.lang)) ||
    null;
  ready = true;
  subs.forEach((f) => f());
}
if (synth) {
  pick();
  synth.addEventListener?.('voiceschanged', pick);
}

// --- recorded clips ---------------------------------------------------------------------------
const base = import.meta.env.BASE_URL || '/';
let manifest = null; // normalised text → clip id (vowel marks and shadda stripped, so any vowelling of a word matches)
const norm = (t) => t.replace(/[\u064B-\u0652\u0670]/g, '').trim();
const clipOf = (t) => manifest?.[norm(t)];
let manifestLoad = null;
function loadManifest() {
  manifestLoad ||= fetch(`${base}audio/manifest.json`)
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))
    .then((m) => {
      manifest = m;
      subs.forEach((f) => f());
    });
  return manifestLoad;
}
let player = null; // current <audio>
let playerUrl = null;
function stopClip() {
  if (player) {
    player.pause();
    player = null;
  }
  if (playerUrl) {
    URL.revokeObjectURL(playerUrl);
    playerUrl = null;
  }
}
async function playClip(id, onend) {
  // fetch → blob so the service worker's cache serves it offline (audio elements use range requests)
  // A missing file can come back as the SPA's index.html with 200, so check the type too.
  const isClip = (res) => res.ok && (res.headers.get('content-type') || '').startsWith('audio/');
  let r = await fetch(`${base}audio/${clipVoice()}/${id}.mp3`);
  // Newer clips exist only in the default voice for now: use it rather than the device's speech engine.
  if (!isClip(r) && clipVoice() !== DEFAULT_VOICE) r = await fetch(`${base}audio/${DEFAULT_VOICE}/${id}.mp3`);
  if (!isClip(r)) throw new Error('clip');
  stopClip();
  playerUrl = URL.createObjectURL(await r.blob());
  const a = new Audio(playerUrl);
  player = a;
  a.onended = a.onerror = () => {
    if (player === a) stopClip();
    onend();
  };
  await a.play();
}

export function useSpeech() {
  const [, force] = useState(0);
  const [speaking, setSpeaking] = useState(null);
  useEffect(() => {
    const f = () => force((n) => n + 1);
    subs.add(f);
    loadManifest();
    return () => subs.delete(f);
  }, []);

  const speak = (text, key = text) => {
    const done = () => setSpeaking((k) => (k === key ? null : k));
    const id = clipOf(text);
    if (id) {
      synth?.cancel();
      setSpeaking(key);
      playClip(id, done).catch(() => {
        done();
        speakSynth(text, key);
      });
      return;
    }
    speakSynth(text, key);
  };
  const speakSynth = (text, key) => {
    if (!synth || !voice) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.85;
    u.onend = u.onerror = () => setSpeaking((k) => (k === key ? null : k));
    setSpeaking(key);
    synth.speak(u);
  };
  const stop = () => {
    stopClip();
    synth?.cancel();
    setSpeaking(null);
  };
  const has = (text) => !!clipOf(text);
  return { supported: !!synth || !!manifest, available: !!voice, ready: ready && !!manifest, speak, stop, speaking, has };
}
