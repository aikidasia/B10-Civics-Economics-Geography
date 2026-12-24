import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/valley_bgm.mp3',
  click: 'assets/audio/sfx_click.wav',
  water: 'assets/audio/sfx_water.wav',
  rain: 'assets/audio/sfx_rain.wav',
  trade: 'assets/audio/sfx_trade.wav',
  success: 'assets/audio/sfx_success.wav',
  alert: 'assets/audio/sfx_alert.wav',
  season: 'assets/audio/sfx_season.wav',
};

export class ValleyAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.65,
      muteStorageKey: 'valley_water_commons_muted',
      defaultSfxMinGapMs: 60,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    try {
      await this.manager.load(SFX_TRACKS);
      this.loaded = true;
    } catch {
      // Non-fatal in headless/restricted environments
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.30, fadeMs: 600 });
    } else if (!this.bgmStarted) {
      this.init().then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm('bgm', { loop: true, volume: 0.30, fadeMs: 600 });
        }
      });
    }
  }

  play(key: 'click' | 'water' | 'rain' | 'trade' | 'success' | 'alert' | 'season', volume = 0.7): void {
    if (!this.loaded) return;
    this.manager.playSfx(key, { volume, jitter: 0.04 });
  }

  toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
