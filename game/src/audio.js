// Tiny WebAudio bleeps made in code — countdown beeps, an overtake chime, a crash thud and a
// soft engine hum whose pitch follows the speed. No audio files, and everything is a no-op
// until the player has pressed a key or clicked (the browser's gesture rule).

let context = null;
let engineNodes = null;

function ensureContext() {
  if (context) return context;
  try {
    context = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    context = null;
  }
  return context;
}

export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, seconds, type, volume, when = 0, slideTo = 0) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export function beepCountdown(final) {
  tone(final ? 880 : 440, final ? 0.35 : 0.14, 'square', 0.08);
}

export function chimeOvertake() {
  tone(660, 0.1, 'triangle', 0.09);
  tone(990, 0.16, 'triangle', 0.09, 0.07);
}

export function chimeNearMiss() {
  tone(1180, 0.08, 'triangle', 0.07);
  tone(1560, 0.12, 'triangle', 0.07, 0.05);
}

export function thudCrash() {
  tone(120, 0.22, 'sawtooth', 0.14, 0, 40);
}

export function fanfareFinish() {
  tone(523, 0.16, 'triangle', 0.1);
  tone(659, 0.16, 'triangle', 0.1, 0.12);
  tone(784, 0.3, 'triangle', 0.12, 0.24);
}

/** Start the engine hum if it is not running; call every frame with the speed fraction. */
export function engineHum(speedPercent, boosting) {
  const ctx = ensureContext();
  if (!ctx) return;
  if (!engineNodes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    gain.gain.value = 0;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    engineNodes = { osc, gain };
  }
  const target = speedPercent > 0.01 ? 0.018 + speedPercent * 0.02 : 0;
  engineNodes.gain.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
  engineNodes.osc.frequency.setTargetAtTime(55 + speedPercent * 165 + (boosting ? 30 : 0), ctx.currentTime, 0.08);
}

export function engineStop() {
  if (engineNodes && context) engineNodes.gain.gain.setTargetAtTime(0, context.currentTime, 0.05);
}
