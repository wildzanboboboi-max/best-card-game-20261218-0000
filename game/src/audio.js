// Synthesised table sounds: card snaps, ember chimes, a low toll for the
// Keeper. No audio files, no network — WebAudio oscillators only.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (muted) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}

export const sfx = {
  deal:  () => tone(520, 0.07, 'triangle', 0.05, -180),
  play:  () => { tone(340, 0.09, 'triangle', 0.09, 220); tone(680, 0.12, 'sine', 0.05, 0); },
  hit:   () => tone(150, 0.22, 'sawtooth', 0.07, -70),
  guard: () => tone(240, 0.18, 'square', 0.04, 60),
  mend:  () => { tone(523, 0.16, 'sine', 0.06); setTimeout(() => tone(784, 0.2, 'sine', 0.06), 90); },
  combo: () => { tone(659, 0.12, 'triangle', 0.07); setTimeout(() => tone(988, 0.18, 'triangle', 0.07), 80); },
  toll:  () => tone(98, 0.7, 'sine', 0.14, -12),
  win:   () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.09), i * 140)),
  lose:  () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'sine', 0.09), i * 170)),
};
