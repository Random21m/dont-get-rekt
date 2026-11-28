/**
 * Zero-dependency Web Audio synthesizer for crisp retro-terminal feedback
 * + optional "Chaos Noise" distraction mode (heartbeats, static bursts,
 * fake notification pings, and urgent countdown ticks).
 */

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.chaosEnabled = false;
    this.chaosTimer = null;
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
    if (this.muted) this.stopChaos();
    return this.muted;
  }

  setChaos(enabled, activePlay = false) {
    this.chaosEnabled = Boolean(enabled);
    if (!this.chaosEnabled || this.muted || !activePlay) {
      this.stopChaos();
    } else {
      this.startChaos();
    }
    return this.chaosEnabled;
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

  noiseBurst(duration = 0.09, gainVal = 0.035) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1200 + Math.random() * 1800;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  }

  startChaos() {
    if (!this.chaosEnabled || this.muted) return;
    this.stopChaos();
    this.init();

    const scheduleNext = () => {
      if (!this.chaosEnabled || this.muted) return;
      const delayMs = 650 + Math.floor(Math.random() * 1500);
      this.chaosTimer = setTimeout(() => {
        if (!this.chaosEnabled || this.muted) return;
        const r = Math.random();
        if (r < 0.28) {
          // Fake urgent DM/phone notification ping
          this.tone(1046.5, 0.06, "sine", 0.045, 0);
          this.tone(1318.5, 0.08, "sine", 0.045, 0.07);
        } else if (r < 0.54) {
          // Radio static / glitch burst
          this.noiseBurst(0.08 + Math.random() * 0.09, 0.03);
        } else if (r < 0.78) {
          // Low ominous heartbeat thump
          this.tone(68, 0.12, "sine", 0.09, 0);
          this.tone(56, 0.14, "sine", 0.07, 0.16);
        } else {
          // Double warning radar chirp
          this.tone(880, 0.045, "sawtooth", 0.03, 0);
          this.tone(660, 0.055, "sawtooth", 0.03, 0.06);
        }
        scheduleNext();
      }, delayMs);
    };

    scheduleNext();
  }

  stopChaos() {
    if (this.chaosTimer) {
      clearTimeout(this.chaosTimer);
      this.chaosTimer = null;
    }
  }

  tickUrgent(secondsLeft) {
    if (this.muted || !this.chaosEnabled) return;
    const freq = secondsLeft <= 3 ? 980 : 740;
    this.tone(freq, 0.04, "square", 0.035);
    if (secondsLeft <= 3) {
      this.tone(72, 0.09, "sine", 0.07, 0.02);
    }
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
