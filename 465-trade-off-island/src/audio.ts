import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/island_bgm.mp3',
  slider_tick: 'assets/audio/slider_tick.wav',
  efficient_chime: 'assets/audio/efficient_chime.wav',
  inefficient_thud: 'assets/audio/inefficient_thud.wav',
  unattainable_buzz: 'assets/audio/unattainable_buzz.wav',
  tech_fanfare: 'assets/audio/tech_fanfare.wav',
  event_alert: 'assets/audio/event_alert.wav',
  ui_click: 'assets/audio/ui_click.wav',
};

export class GameAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'tradeoff_island_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load(TRACKS);
    } catch {
      // Non-fatal in headless environments without audio device
    }
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    }
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public playTick(pitchRatio = 1.0): void {
    this.manager.playSfx('slider_tick', {
      volume: 0.42,
      rate: Math.max(0.75, Math.min(1.45, pitchRatio)),
      minGapMs: 65,
    });
  }

  public playEfficient(): void {
    this.manager.playSfx('efficient_chime', { volume: 0.65, minGapMs: 250 });
  }

  public playInefficient(): void {
    this.manager.playSfx('inefficient_thud', { volume: 0.6, minGapMs: 220 });
  }

  public playUnattainable(): void {
    this.manager.playSfx('unattainable_buzz', { volume: 0.6, minGapMs: 220 });
  }

  public playTechUpgrade(): void {
    this.manager.playSfx('tech_fanfare', { volume: 0.85, minGapMs: 300 });
  }

  public playEventAlert(): void {
    this.manager.playSfx('event_alert', { volume: 0.72, minGapMs: 300 });
  }

  public playClick(): void {
    this.manager.playSfx('ui_click', { volume: 0.5, minGapMs: 60 });
  }
}
