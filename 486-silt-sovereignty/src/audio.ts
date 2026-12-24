import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_watershed.mp3',
  click: 'assets/audio/sfx_click.wav',
  gate: 'assets/audio/sfx_gate.wav',
  flush: 'assets/audio/sfx_flush.wav',
  diplomacy: 'assets/audio/sfx_diplomacy.wav',
  crisis: 'assets/audio/sfx_crisis.wav',
  season: 'assets/audio/sfx_season.wav',
  victory: 'assets/audio/sfx_victory.wav',
  defeat: 'assets/audio/sfx_defeat.wav',
};

export class BasinAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.62,
      muteStorageKey: 'silt_sovereignty_muted',
      defaultSfxMinGapMs: 65,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load(TRACKS);
    } catch {
      // Audio decode failures should never block gameplay.
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
    }
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  playClick(): void {
    this.manager.playSfx('click', { volume: 0.45, jitter: 0.05 });
  }

  playGate(): void {
    this.manager.playSfx('gate', { volume: 0.55, jitter: 0.06, minGapMs: 140 });
  }

  playFlush(): void {
    this.manager.playSfx('flush', { volume: 0.62, jitter: 0.04, minGapMs: 180 });
  }

  playDiplomacy(): void {
    this.manager.playSfx('diplomacy', { volume: 0.65 });
  }

  playCrisis(): void {
    this.manager.playSfx('crisis', { volume: 0.72 });
  }

  playSeason(): void {
    this.manager.playSfx('season', { volume: 0.55 });
  }

  playVictory(): void {
    this.manager.playSfx('victory', { volume: 0.75 });
  }

  playDefeat(): void {
    this.manager.playSfx('defeat', { volume: 0.7 });
  }
}
