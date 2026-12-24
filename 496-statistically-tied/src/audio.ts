import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class StudioAudio {
  private audio: AudioManager;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private isPlayingBgm = false;
  private lastTickAt = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.22,
      sfxVolume: 0.45,
      muteStorageKey: 'statistically_tied_muted',
    });
  }

  unlock(): void {
    this.audio.unlock();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted && !this.isPlayingBgm) {
      this.startBgm();
    }
    return muted;
  }

  startBgm(): void {
    this.audio.unlock();
    if (this.isPlayingBgm) return;
    this.isPlayingBgm = true;
    this.bgmStep = 0;

    // Subtle, tense election-night analytics pulse (112 BPM eighth-note grid = ~268ms)
    const schedulePulse = () => {
      if (!this.isPlayingBgm) return;
      const ctx = this.audio.context;
      const dest = this.audio.bgmGain;
      if (ctx && dest && ctx.state === 'running' && !this.audio.isMuted()) {
        this.playBgmStep(ctx, dest, this.bgmStep);
      }
      this.bgmStep = (this.bgmStep + 1) % 16;
    };

    schedulePulse();
    this.bgmTimer = window.setInterval(schedulePulse, 268);
  }

  stopBgm(): void {
    this.isPlayingBgm = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private playBgmStep(ctx: AudioContext, dest: GainNode, step: number): void {
    const now = ctx.currentTime;
    // Deep broadcast bass ostinato (D minor / F / C / G progression feel)
    const bassNotes = [73.42, 73.42, 73.42, 87.31, 65.41, 65.41, 98.0, 87.31];
    if (step % 2 === 0) {
      const freq = bassNotes[Math.floor(step / 2) % bassNotes.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(240, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    // Crisp analytics telemetry arpeggio pings
    const arpFreqs = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 392.0, 329.63];
    if (step % 2 === 1) {
      const freq = arpFreqs[Math.floor(step / 2) % arpFreqs.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.18);
    }

    // Subtle hi-hat / data clock tick on offbeats
    if (step % 4 === 2) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1760, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.018, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.045);
    }
  }

  playTick(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastTickAt < 45) return;
    this.lastTickAt = nowMs;
    this.withSfx((ctx, dest) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.03);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.04);
    });
  }

  playClick(): void {
    this.withSfx((ctx, dest) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.05);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.065);
    });
  }

  playBreakingNews(): void {
    this.withSfx((ctx, dest) => {
      const now = ctx.currentTime;
      const notes = [587.33, 880.0, 587.33, 880.0];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.095;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1600, t);
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.09);
      });
    });
  }

  playDisputeAlert(): void {
    this.withSfx((ctx, dest) => {
      const now = ctx.currentTime;
      const freqs = [440, 554.37, 659.25];
      freqs.forEach((f, i) => {
        const t = now + i * 0.08;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    });
  }

  playCountdownTick(): void {
    this.withSfx((ctx, dest) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.5, now);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.06);
    });
  }

  playSuccess(): void {
    this.withSfx((ctx, dest) => {
      const now = ctx.currentTime;
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((freq, idx) => {
        const t = now + idx * 0.06;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.2, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    });
  }

  playError(): void {
    this.withSfx((ctx, dest) => {
      const now = ctx.currentTime;
      [185, 138.59].forEach((freq, idx) => {
        const t = now + idx * 0.12;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(700, t);
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    });
  }

  private withSfx(fn: (ctx: AudioContext, dest: GainNode) => void): void {
    this.audio.unlock();
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || this.audio.isMuted()) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    fn(ctx, dest);
  }

  dispose(): void {
    this.stopBgm();
    this.audio.dispose();
  }
}
