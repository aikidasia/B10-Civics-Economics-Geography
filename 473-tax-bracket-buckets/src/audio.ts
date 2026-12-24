import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class LabAudio {
  private manager: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;

  // Continuous water pour synth nodes
  private pourSource: AudioBufferSourceNode | null = null;
  private pourFilter: BiquadFilterNode | null = null;
  private pourGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'tax_bracket_buckets_mute',
    });
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmLoaded) {
      this.bgmLoaded = true;
      void this.manager.load({ bgm: 'assets/audio/bgm_lab.mp3' }).then(({ loaded }) => {
        if (loaded.includes('bgm') && !this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
        }
      });
    } else if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 400 });
    }
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    const nextMuted = this.manager.toggleMute();
    if (nextMuted) {
      this.stopPour();
    }
    return nextMuted;
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink-ish filtering for smooth water sound
      lastOut = (lastOut + 0.06 * white) / 1.06;
      data[i] = lastOut * 2.8;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public startPour(fillRatio = 0.2): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const sfxOut = this.manager.sfxGain;
    if (!ctx || !sfxOut || this.pourSource) return;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520 + fillRatio * 560, ctx.currentTime);
    filter.Q.setValueAtTime(2.6, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.24, ctx.currentTime + 0.12);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfxOut);
    src.start();

    this.pourSource = src;
    this.pourFilter = filter;
    this.pourGain = gain;
  }

  public updatePourPitch(fillRatio: number): void {
    const ctx = this.manager.context;
    if (!ctx || !this.pourFilter) return;
    const freq = 500 + Math.max(0, Math.min(1, fillRatio)) * 680;
    this.pourFilter.frequency.setTargetAtTime(freq, ctx.currentTime, 0.08);
  }

  public stopPour(): void {
    const ctx = this.manager.context;
    if (this.pourGain && ctx) {
      try {
        this.pourGain.gain.cancelScheduledValues(ctx.currentTime);
        this.pourGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      } catch {
        // ignore audio scheduling edge cases
      }
    }
    const src = this.pourSource;
    this.pourSource = null;
    this.pourFilter = null;
    this.pourGain = null;
    if (src) {
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // already stopped
        }
      }, 120);
    }
  }

  public playClick(): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const sfxOut = this.manager.sfxGain;
    if (!ctx || !sfxOut) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(sfxOut);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playBubble(tierIndex = 0): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const sfxOut = this.manager.sfxGain;
    if (!ctx || !sfxOut) return;

    const now = ctx.currentTime;
    const baseFreq = 320 + tierIndex * 85 + Math.random() * 45;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.9, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(sfxOut);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playSplash(): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const sfxOut = this.manager.sfxGain;
    if (!ctx || !sfxOut) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(450, now + 0.16);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfxOut);
    src.start(now);
    src.stop(now + 0.2);
  }

  public playRaise(): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const sfxOut = this.manager.sfxGain;
    if (!ctx || !sfxOut) return;

    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25]; // A major triad
    notes.forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(sfxOut);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playChime(): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const sfxOut = this.manager.sfxGain;
    if (!ctx || !sfxOut) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5]; // Cheerful Cmaj9 chime
    notes.forEach((freq, i) => {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);

      osc.connect(gain);
      harmonic.connect(gain);
      gain.connect(sfxOut);
      osc.start(t);
      harmonic.start(t);
      osc.stop(t + 0.58);
      harmonic.stop(t + 0.58);
    });
  }

  public dispose(): void {
    this.stopPour();
    this.manager.dispose();
  }
}
