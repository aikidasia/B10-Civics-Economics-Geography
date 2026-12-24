import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'gavel_veto'
  | 'gavel_ratify'
  | 'paper_click'
  | 'airlift_chime'
  | 'crisis_alert'
  | 'lobby_pulse'
  | 'opt_out';

class CouncilAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.78,
      muteStorageKey: 'chamber_of_accords_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/chamber_bgm.mp3',
      gavel_veto: 'assets/audio/gavel_veto.wav',
      gavel_ratify: 'assets/audio/gavel_ratify.wav',
      paper_click: 'assets/audio/paper_click.wav',
      airlift_chime: 'assets/audio/airlift_chime.wav',
      crisis_alert: 'assets/audio/crisis_alert.wav',
      lobby_pulse: 'assets/audio/lobby_pulse.wav',
      opt_out: 'assets/audio/opt_out.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
    }
  }

  playSfx(key: SfxKey, rate = 1.0): void {
    this.manager.unlock();
    this.manager.playSfx(key, { rate, jitter: 0.03 });
  }

  toggleMute(): boolean {
    const next = this.manager.toggleMute();
    return next;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const councilAudio = new CouncilAudio();
