// Tiny WebAudio synth: no audio files, no network. M toggles mute.
let ctx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
export function blip(kind) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { select: [660], move: [392, 494], hit: [180, 90], miss: [880, 620], ability: [523, 784, 1046], turn: [440, 587], win: [523, 659, 784, 1046] }[kind] || [440];
    notes.forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = kind === 'hit' ? 'sawtooth' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(.12, ctx.currentTime + i * .09);
      g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + i * .09 + .18);
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + i * .09); o.stop(ctx.currentTime + i * .09 + .2); });
  } catch (e) { /* audio is decoration only */ }
}
