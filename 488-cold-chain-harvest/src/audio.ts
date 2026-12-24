import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey = 'place' | 'harvest' | 'dispatch' | 'spoil' | 'shock' | 'levelup' | 'click';

export class AudioController {
  private audio: AudioManager;
  private loaded = false;
  private startedBgm = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.58,
      muteStorageKey: 'cold-chain-harvest-muted',
      defaultSfxMinGapMs: 70,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load({
        bgm: 'assets/audio/bgm_atlas.mp3',
        place: 'assets/audio/sfx_place.wav',
        harvest: 'assets/audio/sfx_harvest.wav',
        dispatch: 'assets/audio/sfx_dispatch.wav',
        spoil: 'assets/audio/sfx_spoil.wav',
        shock: 'assets/audio/sfx_shock.wav',
        levelup: 'assets/audio/sfx_levelup.wav',
        click: 'assets/audio/sfx_click.wav',
      });
    } catch {
      // Ignore audio load errors in headless environments
    }
  }

  unlockAndStartBgm(): void {
    try {
      this.audio.unlock();
      if (!this.startedBgm) {
        this.startedBgm = true;
        this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      }
    } catch {
      // Ignore autoplay errors
    }
  }

  play(key: SfxKey, opts?: { volume?: number; jitter?: number }): void {
    try {
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.55,
        jitter: opts?.jitter ?? 0.05,
        minGapMs: key === 'dispatch' ? 220 : 80,
      });
    } catch {
      // Safe fallback
    }
  }

  toggleMute(): boolean {
    try {
      return this.audio.toggleMute();
    } catch {
      return false;
    }
  }

  isMuted(): boolean {
    try {
      return this.audio.isMuted();
    } catch {
      return false;
    }
  }

  dispose(): void {
    try {
      this.audio.dispose();
    } catch {
      // Ignore
    }
  }
}
