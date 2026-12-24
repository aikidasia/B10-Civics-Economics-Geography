import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_cartography.mp3',
  ripple: 'assets/audio/sfx_ripple.wav',
  ink: 'assets/audio/sfx_ink_bleed.wav',
  jump: 'assets/audio/sfx_jump.wav',
  twist: 'assets/audio/sfx_barrier_twist.wav',
  correct: 'assets/audio/sfx_correct.wav',
  wrong: 'assets/audio/sfx_wrong.wav',
  unlock: 'assets/audio/sfx_unlock.wav',
  click: 'assets/audio/sfx_click.wav',
};

export class GameAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'hearth_ripple_muted_v1',
      defaultSfxMinGapMs: 55,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    try {
      await this.manager.load(SFX_TRACKS);
      this.loaded = true;
    } catch {
      // Non-fatal in headless environments without audio codecs
    }
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      if (this.loaded) {
        this.manager.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 700 });
      } else {
        void this.preload().then(() => {
          this.manager.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 700 });
        });
      }
    }
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  public playRipple(): void {
    this.manager.playSfx('ripple', { volume: 0.55, jitter: 0.08, minGapMs: 90 });
  }

  public playInkBleed(): void {
    this.manager.playSfx('ink', { volume: 0.6, jitter: 0.07, minGapMs: 140 });
  }

  public playJump(): void {
    this.manager.playSfx('jump', { volume: 0.52, jitter: 0.06, minGapMs: 90 });
  }

  public playBarrierTwist(): void {
    this.manager.playSfx('twist', { volume: 0.8, minGapMs: 250 });
  }

  public playCorrect(): void {
    this.manager.playSfx('correct', { volume: 0.8, minGapMs: 120 });
  }

  public playWrong(): void {
    this.manager.playSfx('wrong', { volume: 0.65, minGapMs: 120 });
  }

  public playUnlock(): void {
    this.manager.playSfx('unlock', { volume: 0.8, minGapMs: 150 });
  }

  public playClick(): void {
    this.manager.playSfx('click', { volume: 0.45, minGapMs: 45 });
  }
}
