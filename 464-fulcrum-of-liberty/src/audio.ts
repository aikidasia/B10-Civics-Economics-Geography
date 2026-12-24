import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'stamp'
  | 'sunset'
  | 'veto'
  | 'wire'
  | 'gavel'
  | 'warning'
  | 'click'
  | 'victory'
  | 'collapse';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_civic_tension.mp3',
  stamp: 'assets/audio/sfx_stamp.wav',
  sunset: 'assets/audio/sfx_sunset.wav',
  veto: 'assets/audio/sfx_veto.wav',
  wire: 'assets/audio/sfx_wire.wav',
  gavel: 'assets/audio/sfx_gavel.wav',
  warning: 'assets/audio/sfx_warning.wav',
  click: 'assets/audio/sfx_click.wav',
  victory: 'assets/audio/sfx_victory.wav',
  collapse: 'assets/audio/sfx_collapse.wav',
};

export class FulcrumAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private loadingPromise: Promise<void> | null = null;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'fulcrum_liberty_mute',
      defaultSfxMinGapMs: 50,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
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
    return this.loadingPromise;
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.loaded) {
      void this.preload().then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
        }
      });
      return;
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public playSfx(key: SfxKey, volume = 0.72): void {
    this.manager.unlock();
    if (!this.loaded) return;
    this.manager.playSfx(key, { volume, jitter: 0.04 });
  }

  public toggleMute(): boolean {
    const next = !this.manager.isMuted();
    this.manager.setMuted(next);
    return next;
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
