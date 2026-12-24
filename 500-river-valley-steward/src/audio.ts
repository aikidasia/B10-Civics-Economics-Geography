import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'build'
  | 'click'
  | 'splash'
  | 'coin'
  | 'monsoon'
  | 'era_unlock'
  | 'demolish';

export class ValleyAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.65,
      muteStorageKey: 'river_valley_steward_muted',
      defaultSfxMinGapMs: 70,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_valley.mp3',
      build: 'assets/audio/sfx_build.wav',
      click: 'assets/audio/sfx_click.wav',
      splash: 'assets/audio/sfx_splash.wav',
      coin: 'assets/audio/sfx_coin.wav',
      monsoon: 'assets/audio/sfx_monsoon.wav',
      era_unlock: 'assets/audio/sfx_era_unlock.wav',
      demolish: 'assets/audio/sfx_demolish.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    }
  }

  playSfx(key: SfxKey, opts?: { volume?: number; jitter?: number }): void {
    this.audio.playSfx(key, {
      volume: opts?.volume ?? 0.65,
      jitter: opts?.jitter ?? 0.06,
    });
  }

  toggleMute(): boolean {
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    this.audio.dispose();
  }
}
