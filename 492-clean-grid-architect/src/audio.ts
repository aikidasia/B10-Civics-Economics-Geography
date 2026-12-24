import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName =
  | 'tick'
  | 'toggle'
  | 'hydro'
  | 'battery'
  | 'alert'
  | 'warn'
  | 'win'
  | 'fail';

export class GridAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.55,
      muteStorageKey: 'clean_grid_architect_mute',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/control_room_bgm.mp3',
      tick: 'assets/audio/sfx_tick.wav',
      toggle: 'assets/audio/sfx_toggle.wav',
      hydro: 'assets/audio/sfx_hydro.wav',
      battery: 'assets/audio/sfx_battery.wav',
      alert: 'assets/audio/sfx_alert.wav',
      warn: 'assets/audio/sfx_warn.wav',
      win: 'assets/audio/sfx_win.wav',
      fail: 'assets/audio/sfx_fail.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 700 });
    }
  }

  play(sfx: SfxName, volume = 0.6): void {
    this.manager.unlock();
    this.manager.playSfx(sfx, {
      volume,
      jitter: sfx === 'tick' ? 0.05 : 0.02,
      minGapMs: sfx === 'tick' ? 40 : 120,
    });
  }

  toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}
