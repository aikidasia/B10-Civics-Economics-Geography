import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'lever'
  | 'tick'
  | 'bond'
  | 'quarter'
  | 'shock'
  | 'gavel'
  | 'voteTick'
  | 'victory'
  | 'gameover';

const AUDIO_MANIFEST: Record<string, string> = {
  bgm: 'assets/audio/bgm_chamber.mp3',
  lever: 'assets/audio/sfx_lever_click.wav',
  tick: 'assets/audio/sfx_gauge_tick.wav',
  bond: 'assets/audio/sfx_bond_shift.wav',
  quarter: 'assets/audio/sfx_quarter.wav',
  shock: 'assets/audio/sfx_shock.wav',
  gavel: 'assets/audio/sfx_gavel.wav',
  voteTick: 'assets/audio/sfx_vote_tick.wav',
  victory: 'assets/audio/sfx_victory.wav',
  gameover: 'assets/audio/sfx_gameover.wav',
};

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'dual_mandate_helm_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load(AUDIO_MANIFEST);
    } catch {
      // Non-fatal in headless or restricted contexts
    }
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      void this.preload().then(() => {
        if (!this.audio.isMuted()) {
          this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
        }
      });
    }
  }

  public play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.audio.unlock();
    this.audio.playSfx(key, {
      volume: opts?.volume ?? 0.72,
      rate: opts?.rate ?? 1,
      jitter: opts?.jitter ?? 0.03,
    });
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (!muted && this.bgmStarted) {
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 300 });
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
