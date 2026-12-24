import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey = 'ping' | 'lock_in' | 'alert' | 'crisis' | 'arrival' | 'penalty' | 'click';

export class AudioController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'chokepoint_freight_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load({
        bgm_radar: 'assets/audio/bgm_radar.mp3',
        ping: 'assets/audio/ping.wav',
        lock_in: 'assets/audio/lock_in.wav',
        alert: 'assets/audio/alert.wav',
        crisis: 'assets/audio/crisis.wav',
        arrival: 'assets/audio/arrival.wav',
        penalty: 'assets/audio/penalty.wav',
        click: 'assets/audio/click.wav',
      });
    } catch {
      // Non-fatal in headless environments without audio device
    }
  }

  unlockAndStartBgm(): void {
    try {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm('bgm_radar', { loop: true, volume: 0.32, fadeMs: 600 });
      }
    } catch {
      // Ignore audio unlock errors in headless browsers
    }
  }

  playSfx(key: SfxKey, opts?: { volume?: number; rate?: number }): void {
    try {
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.65,
        rate: opts?.rate ?? 1.0,
        jitter: 0.04,
      });
    } catch {
      // Ignore
    }
  }

  toggleMute(): boolean {
    const next = this.audio.toggleMute();
    if (!next && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return next;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
