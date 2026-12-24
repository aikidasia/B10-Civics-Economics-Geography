import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class SoundManager {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'twin-loop-economy-muted',
      defaultSfxMinGapMs: 70,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_town.mp3',
      wireStart: 'assets/audio/sfx_wire_start.wav',
      wireConnect: 'assets/audio/sfx_wire_connect.wav',
      wireDisconnect: 'assets/audio/sfx_wire_disconnect.wav',
      coin: 'assets/audio/sfx_coin.wav',
      van: 'assets/audio/sfx_van.wav',
      shockBoost: 'assets/audio/sfx_shock_boost.wav',
      shockLeak: 'assets/audio/sfx_shock_leak.wav',
      reset: 'assets/audio/sfx_reset.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, fadeMs: 600 });
    }
  }

  public playSfx(
    key:
      | 'wireStart'
      | 'wireConnect'
      | 'wireDisconnect'
      | 'coin'
      | 'van'
      | 'shockBoost'
      | 'shockLeak'
      | 'reset',
    opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }
  ): void {
    this.audio.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
