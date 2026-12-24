import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'tot_fleet_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_maritime.mp3',
      click: 'assets/audio/sfx_click.wav',
      lock: 'assets/audio/sfx_lock.wav',
      horn: 'assets/audio/sfx_horn.wav',
      accept: 'assets/audio/sfx_accept.wav',
      reject: 'assets/audio/sfx_reject.wav',
      coins: 'assets/audio/sfx_coins.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    }
  }

  public play(key: 'click' | 'lock' | 'horn' | 'accept' | 'reject' | 'coins'): void {
    this.audio.unlock();
    this.audio.playSfx(key, { jitter: key === 'click' ? 0.05 : 0.02 });
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
