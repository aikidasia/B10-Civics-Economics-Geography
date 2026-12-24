import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'tick'
  | 'select'
  | 'dispatch'
  | 'idl'
  | 'error'
  | 'rebook'
  | 'vip'
  | 'shift_clear';

export class SoundManager {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'dateline_dispatch_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/tower_bgm.mp3',
      tick: 'assets/audio/sfx_tick.wav',
      select: 'assets/audio/sfx_select.wav',
      dispatch: 'assets/audio/sfx_dispatch.wav',
      idl: 'assets/audio/sfx_idl_cross.wav',
      error: 'assets/audio/sfx_error.wav',
      rebook: 'assets/audio/sfx_rebook.wav',
      vip: 'assets/audio/sfx_vip.wav',
      shift_clear: 'assets/audio/sfx_shift_clear.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  play(key: SfxKey, volume = 0.7): void {
    this.audio.playSfx(key, { volume, jitter: 0.04 });
  }

  toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    this.audio.dispose();
  }
}
