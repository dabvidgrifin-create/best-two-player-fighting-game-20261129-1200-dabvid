// audio.js — one clear job: tiny synthesized sound effects (WebAudio, no files).
// Created lazily on the first user gesture so browsers allow it.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  const ac = ensureAudio();
  if (!ac || muted) return;
  const t = ac.currentTime;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  const ac = ensureAudio();
  if (!ac || muted) return;
  const t = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lowpass;
  const g = ac.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  hit() { noise(0.09, 0.5, 1800); tone(160, 0.1, 'square', 0.25, 60); },
  heavyHit() { noise(0.16, 0.7, 1200); tone(110, 0.18, 'square', 0.35, 45); },
  block() { tone(520, 0.07, 'triangle', 0.3, 380); noise(0.05, 0.25, 3200); },
  jump() { tone(280, 0.12, 'sine', 0.18, 520); },
  bolt() { tone(700, 0.16, 'sawtooth', 0.2, 180); },
  ko() { noise(0.5, 0.8, 900); tone(90, 0.5, 'square', 0.4, 30); },
  round() { tone(440, 0.12, 'triangle', 0.3); setTimeout(() => tone(660, 0.18, 'triangle', 0.3), 130); },
  win() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.3), i * 140)); },
};

export function toggleMute() { muted = !muted; return muted; }

// Quiet background music: a low drone plus a slow plucked arpeggio,
// started once on the first user gesture (same lazy-audio rule as SFX).
// Volume stays low so it sits under the sound effects.
let musicOn = false;
const MUSIC_NOTES = [220, 261.63, 329.63, 392, 329.63, 261.63];
export function startMusic() {
  const ac = ensureAudio();
  if (!ac || musicOn) return;
  musicOn = true;
  const g = ac.createGain(); g.gain.value = 0.035; g.connect(ac.destination);
  const o1 = ac.createOscillator(); o1.type = 'sine'; o1.frequency.value = 110;
  const o2 = ac.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 164.81;
  o1.connect(g); o2.connect(g); o1.start(); o2.start();
  let i = 0;
  setInterval(() => {
    if (muted) return;
    tone(MUSIC_NOTES[i++ % MUSIC_NOTES.length], 0.5, 'triangle', 0.05);
  }, 480);
}
