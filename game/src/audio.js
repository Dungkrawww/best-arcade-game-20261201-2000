// Abyssal Lantern — synthesized sound effects (WebAudio, no audio files).
// Every effect is a short oscillator envelope built at runtime, so the game
// loads nothing over the network and needs no sound assets.

let audioCtx = null;
let masterGain = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
  return muted;
}

// Browsers only let audio start after a gesture; call on the first input.
export function unlockAudio() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = muted ? 0 : 0.5;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') void audioCtx.resume();
  } catch {
    audioCtx = null;
  }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!audioCtx || !masterGain || muted) return;
  try {
    const t0 = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

export function sfxShoot() {
  tone(880, 0.08, 'square', 0.08, 320);
}

export function sfxPickup(combo) {
  // The chime climbs with the combo, so a hot streak sounds hot.
  const base = 620 + Math.min(combo, 8) * 60;
  tone(base, 0.12, 'sine', 0.14, base * 1.5);
}

export function sfxRiskPickup() {
  tone(520, 0.1, 'sine', 0.14, 780);
  setTimeout(() => tone(1040, 0.14, 'sine', 0.12, 1560), 60);
}

export function sfxKill() {
  tone(220, 0.16, 'sawtooth', 0.12, 60);
}

export function sfxDash() {
  tone(300, 0.18, 'sine', 0.12, 900);
}

export function sfxHurt() {
  tone(160, 0.3, 'sawtooth', 0.18, 50);
}

export function sfxWaveHorn() {
  tone(196, 0.35, 'triangle', 0.16, 392);
}

export function sfxGameOver() {
  tone(392, 0.5, 'triangle', 0.16, 98);
  setTimeout(() => tone(262, 0.7, 'triangle', 0.14, 65), 220);
}
