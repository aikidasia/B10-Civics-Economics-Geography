import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey = 'register' | 'click' | 'error' | 'anomaly' | 'lock' | 'certify' | 'tick';

const AUDIO_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_telemetry.mp3',
  register: 'assets/audio/sfx_register.wav',
  click: 'assets/audio/sfx_click.wav',
  error: 'assets/audio/sfx_error.wav',
  anomaly: 'assets/audio/sfx_anomaly.wav',
  lock: 'assets/audio/sfx_lock.wav',
  certify: 'assets/audio/sfx_certify.wav',
  tick: 'assets/audio/sfx_tick.wav',
};

export class ObservatoryAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private loadPromise: Promise<void> | null = null;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.68,
      muteStorageKey: 'macro_pulse_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.loadPromise) {
      this.loadPromise = this.manager
        .load(AUDIO_TRACKS)
        .then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.manager.playBgm('bgm', { loop: true, volume: 0.9, fadeMs: 700 });
          }
        })
        .catch(() => {
          // Audio load failure should never block gameplay
        });
    } else if (this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.9, fadeMs: 700 });
    }
  }

  public play(key: SfxKey, rate = 1): void {
    if (!this.loaded) return;
    this.manager.playSfx(key, {
      rate,
      jitter: key === 'tick' ? 0.04 : 0.02,
      minGapMs: key === 'tick' ? 35 : 55,
    });
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    return this.manager.toggleMute();
  }

  public dispose(): void {
    this.manager.dispose();
  }
}
