// Tiny WebAudio bleeps only: a soft pluck on play, a low thud on damage.
// No audio files, no network, and every call is guarded so a muted browser stays silent.
let audioCtx = null;
function ensureCtx() {
  if (audioCtx) return audioCtx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    audioCtx = AC ? new AC() : null;
  } catch { audioCtx = null; }
  return audioCtx;
}
export function bleep(freq, duration = 0.09, type = 'sine', gain = 0.05) {
  const ctx = ensureCtx();
  if (!ctx || ctx.state === 'suspended') return;
  try {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + duration);
  } catch { /* sound is decoration, never a failure */ }
}
export function playSound() { bleep(520, 0.09, 'sine', 0.05); }
export function hitSound() { bleep(140, 0.12, 'triangle', 0.06); }
export function winSound() { bleep(660, 0.14, 'sine', 0.05); setTimeout(() => bleep(880, 0.18, 'sine', 0.05), 130); }
