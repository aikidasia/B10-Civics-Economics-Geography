import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_horizon.mp3',
  click: 'assets/audio/sfx_click.wav',
  allocate: 'assets/audio/sfx_allocate.wav',
  advance: 'assets/audio/sfx_advance.wav',
  policy: 'assets/audio/sfx_policy.wav',
  alert: 'assets/audio/sfx_alert.wav',
  complete: 'assets/audio/sfx_complete.wav',
};

export class GameAudio {
  private manager: AudioManager;
  private unlocked = false;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.55,
      muteStorageKey: 'demographic_horizon_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load(SFX_TRACKS);
  }

  unlockAndStartBgm(): void {
    if (!this.unlocked) {
      this.unlocked = true;
      this.manager.unlock();
    }
    if (!this.bgmStarted && !this.manager.isMuted()) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 900 });
    }
  }

  playClick(): void {
    if (!this.unlocked) return;
    this.manager.playSfx('click', { volume: 0.45, jitter: 0.05 });
  }

  playAllocate(up: boolean): void {
    if (!this.unlocked) return;
    this.manager.playSfx('allocate', { volume: 0.5, rate: up ? 1.06 : 0.86, jitter: 0.03 });
  }

  playAdvance(): void {
    if (!this.unlocked) return;
    this.manager.playSfx('advance', { volume: 0.6 });
  }

  playPolicy(): void {
    if (!this.unlocked) return;
    this.manager.playSfx('policy', { volume: 0.58 });
  }

  playAlert(): void {
    if (!this.unlocked) return;
    this.manager.playSfx('alert', { volume: 0.62 });
  }

  playComplete(): void {
    if (!this.unlocked) return;
    this.manager.playSfx('complete', { volume: 0.65 });
  }

  toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    if (!muted && this.unlocked && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
