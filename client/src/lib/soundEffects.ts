/**
 * Pleasant, soft Web Audio API Sound Effects Synthesizer for Triết Học Master.
 * Uses warm sine/triangle harmonics with smooth envelopes (zero external MP3 files needed).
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
  }
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = opts.type || 'sine';

  osc.frequency.setValueAtTime(opts.freqStart, opts.startTime);
  if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
    osc.frequency.exponentialRampToValueAtTime(opts.freqEnd, opts.startTime + opts.duration);
  }

  // Soft click-free attack & smooth exponential release
  gain.gain.setValueAtTime(0.0001, opts.startTime);
  gain.gain.linearRampToValueAtTime(opts.peakGain, opts.startTime + Math.min(0.012, opts.duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, opts.startTime + opts.duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(opts.startTime);
  osc.stop(opts.startTime + opts.duration + 0.01);
}

/**
 * Soft, pleasant tactile "pop" when clicking an answer choice (A, B, C, D).
 */
export function playSelectSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Gentle marimba-like droplet pop
  playTone(ctx, {
    freqStart: 480,
    freqEnd: 640,
    type: 'sine',
    startTime: now,
    duration: 0.055,
    peakGain: 0.085,
  });
  playTone(ctx, {
    freqStart: 960,
    freqEnd: 1200,
    type: 'triangle',
    startTime: now,
    duration: 0.035,
    peakGain: 0.025,
  });
}

/**
 * Bright, warm major-chord chime when answering CORRECTLY (C5 -> E5 -> G5).
 */
export function playCorrectSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [
    { freq: 523.25, delay: 0, dur: 0.16, gain: 0.11 },      // C5
    { freq: 659.25, delay: 0.075, dur: 0.18, gain: 0.11 },  // E5
    { freq: 783.99, delay: 0.15, dur: 0.26, gain: 0.12 },   // G5
  ];
  for (const n of notes) {
    playTone(ctx, {
      freqStart: n.freq,
      type: 'sine',
      startTime: now + n.delay,
      duration: n.dur,
      peakGain: n.gain,
    });
    // Subtle warm harmonic overtone
    playTone(ctx, {
      freqStart: n.freq * 2,
      type: 'triangle',
      startTime: now + n.delay,
      duration: n.dur * 0.7,
      peakGain: n.gain * 0.18,
    });
  }
}

/**
 * Calm, soft muted double-note when answering INCORRECTLY (never harsh or jarring).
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
 * Celebratory warm chime when completing an exam or mastering a weak question.
 */
export function playCelebrateSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  notes.forEach((freq, i) => {
    playTone(ctx, {
      freqStart: freq,
      type: 'sine',
      startTime: now + i * 0.085,
      duration: i === notes.length - 1 ? 0.38 : 0.18,
      peakGain: 0.1,
    });
  });
}

/**
 * Gentle soft tap when flipping a flashcard.
 */
export function playFlipSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, {
    freqStart: 380,
    freqEnd: 560,
    type: 'sine',
    startTime: now,
    duration: 0.06,
    peakGain: 0.06,
  });
}
