import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName =
  | 'click'
  | 'lock'
  | 'error'
  | 'alarm'
  | 'gavel'
  | 'truck'
  | 'retrofit';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_inquiry.mp3',
  click: 'assets/audio/sfx_click.wav',
  lock: 'assets/audio/sfx_lock.wav',
  error: 'assets/audio/sfx_error.wav',
  alarm: 'assets/audio/sfx_alarm.wav',
  gavel: 'assets/audio/sfx_gavel.wav',
  truck: 'assets/audio/sfx_truck.wav',
  retrofit: 'assets/audio/sfx_retrofit.wav',
};

class GameAudio {
  private manager: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'truss_testimony_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async unlockAndStartBgm(): Promise<void> {
    try {
      await this.manager.unlock();
      if (!this.loaded) {
        if (!this.loadingPromise) {
          this.loadingPromise = this.manager
            .load(TRACKS)
            .then(() => {
              this.loaded = true;
            })
            .catch(() => {
              this.loaded = true;
            });
        }
        await this.loadingPromise;
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
      }
    } catch {
      // Ignore audio errors in restricted environments
    }
  }

  playSfx(name: SfxName, volume = 0.75): void {
    if (!this.loaded) return;
    try {
      this.manager.playSfx(name, { volume, jitter: 0.04 });
    } catch {
      // Non-fatal
    }
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const gameAudio = new GameAudio();
