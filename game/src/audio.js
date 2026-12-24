// Tiny WebAudio synth: every sound in Emberfall Vale is an oscillator, so the
// game ships no audio files. Nothing starts until the first user gesture.

let ctx = null;
let master = null;
let engineOsc = null;
let engineGain = null;
let ambientTimer = 0;

export function ensureAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol || 0.15, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  swing() { tone(720, 0.14, "triangle", 0.10, 180); },
  hit() { tone(160, 0.16, "square", 0.12, 70); tone(320, 0.1, "triangle", 0.08, 140); },
  hurt() { tone(220, 0.22, "sawtooth", 0.10, 110); },
  coin() { tone(988, 0.09, "sine", 0.14); tone(1319, 0.16, "sine", 0.14, null, 0.07); },
  crystal() { tone(1047, 0.2, "sine", 0.13); tone(1568, 0.28, "sine", 0.11, null, 0.09); },
  step() { tone(95 + Math.random() * 30, 0.05, "sine", 0.035, 60); },
  talk() { tone(520, 0.07, "triangle", 0.07, 640); },
  door() { tone(180, 0.18, "triangle", 0.12, 120); tone(90, 0.2, "sine", 0.1, 60, 0.05); },
  questDone() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, "triangle", 0.14, null, i * 0.11)); },
  win() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.55, "triangle", 0.15, null, i * 0.16)); },
  splash() { tone(300, 0.2, "sine", 0.06, 90); },
};

// A low putter while the ember cart runs; pitch follows speed.
export function setEngine(on, speedRatio) {
  if (!ctx) return;
  if (on && !engineOsc) {
    engineOsc = ctx.createOscillator();
    engineGain = ctx.createGain();
    engineOsc.type = "sawtooth";
    engineGain.gain.value = 0.0;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 420;
    engineOsc.connect(filter); filter.connect(engineGain); engineGain.connect(master);
    engineOsc.start();
  }
  if (engineOsc) {
    const target = on ? 0.045 + speedRatio * 0.05 : 0;
    engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
    engineOsc.frequency.setTargetAtTime(55 + speedRatio * 85, ctx.currentTime, 0.08);
    if (!on && engineGain.gain.value < 0.002) {
      try { engineOsc.stop(); } catch (e) { /* already stopped */ }
      engineOsc = null; engineGain = null;
    }
  }
}

// Gentle plucked-pentatonic ambience, a note every couple of seconds.
const AMBIENT_NOTES = [262, 294, 330, 392, 440, 523, 587];
export function tickAmbient(dt, night) {
  if (!ctx) return;
  ambientTimer -= dt;
  if (ambientTimer > 0) return;
  ambientTimer = 1.6 + Math.random() * 1.8;
  const base = AMBIENT_NOTES[Math.floor(Math.random() * AMBIENT_NOTES.length)];
  tone(night ? base / 2 : base, 1.4, "sine", 0.045);
  if (Math.random() < 0.4) tone(base * 1.5, 1.1, "sine", 0.028, null, 0.22);
}
