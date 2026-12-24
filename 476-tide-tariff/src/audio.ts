import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.38,
      sfxVolume: 0.62,
      muteStorageKey: 'tide_and_tariff_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/coastal_theme.mp3',
      click: 'assets/audio/click.wav',
      policy: 'assets/audio/policy_stamp.wav',
      trade: 'assets/audio/permit_trade.wav',
      upgrade: 'assets/audio/upgrade_chime.wav',
      turn: 'assets/audio/turn_bell.wav',
      heatwave: 'assets/audio/heatwave_alarm.wav',
      banquet: 'assets/audio/banquet_fanfare.wav',
      collapse: 'assets/audio/collapse_horn.wav',
      victory: 'assets/audio/victory_chime.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    }
  }

  play(key: string, rate = 1.0): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, { rate, jitter: 0.04 });
  }

  toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
