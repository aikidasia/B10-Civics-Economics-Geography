import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'policy_up'
  | 'policy_down'
  | 'alert'
  | 'variant'
  | 'icu_warn'
  | 'win'
  | 'lose';

export class CommandAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.55,
      muteStorageKey: 'pathogen_policy_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async unlockAndStart(): Promise<void> {
    await this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load({
        bgm: 'assets/audio/bgm_command.mp3',
        click: 'assets/audio/sfx_click.wav',
        policy_up: 'assets/audio/sfx_policy_up.wav',
        policy_down: 'assets/audio/sfx_policy_down.wav',
        alert: 'assets/audio/sfx_alert.wav',
        variant: 'assets/audio/sfx_variant.wav',
        icu_warn: 'assets/audio/sfx_icu_warn.wav',
        win: 'assets/audio/sfx_win.wav',
        lose: 'assets/audio/sfx_lose.wav',
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  play(key: SfxKey): void {
    if (!this.loaded) return;
    this.manager.playSfx(key);
  }

  toggleMute(): boolean {
    this.manager.toggleMute();
    return this.manager.isMuted();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
