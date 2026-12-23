/**
 * Crisp "Ting Ting" Crystal Bell Sound Effects Synthesizer (Web Audio API)
 * for Triết Học Master — zero external audio files needed.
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

function playTone(
  ctx: AudioContext,
  opts: {
    freqStart: number;
    freqEnd?: number;
    type?: OscillatorType;
    startTime: number;
    duration: number;
    peakGain: number;
    attack?: number;
  }
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = opts.type || 'sine';

  osc.frequency.setValueAtTime(opts.freqStart, opts.startTime);
  if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
    osc.frequency.exponentialRampToValueAtTime(opts.freqEnd, opts.startTime + opts.duration);
  }

  const attack = opts.attack ?? 0.005;
  gain.gain.setValueAtTime(0.0001, opts.startTime);
  gain.gain.linearRampToValueAtTime(opts.peakGain, opts.startTime + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, opts.startTime + opts.duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(opts.startTime);
  osc.stop(opts.startTime + opts.duration + 0.02);
}

/**
 * Crystal bell "Ting" helper with metallic shimmer harmonics.
 */
function playTingBell(ctx: AudioContext, freq: number, startTime: number, duration: number, volume = 0.14) {
  // Fundamental clear bell tone
  playTone(ctx, {
    freqStart: freq,
    type: 'sine',
    startTime,
    duration,
    peakGain: volume,
    attack: 0.004,
  });
  // Bright 2nd harmonic (bell sparkle)
  playTone(ctx, {
    freqStart: freq * 2,
    type: 'sine',
    startTime,
    duration: duration * 0.65,
    peakGain: volume * 0.35,
    attack: 0.003,
  });
  // Delicate 3rd bell shimmer (slight inharmonic metallic ring)
  playTone(ctx, {
    freqStart: freq * 2.98,
    type: 'sine',
    startTime,
    duration: duration * 0.35,
    peakGain: volume * 0.14,
    attack: 0.002,
  });
}

/**
 * Crisp single "Ting!" when selecting an answer choice (A, B, C, D).
 */
export function playSelectSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTingBell(ctx, 1174.66, now, 0.18, 0.1); // D6 light crystal "ting!"
}

/**
 * Bright, joyful "Ting Ting!" double bell chime when answering CORRECTLY.
 */
export function playCorrectSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Classic bright "Ting - Ting!" (E6 -> A6 / B6 bell pair)
  playTingBell(ctx, 1318.51, now, 0.24, 0.14);        // E6 — "Ting"
  playTingBell(ctx, 1760.0, now + 0.11, 0.42, 0.16);  // A6 — "Ting!"
}

/**
 * Soft muted double-note when answering INCORRECTLY (distinct from "ting ting", never harsh).
 */
export function playWrongSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, {
    freqStart: 311.13, // Eb4
    freqEnd: 293.66,   // D4
    type: 'triangle',
    startTime: now,
    duration: 0.13,
    peakGain: 0.095,
  });
  playTone(ctx, {
    freqStart: 246.94, // B3
    freqEnd: 220.0,    // A3
    type: 'triangle',
    startTime: now + 0.12,
    duration: 0.2,
    peakGain: 0.09,
  });
}

/**
 * Sparkling celebratory "Ting Ting Ting!" when completing an exam or mastering a weak question.
 */
export function playCelebrateSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTingBell(ctx, 1046.5, now, 0.22, 0.13);          // C6
  playTingBell(ctx, 1318.51, now + 0.1, 0.24, 0.14);   // E6
  playTingBell(ctx, 1567.98, now + 0.2, 0.28, 0.15);   // G6
  playTingBell(ctx, 2093.0, now + 0.31, 0.5, 0.15);    // C7
}

/**
 * Subtle crisp tap when flipping a flashcard.
 */
export function playFlipSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTingBell(ctx, 987.77, now, 0.12, 0.07); // B5 soft ting
}
