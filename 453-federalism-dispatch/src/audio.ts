import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_dispatch.mp3',
  pickup: 'assets/audio/sfx_pickup.wav',
  stamp: 'assets/audio/sfx_stamp.wav',
  supremacy: 'assets/audio/sfx_supremacy.wav',
  injunction: 'assets/audio/sfx_injunction.wav',
  lockout: 'assets/audio/sfx_lockout.wav',
  unlock: 'assets/audio/sfx_unlock.wav',
  shift_complete: 'assets/audio/sfx_shift_complete.wav',
  click: 'assets/audio/sfx_click.wav',
};

export class DispatchAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'federalism_dispatch_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async initAndUnlock(): Promise<void> {
    await this.mgr.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.mgr.load(TRACKS);
    }
    if (!this.bgmStarted && !this.mgr.isMuted()) {
      this.startBgm();
    }
  }

  public startBgm(): void {
    if (!this.loaded) return;
    this.bgmStarted = true;
    this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
  }

  public playSfx(key: keyof typeof TRACKS, rate = 1, jitter = 0.03): void {
    if (!this.loaded) return;
    this.mgr.playSfx(key, { rate, jitter });
  }

  public toggleMute(): boolean {
    const next = this.mgr.toggleMute();
    if (!next && this.loaded && !this.bgmStarted) {
      this.startBgm();
    }
    return next;
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public dispose(): void {
    this.mgr.dispose();
  }
}
