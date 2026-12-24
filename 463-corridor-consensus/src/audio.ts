import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'pin_click'
  | 'petition_chime'
  | 'approval_up'
  | 'warning_cue'
  | 'gavel_strike'
  | 'hearing_bell'
  | 'victory_fanfare';

class GameAudioController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'corridor_consensus_mute',
      defaultSfxMinGapMs: 45,
    });
  }

  async initAndUnlock(): Promise<void> {
    this.audio.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.audio.load({
        bgm: 'assets/audio/bgm_corridor.mp3',
        pin_click: 'assets/audio/pin_click.wav',
        petition_chime: 'assets/audio/petition_chime.wav',
        approval_up: 'assets/audio/approval_up.wav',
        warning_cue: 'assets/audio/warning_cue.wav',
        gavel_strike: 'assets/audio/gavel_strike.wav',
        hearing_bell: 'assets/audio/hearing_bell.wav',
        victory_fanfare: 'assets/audio/victory_fanfare.wav',
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 700 });
    }
  }

  playSfx(key: SfxKey, volume = 0.72): void {
    if (!this.loaded) return;
    this.audio.playSfx(key, { volume, jitter: 0.04 });
  }

  toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    this.audio.dispose();
  }
}

export const gameAudio = new GameAudioController();
