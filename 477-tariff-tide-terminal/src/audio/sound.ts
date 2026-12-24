import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'ticker'
  | 'crane'
  | 'dispatch'
  | 'tariff'
  | 'concession'
  | 'crash'
  | 'shift_end';

const AUDIO_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_terminal.mp3',
  click: 'assets/audio/sfx_click.wav',
  ticker: 'assets/audio/sfx_ticker.wav',
  crane: 'assets/audio/sfx_crane.wav',
  dispatch: 'assets/audio/sfx_dispatch.wav',
  tariff: 'assets/audio/sfx_tariff.wav',
  concession: 'assets/audio/sfx_concession.wav',
  crash: 'assets/audio/sfx_crash.wav',
  shift_end: 'assets/audio/sfx_shift_end.wav',
};

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'tariff_tide_mute',
      defaultSfxMinGapMs: 45,
    });
  }

  public async unlockAndStartBgm(): Promise<void> {
    this.audio.unlock();
    if (!this.loaded && !this.loadingPromise) {
      this.loadingPromise = this.audio
        .load(AUDIO_TRACKS)
        .then(() => {
          this.loaded = true;
        })
        .catch(() => {
          this.loaded = true;
        });
    }
    if (this.loadingPromise) {
      await this.loadingPromise;
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loaded) return;
    this.audio.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
