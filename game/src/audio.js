// Tiny WebAudio chimes and wind, synthesized so the game needs no audio files.
let ctx = null;
export function unlockAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
export function chime(freq = 660, dur = 0.35, gain = 0.06) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = 'sine'; o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * 1.5, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export const beaconChime = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => chime(f, 0.6, 0.07), i * 130));
export const shardChime = () => chime(1180, 0.25, 0.05);
