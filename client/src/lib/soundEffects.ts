/**
 * Facebook Messenger-inspired "Ting Ting" & Tactile Pop Sound Effects (Web Audio API)
 * Zero external audio files — instant, glossy, pleasant playback.
 */

const SOUND_STORAGE_KEY = 'pm_sound_enabled';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextCtor =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  const saved = localStorage.getItem(SOUND_STORAGE_KEY);
  return saved === null ? true : saved === 'true';
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'true' : 'false');
}

/**
 * Glossy Facebook Messenger-style bubbly "pop-ting" note with fast pitch bend & warm overtone.
 */
function playMessengerNote(
  ctx: AudioContext,
  opts: {
    freqFrom: number;
    freqTo: number;
    startTime: number;
    duration: number;
    volume: number;
    glideTime?: number;
  }
) {
  const { freqFrom, freqTo, startTime, duration, volume, glideTime = 0.028 } = opts;

  // Main glossy sine body
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freqFrom, startTime);
  osc.frequency.exponentialRampToValueAtTime(freqTo, startTime + glideTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.007);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);

  // Bright glass overtone (2x frequency) for the signature Messenger "ting" sheen
  const overtone = ctx.createOscillator();
  const overGain = ctx.createGain();
  overtone.type = 'sine';
  overtone.frequency.setValueAtTime(freqFrom * 2, startTime);
  overtone.frequency.exponentialRampToValueAtTime(freqTo * 2, startTime + glideTime);

  overGain.gain.setValueAtTime(0.0001, startTime);
  overGain.gain.linearRampToValueAtTime(volume * 0.28, startTime + 0.005);
  overGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.55);

  overtone.connect(overGain);
  overGain.connect(ctx.destination);
  overtone.start(startTime);
  overtone.stop(startTime + duration * 0.6 + 0.02);
}

/**
 * Facebook Messenger bubbly "pop!" when selecting an answer choice (A/B/C/D).
 */
export function playSelectSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playMessengerNote(ctx, {
    freqFrom: 520,
    freqTo: 784, // G5 bubbly pop-ting
    startTime: now,
    duration: 0.11,
    volume: 0.13,
    glideTime: 0.024,
  });
}

/**
 * Iconic Facebook Messenger "Ting-Ting!" double upward chime when answering CORRECTLY.
 */
export function playCorrectSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Note 1: "Ting" (E5 -> G#5/A5 bouncy attack)
  playMessengerNote(ctx, {
    freqFrom: 680,
    freqTo: 880, // A5
    startTime: now,
    duration: 0.16,
    volume: 0.16,
    glideTime: 0.02,
  });
  // Note 2: "Ting!" (higher bright bounce -> D6/E6)
  playMessengerNote(ctx, {
    freqFrom: 980,
    freqTo: 1318.51, // E6
    startTime: now + 0.085,
    duration: 0.28,
    volume: 0.17,
    glideTime: 0.022,
  });
}

/**
 * Distinct, calm downward "bụp-bụp" when answering INCORRECTLY (clear contrast vs Messenger Ting-Ting).
 */
export function playWrongSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const playSoftThud = (from: number, to: number, start: number, dur: number, vol: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + dur * 0.6);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  };

  playSoftThud(340, 260, now, 0.13, 0.12);
  playSoftThud(260, 195, now + 0.11, 0.2, 0.12);
}

/**
 * Joyful triple Messenger "Ting-Ting-Ting!" when finishing an exam or graduating a weak question.
 */
export function playCelebrateSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playMessengerNote(ctx, { freqFrom: 660, freqTo: 880, startTime: now, duration: 0.15, volume: 0.14 });
  playMessengerNote(ctx, { freqFrom: 880, freqTo: 1174.66, startTime: now + 0.085, duration: 0.18, volume: 0.15 });
  playMessengerNote(ctx, { freqFrom: 1174.66, freqTo: 1567.98, startTime: now + 0.17, duration: 0.36, volume: 0.17 });
}

/**
 * Light bubbly tap when flipping a flashcard.
 */
export function playFlipSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playMessengerNote(ctx, {
    freqFrom: 460,
    freqTo: 660,
    startTime: now,
    duration: 0.09,
    volume: 0.09,
    glideTime: 0.02,
  });
}
