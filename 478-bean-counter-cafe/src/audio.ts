import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export class CafeAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.55,
      muteStorageKey: 'bean_counter_cafe_muted',
      defaultSfxMinGapMs: 65,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load({
        bgm: 'assets/audio/cafe_bgm.mp3',
        cash: 'assets/audio/cash_register.wav',
        pour: 'assets/audio/espresso_pour.wav',
        click: 'assets/audio/ui_click.wav',
        breakdown: 'assets/audio/breakdown_alert.wav',
        repair: 'assets/audio/repair_clank.wav',
        day: 'assets/audio/day_chime.wav',
      });
    } catch {
      // Non-fatal in headless environments without audio device
    }
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    }
  }

  public playSfx(key: 'cash' | 'pour' | 'click' | 'breakdown' | 'repair' | 'day', volume = 0.55): void {
    this.manager.playSfx(key, { volume, jitter: 0.06 });
  }

  public toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    return muted;
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
