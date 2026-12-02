// All sound is synthesized with the Web Audio API — no audio files, no network.
// Water is filtered noise, planting a soft thump, harvest a little chime, and
// the ambient loop is two slow detuned sines under a gentle filtered breeze.
let audioCtx = null;
let muted = false;
let ambientNodes = null;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (ambientNodes) {
    ambientNodes.gain.gain.value = muted ? 0 : 0.05;
  }
  return muted;
}

function ctx() {
  if (audioCtx) return audioCtx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
    return audioCtx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, vol, when, slideTo) {
  const ac = ctx();
  if (!ac || muted) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime + (when || 0));
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + (when || 0) + dur);
    gain.gain.setValueAtTime(0.0001, ac.currentTime + (when || 0));
    gain.gain.exponentialRampToValueAtTime(vol || 0.12, ac.currentTime + (when || 0) + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + (when || 0) + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(ac.currentTime + (when || 0));
    osc.stop(ac.currentTime + (when || 0) + dur + 0.05);
  } catch {
    // Audio is decoration: a failure never breaks the game.
  }
}

function noiseBurst(dur, vol, freq) {
  const ac = ctx();
  if (!ac || muted) return;
  try {
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq || 1200;
    const gain = ac.createGain();
    gain.gain.value = vol || 0.15;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  } catch {
    // Audio is decoration.
  }
}

export function playWater() {
  noiseBurst(0.35, 0.18, 900);
  tone(620, 0.18, 'sine', 0.05, 0.05, 380);
}

export function playPlant() {
  tone(220, 0.12, 'triangle', 0.12, 0, 140);
  noiseBurst(0.08, 0.06, 500);
}

export function playHarvest() {
  tone(523, 0.14, 'sine', 0.12, 0);
  tone(659, 0.14, 'sine', 0.12, 0.09);
  tone(784, 0.22, 'sine', 0.12, 0.18);
}

export function playClick() {
  tone(880, 0.05, 'square', 0.05);
}

export function playCoin() {
  tone(988, 0.1, 'sine', 0.1, 0);
  tone(1319, 0.16, 'sine', 0.1, 0.07);
}

export function playWilt() {
  tone(300, 0.3, 'sawtooth', 0.06, 0, 140);
}

export function playTill() {
  noiseBurst(0.12, 0.12, 400);
  tone(160, 0.1, 'triangle', 0.08, 0, 90);
}

export function startAmbient() {
  const ac = ctx();
  if (!ac || ambientNodes) return;
  try {
    const gain = ac.createGain();
    gain.gain.value = muted ? 0 : 0.05;
    gain.connect(ac.destination);
    const o1 = ac.createOscillator();
    o1.type = 'sine'; o1.frequency.value = 174;
    const o2 = ac.createOscillator();
    o2.type = 'sine'; o2.frequency.value = 261.5;
    const o3 = ac.createOscillator();
    o3.type = 'triangle'; o3.frequency.value = 87;
    const g3 = ac.createGain();
    g3.gain.value = 0.3;
    o1.connect(gain); o2.connect(gain); o3.connect(g3).connect(gain);
    o1.start(); o2.start(); o3.start();
    // A slow swell so the pad breathes.
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = ac.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain).connect(gain.gain);
    lfo.start();
    ambientNodes = { gain, oscs: [o1, o2, o3, lfo] };
  } catch {
    // Audio is decoration.
  }
}
