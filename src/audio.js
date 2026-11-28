/**
 * Zero-dependency Web Audio synthesizer for crisp retro-terminal feedback
 * + punchy, speaker-audible "Chaos Noise" distraction mode (heartbeats,
 * radio static bursts, fake notification pings, radar warbles, and urgent ticks).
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
    if (!this.chaosEnabled || this.muted) {
      this.stopChaos();
    } else {
      // Always play an immediate audible preview burst when toggled ON!
      this.chaosPreview();
      if (activePlay) this.startChaos();
    }
    return this.chaosEnabled;
  }

  tone(freq, duration = 0.09, type = "square", gainVal = 0.14, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  noiseBurst(duration = 0.14, gainVal = 0.16) {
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
    filter.frequency.value = 900 + Math.random() * 2200;
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  chaosPreview() {
    this.noiseBurst(0.14, 0.16);
    this.tone(180, 0.12, "sawtooth", 0.14, 0);
    this.tone(880, 0.08, "square", 0.12, 0.09);
    this.tone(1175, 0.11, "sine", 0.14, 0.16);
  }

  playRandomChaosEvent() {
    const r = Math.random();
    if (r < 0.28) {
      // Distracting fake urgent DM / phone ping
      this.tone(1046.5, 0.08, "triangle", 0.18, 0);
      this.tone(1396.9, 0.11, "triangle", 0.18, 0.08);
    } else if (r < 0.54) {
      // Audible radio static / glitch burst
      this.noiseBurst(0.12 + Math.random() * 0.12, 0.16);
    } else if (r < 0.78) {
      // Punchy speaker-audible heartbeat thump (150 Hz -> 110 Hz)
      this.tone(150, 0.13, "triangle", 0.24, 0);
      this.tone(115, 0.15, "triangle", 0.2, 0.16);
    } else {
      // Urgent radar / modem double-chirp
      this.tone(920, 0.06, "sawtooth", 0.13, 0);
      this.tone(640, 0.08, "sawtooth", 0.13, 0.07);
      this.tone(1100, 0.05, "square", 0.1, 0.16);
    }
  }

  startChaos() {
    if (!this.chaosEnabled || this.muted) return;
    this.stopChaos();
    this.init();

    // Fire an immediate distraction burst right as the round begins!
    this.chaosTimer = setTimeout(() => {
      if (!this.chaosEnabled || this.muted) return;
      this.playRandomChaosEvent();

      const scheduleNext = () => {
        if (!this.chaosEnabled || this.muted) return;
        const delayMs = 450 + Math.floor(Math.random() * 950);
        this.chaosTimer = setTimeout(() => {
          if (!this.chaosEnabled || this.muted) return;
          this.playRandomChaosEvent();
          scheduleNext();
        }, delayMs);
      };
      scheduleNext();
    }, 220);
  }

  stopChaos() {
    if (this.chaosTimer) {
      clearTimeout(this.chaosTimer);
      this.chaosTimer = null;
    }
  }

  tickUrgent(secondsLeft) {
    if (this.muted || !this.chaosEnabled) return;
    const freq = secondsLeft <= 3 ? 1120 : 820;
    this.tone(freq, 0.06, "square", 0.15);
    if (secondsLeft <= 3) {
      this.tone(145, 0.11, "triangle", 0.22, 0.03);
    }
  }

  click() {
    this.tone(680, 0.04, "square", 0.08);
  }

  inspect() {
    this.tone(520, 0.05, "triangle", 0.1);
    this.tone(780, 0.06, "triangle", 0.1, 0.05);
  }

  survive() {
    this.tone(523.25, 0.09, "triangle", 0.14, 0);
    this.tone(659.25, 0.09, "triangle", 0.14, 0.08);
    this.tone(783.99, 0.16, "triangle", 0.16, 0.16);
  }

  rekt() {
    this.tone(240, 0.16, "sawtooth", 0.16, 0);
    this.tone(175, 0.2, "sawtooth", 0.16, 0.13);
    this.tone(110, 0.3, "sawtooth", 0.18, 0.28);
  }

  victory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.14, "triangle", 0.15, i * 0.09);
    });
  }
}

export const sfx = new SoundFX();
