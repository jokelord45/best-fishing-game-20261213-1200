// audio.js — every sound is synthesized with WebAudio: water, splashes, the
// bite alarm, reel clicks and the little coin arpeggio when a catch lands.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startWaterAmbience();
  } catch { ctx = null; }
}

export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type = "sine", vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + dur + 0.05);
}

function noise(dur, vol, filterFreq, delay = 0, sweepTo = null) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = "bandpass"; filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(filterFreq, t);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

// A soft looping wash of filtered noise, LFO'd so the lake breathes.
function startWaterAmbience() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.03 * w) / 1.03; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.022;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start(); lfo.start();
}

export const sfx = {
  cast() { noise(0.35, 0.16, 1600, 0, 500); },
  splash(big = false) { noise(big ? 0.5 : 0.28, big ? 0.34 : 0.2, big ? 700 : 1100, 0, 300); tone(big ? 180 : 260, 0.18, "sine", 0.1, 70); },
  nibble() { tone(880, 0.07, "sine", 0.07); },
  bite() { tone(1320, 0.12, "square", 0.09); tone(1760, 0.16, "square", 0.09, null, 0.09); noise(0.3, 0.25, 900, 0, 350); },
  hook() { tone(520, 0.14, "triangle", 0.18, 980); },
  reelClick() { tone(1900 + Math.random() * 500, 0.03, "square", 0.035); },
  surge() { noise(0.45, 0.2, 600, 0, 1500); },
  snap() { tone(1400, 0.1, "sawtooth", 0.14, 200); noise(0.2, 0.2, 2400, 0, 600); },
  escape() { tone(660, 0.3, "sine", 0.12, 220); },
  coin() { tone(1568, 0.09, "square", 0.07); tone(2093, 0.22, "square", 0.07, null, 0.08); },
  catchFanfare(rarity) {
    const base = [523, 587, 659, 784, 880][Math.min(4, rarity - 1)] || 523;
    [0, 4, 7, 12].forEach((semi, i) => tone(base * Math.pow(2, semi / 12), 0.34, "triangle", 0.16, null, i * 0.1));
    if (rarity >= 4) [16, 19, 24].forEach((semi, i) => tone(base * Math.pow(2, semi / 12), 0.5, "triangle", 0.13, null, 0.42 + i * 0.12));
  },
  buy() { tone(784, 0.1, "triangle", 0.15); tone(1175, 0.2, "triangle", 0.15, null, 0.09); },
  denied() { tone(220, 0.18, "square", 0.08); tone(185, 0.24, "square", 0.08, null, 0.12); },
  ui() { tone(990, 0.05, "sine", 0.06); },
  dayEnd() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.5, "triangle", 0.14, null, i * 0.16)); },
};
