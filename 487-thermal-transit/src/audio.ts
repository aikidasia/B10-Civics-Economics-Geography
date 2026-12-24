import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKind =
  | 'rail'
  | 'park'
  | 'place'
  | 'roof'
  | 'demolish'
  | 'repair'
  | 'thermalOn'
  | 'thermalOff'
  | 'tramChime'
  | 'heatSpike'
  | 'brownout'
  | 'boom'
  | 'victory'
  | 'error'
  | 'uiClick';

export class SoundEngine {
  private mgr: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private lastSfxTime: Record<string, number> = {};

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.6,
      muteStorageKey: 'thermal_transit_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmLoaded) {
      this.bgmLoaded = true;
      this.mgr
        .load({ bgm: 'assets/audio/bgm_urban.mp3' })
        .then(({ loaded }) => {
          if (loaded.includes('bgm') && !this.bgmStarted) {
            this.bgmStarted = true;
            this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
          }
        })
        .catch(() => {
          // Graceful no-op if audio decoding fails in headless mode
        });
    } else if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 400 });
    }
  }

  public toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public play(kind: SfxKind): void {
    if (this.mgr.isMuted()) return;
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || ctx.state !== 'running') return;

    const nowMs = performance.now();
    if (nowMs - (this.lastSfxTime[kind] ?? 0) < 45) return;
    this.lastSfxTime[kind] = nowMs;

    const t = ctx.currentTime;
    switch (kind) {
      case 'uiClick':
        this.tone(ctx, bus, 'triangle', 620, 840, t, 0.055, 0.14);
        break;
      case 'place':
        this.tone(ctx, bus, 'triangle', 320, 480, t, 0.09, 0.22);
        this.tone(ctx, bus, 'sine', 640, 720, t + 0.04, 0.09, 0.14);
        break;
      case 'rail':
        this.tone(ctx, bus, 'square', 880, 1240, t, 0.04, 0.08);
        this.tone(ctx, bus, 'triangle', 440, 660, t + 0.025, 0.08, 0.18);
        break;
      case 'park':
        this.tone(ctx, bus, 'sine', 392, 523.25, t, 0.12, 0.18);
        this.tone(ctx, bus, 'sine', 523.25, 659.25, t + 0.06, 0.15, 0.16);
        break;
      case 'roof':
        this.tone(ctx, bus, 'sine', 740, 1180, t, 0.14, 0.16);
        this.tone(ctx, bus, 'triangle', 1180, 1480, t + 0.05, 0.12, 0.1);
        break;
      case 'demolish':
        this.tone(ctx, bus, 'sawtooth', 180, 72, t, 0.16, 0.2);
        this.noiseBurst(ctx, bus, t, 0.12, 0.14, 900);
        break;
      case 'repair':
        this.tone(ctx, bus, 'triangle', 440, 554, t, 0.09, 0.18);
        this.tone(ctx, bus, 'triangle', 554, 880, t + 0.07, 0.14, 0.2);
        break;
      case 'thermalOn':
        this.tone(ctx, bus, 'sine', 280, 860, t, 0.16, 0.16);
        this.tone(ctx, bus, 'triangle', 560, 1120, t + 0.05, 0.12, 0.09);
        break;
      case 'thermalOff':
        this.tone(ctx, bus, 'sine', 760, 300, t, 0.14, 0.15);
        break;
      case 'tramChime':
        this.tone(ctx, bus, 'sine', 784, 784, t, 0.14, 0.12);
        this.tone(ctx, bus, 'sine', 1046.5, 1046.5, t + 0.11, 0.22, 0.13);
        break;
      case 'heatSpike':
        this.tone(ctx, bus, 'sawtooth', 240, 195, t, 0.22, 0.16);
        this.tone(ctx, bus, 'sawtooth', 240, 195, t + 0.26, 0.26, 0.16);
        break;
      case 'brownout':
        this.tone(ctx, bus, 'sawtooth', 160, 58, t, 0.28, 0.18);
        break;
      case 'boom':
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          this.tone(ctx, bus, 'triangle', freq, freq, t + i * 0.07, 0.24, 0.18);
        });
        break;
      case 'victory':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
          this.tone(ctx, bus, 'triangle', freq, freq, t + i * 0.09, 0.35, 0.22);
        });
        break;
      case 'error':
        this.tone(ctx, bus, 'square', 210, 165, t, 0.11, 0.12);
        break;
    }
  }

  private tone(
    ctx: AudioContext,
    dest: AudioNode,
    type: OscillatorType,
    f0: number,
    f1: number,
    start: number,
    dur: number,
    peak: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, start);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), start + dur);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + Math.min(0.015, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private noiseBurst(
    ctx: AudioContext,
    dest: AudioNode,
    start: number,
    dur: number,
    peak: number,
    cutoff: number
  ): void {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, start);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(start);
  }
}
