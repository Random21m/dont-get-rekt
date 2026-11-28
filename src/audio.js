/**
 * Zero-dependency Web Audio synthesizer for crisp retro-terminal feedback.
 * No external MP3/WAV files needed.
 */

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (this.muted || typeof window === "undefined") return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, duration = 0.08, type = "square", gainVal = 0.06, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  click() {
    this.tone(680, 0.035, "square", 0.035);
  }

  inspect() {
    this.tone(520, 0.04, "triangle", 0.045);
    this.tone(780, 0.05, "triangle", 0.045, 0.04);
  }

  survive() {
    this.tone(523.25, 0.08, "triangle", 0.07, 0);
    this.tone(659.25, 0.08, "triangle", 0.07, 0.08);
    this.tone(783.99, 0.14, "triangle", 0.08, 0.16);
  }

  rekt() {
    this.tone(240, 0.14, "sawtooth", 0.08, 0);
    this.tone(175, 0.18, "sawtooth", 0.08, 0.12);
    this.tone(110, 0.28, "sawtooth", 0.09, 0.26);
  }

  victory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.12, "triangle", 0.07, i * 0.09);
    });
  }
}

export const sfx = new SoundFX();
