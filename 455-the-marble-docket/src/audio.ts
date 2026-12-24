import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/chambers_bgm.mp3',
  paper: 'assets/audio/sfx_paper.wav',
  link: 'assets/audio/sfx_link.wav',
  unlink: 'assets/audio/sfx_unlink.wav',
  stamp: 'assets/audio/sfx_stamp.wav',
  verified: 'assets/audio/sfx_verified.wav',
  remanded: 'assets/audio/sfx_remanded.wav',
  tick: 'assets/audio/sfx_tick.wav',
};

export class DeskAudio {
  private mgr: AudioManager;
  private loaded = false;
  private unlocked = false;
  private bgmStarted = false;

  constructor(initialMuted = false) {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muted: initialMuted,
      muteStorageKey: 'marble_docket_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load(TRACKS);
    } catch {
      // Non-fatal if audio files fail to decode in headless environments
    }
  }

  public unlockAndStartBgm(): void {
    if (!this.unlocked) {
      this.unlocked = true;
      void this.mgr.unlock();
    }
    if (!this.loaded) {
      void this.preload().then(() => {
        if (!this.bgmStarted && !this.mgr.isMuted()) {
          this.bgmStarted = true;
          this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
        }
      });
      return;
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
    }
  }

  public toggleMute(): boolean {
    this.unlockAndStartBgm();
    const muted = this.mgr.toggleMute();
    if (!muted && !this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 500 });
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public playPaper(): void {
    this.mgr.playSfx('paper', { volume: 0.6, jitter: 0.06 });
  }

  public playLink(): void {
    this.mgr.playSfx('link', { volume: 0.65, jitter: 0.04 });
  }

  public playUnlink(): void {
    this.mgr.playSfx('unlink', { volume: 0.55, jitter: 0.05 });
  }

  public playStamp(): void {
    this.mgr.playSfx('stamp', { volume: 0.92, jitter: 0.02, minGapMs: 120 });
  }

  public playVerified(): void {
    this.mgr.playSfx('verified', { volume: 0.72, minGapMs: 150 });
  }

  public playRemanded(): void {
    this.mgr.playSfx('remanded', { volume: 0.7, minGapMs: 150 });
  }

  public playTick(): void {
    this.mgr.playSfx('tick', { volume: 0.45, minGapMs: 250 });
  }
}
