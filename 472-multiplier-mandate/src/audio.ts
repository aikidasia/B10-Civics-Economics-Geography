import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class FiscalAudio {
  private manager: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private lastTickTime = 0;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'multiplier_mandate_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  public async unlockAndStartBgm(): Promise<void> {
    this.manager.unlock();
    if (!this.bgmLoaded) {
      this.bgmLoaded = true;
      await this.manager.load({ bgm: 'assets/audio/bgm_treasury.mp3' });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, fadeMs: 600 });
    }
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    return this.manager.toggleMute();
  }

  private getCtx(): { ctx: AudioContext; out: GainNode } | null {
    const ctx = this.manager.context;
    const out = this.manager.sfxGain;
    if (!ctx || !out || this.manager.isMuted()) return null;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    return { ctx, out };
  }

  public playTick(pitchShift = 0): void {
    const nowMs = performance.now();
    if (nowMs - this.lastTickTime < 42) return;
    this.lastTickTime = nowMs;

    const nodes = this.getCtx();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 520 + Math.max(-180, Math.min(260, pitchShift * 4));
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.032);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playEnactGavel(): void {
    const nodes = this.getCtx();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const now = ctx.currentTime;

    // Warm low parliamentary thud + crisp emerald chime
    const low = ctx.createOscillator();
    const lowGain = ctx.createGain();
    low.type = 'sine';
    low.frequency.setValueAtTime(145, now);
    low.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    lowGain.gain.setValueAtTime(0.32, now);
    lowGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    low.connect(lowGain);
    lowGain.connect(out);
    low.start(now);
    low.stop(now + 0.18);

    const chimeFreqs = [440, 659.25];
    chimeFreqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.04);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.04);
      gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.04 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.04 + 0.32);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.35);
    });
  }

  public playCascadePulse(roundIndex: number, isExpansion: boolean): void {
    const nodes = this.getCtx();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const now = ctx.currentTime;

    const expansionScale = [329.63, 392.0, 493.88, 587.33, 659.25];
    const contractionScale = [523.25, 440.0, 392.0, 329.63, 293.66];
    const freqs = isExpansion ? expansionScale : contractionScale;
    const freq = freqs[Math.min(freqs.length - 1, Math.max(0, roundIndex))];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * (isExpansion ? 1.03 : 0.97), now + 0.18);

    const vol = Math.max(0.07, 0.2 - roundIndex * 0.022);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playQuarterResult(severity: 'positive' | 'warning' | 'danger'): void {
    const nodes = this.getCtx();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const now = ctx.currentTime;

    if (severity === 'positive') {
      const chord = [392.0, 493.88, 587.33, 783.99];
      chord.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.055);
        gain.gain.setValueAtTime(0.0001, now + i * 0.055);
        gain.gain.linearRampToValueAtTime(0.13, now + i * 0.055 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.42);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.46);
      });
    } else if (severity === 'warning') {
      const notes = [349.23, 311.13];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 950;
        osc.frequency.setValueAtTime(f, now + i * 0.11);
        gain.gain.setValueAtTime(0.0001, now + i * 0.11);
        gain.gain.linearRampToValueAtTime(0.11, now + i * 0.11 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.24);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now + i * 0.11);
        osc.stop(now + i * 0.11 + 0.27);
      });
    } else {
      // Credit downgrade / unrest alarm
      const notes = [261.63, 220.0, 174.61];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 820;
        osc.frequency.setValueAtTime(f, now + i * 0.12);
        gain.gain.setValueAtTime(0.0001, now + i * 0.12);
        gain.gain.linearRampToValueAtTime(0.14, now + i * 0.12 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 0.28);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now + i * 0.12);
        osc.stop(now + i * 0.12 + 0.3);
      });
    }
  }
}
