import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class TrailAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private rainBuffer: AudioBuffer | null = null;
  private rainActive = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'contour_trailblazer_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  async initAndUnlock(): Promise<void> {
    this.audio.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.audio.load({
        bgm: 'assets/audio/bgm_trail.mp3',
        click: 'assets/audio/sfx_click.wav',
        undo: 'assets/audio/sfx_undo.wav',
        warn: 'assets/audio/sfx_grade_warn.wav',
        morph3d: 'assets/audio/sfx_morph_3d.wav',
        morph2d: 'assets/audio/sfx_morph_2d.wav',
        footstep: 'assets/audio/sfx_footstep.wav',
        stumble: 'assets/audio/sfx_stumble.wav',
        boulder: 'assets/audio/sfx_boulder.wav',
        celebrate: 'assets/audio/sfx_celebrate.wav',
        rain: 'assets/audio/sfx_rain.wav',
      });
      this.preloadRainLoop();
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    }
  }

  private async preloadRainLoop(): Promise<void> {
    const ctx = this.audio.context;
    if (!ctx) return;
    try {
      const resp = await fetch('assets/audio/sfx_rain.wav');
      const buf = await resp.arrayBuffer();
      this.rainBuffer = await ctx.decodeAudioData(buf);
      if (this.rainActive) {
        this.startRainLoop();
      }
    } catch {
      // Ignore rain decode failure in headless browsers
    }
  }

  setRainAmbience(active: boolean): void {
    this.rainActive = active;
    if (active) {
      this.startRainLoop();
    } else {
      this.stopRainLoop();
    }
  }

  private startRainLoop(): void {
    const ctx = this.audio.context;
    const bus = this.audio.sfxGain;
    if (!ctx || !bus || !this.rainBuffer || this.rainSource) return;
    const src = ctx.createBufferSource();
    src.buffer = this.rainBuffer;
    src.loop = true;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 0.5);
    src.connect(gain);
    gain.connect(bus);
    src.start();
    this.rainSource = src;
    this.rainGain = gain;
  }

  private stopRainLoop(): void {
    if (!this.rainSource || !this.rainGain) return;
    const ctx = this.audio.context;
    const src = this.rainSource;
    const gain = this.rainGain;
    this.rainSource = null;
    this.rainGain = null;
    if (ctx) {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // already stopped
        }
      }, 400);
    }
  }

  play(key: 'click' | 'undo' | 'warn' | 'morph3d' | 'morph2d' | 'footstep' | 'stumble' | 'boulder' | 'celebrate', opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loaded) return;
    this.audio.playSfx(key, opts);
  }

  toggleMute(): boolean {
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    this.stopRainLoop();
    this.audio.dispose();
  }
}
