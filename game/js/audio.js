// Tiny WebAudio blips: no files, no network. Muted until first interaction.

let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null) {
  if (S.muted) return;
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
const sfx = {
  play: () => tone(520, 0.12, 'triangle', 0.07, 780),
  hit: () => tone(180, 0.16, 'square', 0.06, 70),
  hurt: () => tone(140, 0.22, 'sawtooth', 0.07, 60),
  block: () => tone(320, 0.12, 'triangle', 0.06, 240),
  draw: () => tone(700, 0.07, 'sine', 0.04, 920),
  gold: () => { tone(980, 0.09, 'sine', 0.05); setTimeout(() => tone(1320, 0.12, 'sine', 0.05), 70); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.07), i * 110)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.07), i * 150)),
};
