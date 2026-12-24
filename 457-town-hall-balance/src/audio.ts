import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'dial'
  | 'lock_budget'
  | 'bubble'
  | 'warning'
  | 'winter'
  | 'crisis'
  | 'unlock';

class CivicAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'town_hall_balance_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  async initAndUnlock(): Promise<void> {
    this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load({
        bgm: 'assets/audio/bgm_town_hall.mp3',
        dial: 'assets/audio/sfx_dial.wav',
        lock_budget: 'assets/audio/sfx_lock_budget.wav',
        bubble: 'assets/audio/sfx_bubble.wav',
        warning: 'assets/audio/sfx_warning.wav',
        winter: 'assets/audio/sfx_winter.wav',
        crisis: 'assets/audio/sfx_crisis.wav',
        unlock: 'assets/audio/sfx_unlock.wav',
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  play(key: SfxKey, rate = 1.0): void {
    this.manager.playSfx(key, {
      rate,
      jitter: key === 'dial' || key === 'bubble' ? 0.06 : 0,
      minGapMs: key === 'dial' ? 65 : 120,
    });
  }

  toggleMute(): boolean {
    const next = !this.manager.isMuted();
    this.manager.setMuted(next);
    return next;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const civicAudio = new CivicAudio();
