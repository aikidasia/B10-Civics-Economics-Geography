import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName =
  | 'paint'
  | 'erase'
  | 'district_valid'
  | 'warning'
  | 'straighten'
  | 'boom'
  | 'victory'
  | 'tab';

export class SoundController {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.55,
      muteStorageKey: 'ballot_borders_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load({
        bgm: 'assets/audio/bgm_editorial.mp3',
        paint: 'assets/audio/paint.wav',
        erase: 'assets/audio/erase.wav',
        district_valid: 'assets/audio/district_valid.wav',
        warning: 'assets/audio/warning.wav',
        straighten: 'assets/audio/straighten.wav',
        boom: 'assets/audio/boom.wav',
        victory: 'assets/audio/victory.wav',
        tab: 'assets/audio/tab.wav',
      });
    } catch {
      // Ignore load issues in restricted environments
    }
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.24, fadeMs: 600 });
    }
  }

  public play(name: SfxName, opts?: { rate?: number; jitter?: number }): void {
    this.mgr.playSfx(name, {
      rate: opts?.rate ?? 1.0,
      jitter: opts?.jitter ?? 0.04,
      minGapMs: name === 'paint' ? 40 : 90,
    });
  }

  public toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public setVolume(v: number): void {
    const clamped = Math.max(0, Math.min(1, v));
    this.mgr.setBgmVolume(clamped * 0.35);
    this.mgr.setSfxVolume(clamped * 0.75);
  }
}
