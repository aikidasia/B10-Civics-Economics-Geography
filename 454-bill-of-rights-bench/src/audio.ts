import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'gavel'
  | 'parchment'
  | 'stamp'
  | 'scale_chime'
  | 'affirm'
  | 'overturn'
  | 'murmur'
  | 'click';

const AUDIO_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/courtroom_bgm.mp3',
  gavel: 'assets/audio/sfx_gavel.wav',
  parchment: 'assets/audio/sfx_parchment.wav',
  stamp: 'assets/audio/sfx_stamp.wav',
  scale_chime: 'assets/audio/sfx_scale_chime.wav',
  affirm: 'assets/audio/sfx_affirm.wav',
  overturn: 'assets/audio/sfx_overturn.wav',
  murmur: 'assets/audio/sfx_murmur.wav',
  click: 'assets/audio/sfx_click.wav',
};

export class CourtroomAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'bor_bench_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load(AUDIO_TRACKS);
    } catch {
      // Non-fatal if audio files fail in headless environments
    }
  }

  public unlockAndStartBgm(): void {
    void this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 900 });
    }
  }

  public play(key: SfxKey, volume = 0.8): void {
    if (this.manager.isMuted()) return;
    this.manager.playSfx(key, { volume, jitter: 0.04 });
  }

  public toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
