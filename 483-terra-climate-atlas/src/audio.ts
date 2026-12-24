import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'sculpt'
  | 'whoosh'
  | 'chime'
  | 'adapt'
  | 'mismatch'
  | 'volcano'
  | 'goal';

export class AtlasAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.52,
      muteStorageKey: 'terra_climate_atlas_muted',
      defaultSfxMinGapMs: 70,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/atlas_ambient.mp3',
      click: 'assets/audio/sfx_click.wav',
      sculpt: 'assets/audio/sfx_sculpt.wav',
      whoosh: 'assets/audio/sfx_whoosh.wav',
      chime: 'assets/audio/sfx_chime.wav',
      adapt: 'assets/audio/sfx_adapt.wav',
      mismatch: 'assets/audio/sfx_mismatch.wav',
      volcano: 'assets/audio/sfx_volcano.wav',
      goal: 'assets/audio/sfx_goal.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
    }
  }

  public play(key: SfxKey, opts?: { volume?: number; jitter?: number; minGapMs?: number }): void {
    this.manager.playSfx(key, {
      volume: opts?.volume ?? 0.55,
      jitter: opts?.jitter ?? 0.06,
      minGapMs: opts?.minGapMs ?? 80,
    });
  }

  public toggleMute(): boolean {
    this.manager.toggleMute();
    return this.manager.isMuted();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public dispose(): void {
    this.manager.dispose();
  }
}
