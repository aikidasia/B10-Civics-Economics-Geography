import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'cold_chain_lifeline_mute',
      defaultSfxMinGapMs: 60,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/bgm_cold_grid.mp3',
      dispatch: 'assets/audio/sfx_dispatch.wav',
      warning: 'assets/audio/sfx_warning.wav',
      customs_clear: 'assets/audio/sfx_customs_clear.wav',
      storm_alert: 'assets/audio/sfx_storm_alert.wav',
      delivery: 'assets/audio/sfx_delivery.wav',
      supercool: 'assets/audio/sfx_supercool.wav',
      spoil: 'assets/audio/sfx_spoil.wav',
      click: 'assets/audio/sfx_click.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    }
  }

  playSfx(
    key:
      | 'dispatch'
      | 'warning'
      | 'customs_clear'
      | 'storm_alert'
      | 'delivery'
      | 'supercool'
      | 'spoil'
      | 'click',
    volume = 0.75
  ): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, { volume, jitter: 0.04 });
  }

  toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
