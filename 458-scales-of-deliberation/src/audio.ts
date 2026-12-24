import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_deliberation.mp3',
  paper: 'assets/audio/sfx_paper.wav',
  stamp: 'assets/audio/sfx_stamp.wav',
  gavel: 'assets/audio/sfx_gavel.wav',
  scale_up: 'assets/audio/sfx_scale_up.wav',
  scale_down: 'assets/audio/sfx_scale_down.wav',
  reject: 'assets/audio/sfx_reject.wav',
  warning: 'assets/audio/sfx_warning.wav',
  click: 'assets/audio/sfx_click.wav',
  juror_flip: 'assets/audio/sfx_juror_flip.wav',
};

export class CourtAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'scales_of_deliberation_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    try {
      await this.audio.load(TRACKS);
      this.loaded = true;
    } catch {
      // Audio decode may defer until gesture on some browsers.
    }
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.loaded) {
      this.preload().then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
        }
      });
      return;
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public playSfx(
    key: keyof typeof TRACKS,
    opts?: { volume?: number; rate?: number; jitter?: number }
  ): void {
    this.audio.unlock();
    this.audio.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
