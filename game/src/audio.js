// Tiny WebAudio synth: chimes for finds, a soft thud for wrong clicks,
// a moth flutter, and a banked-points arpeggio. No audio files, no network.
let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, t0, dur, type = 'sine', gain = 0.16) {
  const a = ac(); if (!a || muted) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, a.currentTime + t0);
  g.gain.setValueAtTime(gain, a.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + 0.02);
}
export const sfx = {
  find(streak) { const base = 523 * Math.pow(1.059, Math.min(streak, 12)); tone(base, 0, 0.22); tone(base * 1.5, 0.07, 0.3); },
  wrong() { tone(140, 0, 0.22, 'triangle', 0.2); tone(98, 0.05, 0.26, 'triangle', 0.16); },
  hint() { tone(880, 0, 0.18, 'sine', 0.12); tone(1174, 0.09, 0.24, 'sine', 0.12); },
  moth() { tone(1180, 0, 0.12, 'sine', 0.1); tone(1560, 0.08, 0.18, 'sine', 0.1); },
  steal() { tone(392, 0, 0.3, 'triangle', 0.14); tone(311, 0.14, 0.4, 'triangle', 0.14); },
  bank() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.34)); },
  feat() { [784, 988, 1174].forEach((f, i) => tone(f, i * 0.08, 0.3)); },
  click() { tone(660, 0, 0.08, 'sine', 0.07); },
};
