/**
 * Zero-dependency Web Audio synthesizer for crisp retro-terminal feedback
 * + unmistakable, speaker-audible "Chaos Noise" distraction mode:
 *   - Continuous radio-static & tension-drone bed during active rounds
 *   - Loud distraction bursts (fake DM pings, static crackles, heartbeat thumps,
 *     alarm sweeps, and pager glitches)
 *   - Async-safe AudioContext unlock & resume (never drops sounds on Safari/Chrome/mobile)
 */

class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.chaosEnabled = false;
    this.chaosTimer = null;
    this.chaosBedNodes = null;
    this.chaosSessionId = 0;
  }

  _ensureContext() {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        this.ctx = null;
        return null;
      }

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.15;

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(compressor);
      compressor.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  unlock() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state !== "running") {
      Promise.resolve(ctx.resume?.()).catch(() => {});
    }
    // Play a 1-sample silent buffer to unlock iOS/Safari WebAudio on first user gesture
    try {
      const buf = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore if context is not ready yet
    }
  }

  withAudio(fn) {
    if (this.muted) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === "running") {
      fn(ctx);
      return;
    }
    Promise.resolve(ctx.resume?.())
      .then(() => {
        if (!this.muted && this.ctx && this.ctx.state === "running") {
          fn(this.ctx);
        }
      })
      .catch(() => {});
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopChaos();
    else this.unlock();
    return this.muted;
  }

  setChaos(enabled, activePlay = false) {
    this.chaosEnabled = Boolean(enabled);
    if (!this.chaosEnabled) {
      this.stopChaos();
      return this.chaosEnabled;
    }
    // Explicitly turning Chaos ON should unmute so the user actually hears it
    if (this.muted) {
      this.muted = false;
    }
    this.unlock();
    this.chaosPreview();
    if (activePlay) this.startChaos();
    return this.chaosEnabled;
  }

  _scheduleTone(ctx, freq, duration = 0.1, type = "square", gainVal = 0.22, delay = 0, freqEnd = null) {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.master || ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  tone(freq, duration = 0.1, type = "square", gainVal = 0.2, delay = 0, freqEnd = null) {
    this.withAudio((ctx) => this._scheduleTone(ctx, freq, duration, type, gainVal, delay, freqEnd));
  }

  _scheduleNoiseBurst(ctx, duration = 0.2, gainVal = 0.34, delay = 0, centerFreq = null) {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = centerFreq ?? 1100 + Math.random() * 1900;
    filter.Q.value = 0.75;

    const gain = ctx.createGain();
    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master || ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  noiseBurst(duration = 0.2, gainVal = 0.34, delay = 0, centerFreq = null) {
    this.withAudio((ctx) => this._scheduleNoiseBurst(ctx, duration, gainVal, delay, centerFreq));
  }

  chaosPreview() {
    this.withAudio((ctx) => {
      // Unmistakable ~0.55s chaos check: radio static + alarm sweep + urgent double ping
      this._scheduleNoiseBurst(ctx, 0.26, 0.38, 0, 1600);
      this._scheduleTone(ctx, 420, 0.22, "sawtooth", 0.24, 0, 980);
      this._scheduleTone(ctx, 1046.5, 0.11, "triangle", 0.34, 0.22);
      this._scheduleTone(ctx, 1568, 0.16, "triangle", 0.36, 0.33);
    });
  }

  _startChaosBed(sessionId) {
    this.withAudio((ctx) => {
      if (sessionId !== this.chaosSessionId || !this.chaosEnabled || this.muted) return;
      this._stopChaosBed();

      // Continuous 2-second looping radio static hiss
      const length = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.value = 1500;
      noiseFilter.Q.value = 0.9;

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      noiseGain.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 0.15);

      noiseSrc.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.master || ctx.destination);
      noiseSrc.start();

      // Subtle pulsing tension drone (210 Hz sawtooth through lowpass, modulated by 2.4 Hz LFO)
      const droneOsc = ctx.createOscillator();
      droneOsc.type = "sawtooth";
      droneOsc.frequency.value = 210;

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 2.4;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 28;
      lfo.connect(lfoDepth);
      lfoDepth.connect(droneOsc.frequency);

      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = "lowpass";
      droneFilter.frequency.value = 520;

      const droneGain = ctx.createGain();
      droneGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      droneGain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.15);

      droneOsc.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(this.master || ctx.destination);
      droneOsc.start();
      lfo.start();

      this.chaosBedNodes = { noiseSrc, noiseGain, droneOsc, lfo, droneGain };
    });
  }

  _stopChaosBed() {
    if (!this.chaosBedNodes) return;
    const { noiseSrc, droneOsc, lfo } = this.chaosBedNodes;
    try {
      noiseSrc.stop();
      noiseSrc.disconnect();
    } catch {}
    try {
      droneOsc.stop();
      droneOsc.disconnect();
    } catch {}
    try {
      lfo.stop();
      lfo.disconnect();
    } catch {}
    this.chaosBedNodes = null;
  }

  playRandomChaosEvent() {
    this.withAudio((ctx) => {
      const r = Math.random();
      if (r < 0.24) {
        // Loud fake urgent DM / phone double-ping
        this._scheduleTone(ctx, 1046.5, 0.11, "triangle", 0.36, 0);
        this._scheduleTone(ctx, 1568, 0.15, "triangle", 0.38, 0.1);
      } else if (r < 0.46) {
        // Harsh radio static crackle burst
        this._scheduleNoiseBurst(ctx, 0.22 + Math.random() * 0.14, 0.4, 0);
      } else if (r < 0.66) {
        // Punchy speaker-audible double heartbeat thump
        this._scheduleTone(ctx, 165, 0.15, "triangle", 0.45, 0, 110);
        this._scheduleTone(ctx, 130, 0.17, "triangle", 0.4, 0.17, 85);
      } else if (r < 0.84) {
        // Urgent rising-falling alarm warble
        this._scheduleTone(ctx, 640, 0.16, "sawtooth", 0.24, 0, 1140);
        this._scheduleTone(ctx, 1140, 0.16, "sawtooth", 0.24, 0.16, 620);
      } else {
        // Staccato pager / modem 3-beep alert
        this._scheduleTone(ctx, 1320, 0.07, "square", 0.24, 0);
        this._scheduleTone(ctx, 980, 0.07, "square", 0.24, 0.085);
        this._scheduleTone(ctx, 1480, 0.09, "square", 0.26, 0.17);
      }
    });
  }

  startChaos() {
    if (!this.chaosEnabled || this.muted) return;
    this.stopChaos();
    const sessionId = ++this.chaosSessionId;
    this.unlock();
    this._startChaosBed(sessionId);

    // Fire an immediate distraction burst right as the round begins
    this.chaosTimer = setTimeout(() => {
      if (sessionId !== this.chaosSessionId || !this.chaosEnabled || this.muted) return;
      this.playRandomChaosEvent();

      const scheduleNext = () => {
        if (sessionId !== this.chaosSessionId || !this.chaosEnabled || this.muted) return;
        const delayMs = 550 + Math.floor(Math.random() * 800);
        this.chaosTimer = setTimeout(() => {
          if (sessionId !== this.chaosSessionId || !this.chaosEnabled || this.muted) return;
          this.playRandomChaosEvent();
          scheduleNext();
        }, delayMs);
      };
      scheduleNext();
    }, 180);
  }

  stopChaos() {
    this.chaosSessionId += 1;
    if (this.chaosTimer) {
      clearTimeout(this.chaosTimer);
      this.chaosTimer = null;
    }
    this._stopChaosBed();
  }

  tickUrgent(secondsLeft) {
    if (this.muted || !this.chaosEnabled) return;
    const freq = secondsLeft <= 3 ? 1180 : 860;
    this.tone(freq, 0.07, "square", 0.26);
    if (secondsLeft <= 3) {
      this.tone(155, 0.13, "triangle", 0.36, 0.03, 95);
    }
  }

  click() {
    this.tone(680, 0.04, "square", 0.1);
  }

  inspect() {
    this.tone(520, 0.05, "triangle", 0.13);
    this.tone(780, 0.06, "triangle", 0.13, 0.05);
  }

  survive() {
    this.tone(523.25, 0.09, "triangle", 0.18, 0);
    this.tone(659.25, 0.09, "triangle", 0.18, 0.08);
    this.tone(783.99, 0.16, "triangle", 0.2, 0.16);
  }

  rekt() {
    this.tone(240, 0.16, "sawtooth", 0.2, 0);
    this.tone(175, 0.2, "sawtooth", 0.2, 0.13);
    this.tone(110, 0.3, "sawtooth", 0.22, 0.28);
  }

  victory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.14, "triangle", 0.18, i * 0.09);
    });
  }
}

export const sfx = new SoundFX();
