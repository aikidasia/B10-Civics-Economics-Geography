import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/newsroom_bgm.mp3',
  click: 'assets/audio/click_tab.wav',
  redline: 'assets/audio/redline_scan.wav',
  verified: 'assets/audio/stamp_verified.wav',
  wrong: 'assets/audio/stamp_wrong.wav',
  lockdown: 'assets/audio/lockdown_alarm.wav',
  incoming: 'assets/audio/case_incoming.wav',
  complete: 'assets/audio/shift_complete.wav',
};

export class NewsroomAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'vbp_audio_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load(SFX_TRACKS);
    } catch {
      // Non-fatal if an audio file fails to decode in headless environments
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 400 });
    }
    return muted;
  }

  playClick(): void {
    this.manager.playSfx('click', { volume: 0.65, jitter: 0.04 });
  }

  playRedline(): void {
    this.manager.playSfx('redline', { volume: 0.7 });
  }

  playStampVerified(): void {
    this.manager.playSfx('verified', { volume: 0.85 });
  }

  playStampWrong(): void {
    this.manager.playSfx('wrong', { volume: 0.85 });
  }

  playLockdown(): void {
    this.manager.playSfx('lockdown', { volume: 0.75 });
  }

  playCaseIncoming(): void {
    this.manager.playSfx('incoming', { volume: 0.65 });
  }

  playShiftComplete(): void {
    this.manager.playSfx('complete', { volume: 0.8 });
  }

  dispose(): void {
    this.manager.dispose();
  }
}
