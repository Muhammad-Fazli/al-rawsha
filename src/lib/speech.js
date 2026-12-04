// Pronunciation: pre-generated Lebanese voice clips (public/audio/<id>.mp3, listed in manifest.json by Arabic text)
// when one exists for the word; otherwise the browser's built-in speech engine.
import { useEffect, useState } from 'preact/hooks';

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
const base = import.meta.env.BASE_URL || './';
let manifest = null; // text → clip id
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
  const r = await fetch(`${base}audio/${id}.mp3`);
  if (!r.ok) throw new Error('clip');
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
    const id = manifest?.[text];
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
  const has = (text) => !!manifest?.[text];
  return { supported: !!synth || !!manifest, available: !!voice, ready: ready && !!manifest, speak, stop, speaking, has };
}
