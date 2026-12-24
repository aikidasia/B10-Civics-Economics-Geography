import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class AudioController {
  private audio: AudioManager;
  private bgmLoaded = false;
  private started = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.38,
      sfxVolume: 0.55,
      muteStorageKey: 'surge_solvency_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async unlockAndStartBgm(): Promise<void> {
    this.audio.unlock();
    if (!this.bgmLoaded) {
      this.bgmLoaded = true;
      try {
        await this.audio.load({ coast_bgm: 'assets/audio/ambient_coast.mp3' });
      } catch {
        // Fallback silently if audio decoding fails in headless mode
      }
    }
    if (!this.started) {
      this.started = true;
      try {
        this.audio.playBgm('coast_bgm', { loop: true, volume: 0.36, fadeMs: 600 });
      } catch {
        // Safe no-op
      }
    }
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  private getCtx(): { ctx: AudioContext; dest: GainNode } | null {
    if (this.audio.isMuted()) return null;
    this.audio.unlock();
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest) return null;
    return { ctx, dest };
  }

  public playClick(): void {
    const env = this.getCtx();
    if (!env) return;
    const { ctx, dest } = env;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.055);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playToggle(high = true): void {
    const env = this.getCtx();
    if (!env) return;
    const { ctx, dest } = env;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(high ? 340 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(high ? 580 : 300, now + 0.09);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playBuild(): void {
    const env = this.getCtx();
    if (!env) return;
    const { ctx, dest } = env;
    const now = ctx.currentTime;

    // Two-tone construction thud + crisp chime
    const freqs = [220, 440, 660];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      const t0 = now + i * 0.055;
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.2, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 0.17);
    });
  }

  public playLedgerChime(positive = true): void {
    const env = this.getCtx();
    if (!env) return;
    const { ctx, dest } = env;
    const now = ctx.currentTime;

    const notes = positive ? [523.25, 659.25, 783.99] : [392.0, 349.23, 293.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playSurgeWave(intensity: 1 | 2 | 3): void {
    const env = this.getCtx();
    if (!env) return;
    const { ctx, dest } = env;
    const now = ctx.currentTime;
    const dur = 0.65 + intensity * 0.28;

    // Filtered white noise ocean surge swell
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.8;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(180, now);
    filter.frequency.exponentialRampToValueAtTime(420 + intensity * 180, now + dur * 0.45);
    filter.frequency.exponentialRampToValueAtTime(140, now + dur);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.22 + intensity * 0.08, now + dur * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(now);
    noise.stop(now + dur + 0.05);
  }

  public playEndFanfare(victory: boolean): void {
    const env = this.getCtx();
    if (!env) return;
    const { ctx, dest } = env;
    const now = ctx.currentTime;

    const notes = victory ? [523.25, 659.25, 783.99, 1046.5] : [311.13, 293.66, 261.63, 196.0];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = victory ? 'triangle' : 'sawtooth';
      const t = now + idx * 0.12;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(victory ? 0.2 : 0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }
}
