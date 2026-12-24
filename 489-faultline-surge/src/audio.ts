import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'toggle'
  | 'select'
  | 'fund'
  | 'refund'
  | 'warning'
  | 'quake'
  | 'surge'
  | 'results';

export class AudioController {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.38,
      sfxVolume: 0.65,
      muteStorageKey: 'faultline_surge_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/tactical_ambient.mp3',
      toggle: 'assets/audio/sfx_toggle.wav',
      select: 'assets/audio/sfx_select.wav',
      fund: 'assets/audio/sfx_fund.wav',
      refund: 'assets/audio/sfx_refund.wav',
      warning: 'assets/audio/sfx_warning.wav',
      quake: 'assets/audio/sfx_quake.wav',
      surge: 'assets/audio/sfx_surge.wav',
      results: 'assets/audio/sfx_results.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 900 });
    }
  }

  playSfx(key: SfxKey, opts?: { volume?: number; jitter?: number }): void {
    this.manager.unlock();
    this.manager.playSfx(key, {
      volume: opts?.volume ?? 0.72,
      jitter: opts?.jitter ?? 0.04,
    });
  }

  toggleMute(): boolean {
    this.manager.unlock();
    const next = this.manager.toggleMute();
    if (!next && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return next;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}
