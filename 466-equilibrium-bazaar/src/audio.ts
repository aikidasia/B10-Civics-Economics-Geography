import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'bell'
  | 'crate'
  | 'queue'
  | 'click'
  | 'shock'
  | 'correct'
  | 'wrong'
  | 'tool';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/market_bgm.mp3',
  bell: 'assets/audio/sfx_bell.wav',
  crate: 'assets/audio/sfx_crate.wav',
  queue: 'assets/audio/sfx_queue.wav',
  click: 'assets/audio/sfx_click.wav',
  shock: 'assets/audio/sfx_shock.wav',
  correct: 'assets/audio/sfx_correct.wav',
  wrong: 'assets/audio/sfx_wrong.wav',
  tool: 'assets/audio/sfx_tool.wav',
};

export class MarketAudio {
  private mgr: AudioManager;
  private ready = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      defaultSfxMinGapMs: 70,
      muteStorageKey: 'eq_bazaar_muted',
    });
  }

  async initOnGesture(): Promise<void> {
    try {
      await this.mgr.unlock();
      if (!this.ready) {
        await this.mgr.load(TRACKS);
        this.ready = true;
      }
      if (!this.bgmStarted && !this.mgr.isMuted()) {
        this.mgr.playBgm('bgm', { loop: true, fadeMs: 450 });
        this.bgmStarted = true;
      }
    } catch {
      // Audio failure should never block gameplay
    }
  }

  play(key: SfxKey, opts?: { volume?: number; jitter?: number; minGapMs?: number }): void {
    if (!this.ready || this.mgr.isMuted()) return;
    this.mgr.playSfx(key, {
      volume: opts?.volume ?? 0.85,
      jitter: opts?.jitter ?? 0.04,
      minGapMs: opts?.minGapMs ?? 70,
    });
  }

  toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    if (!muted && this.ready && !this.bgmStarted) {
      this.mgr.playBgm('bgm', { loop: true, fadeMs: 300 });
      this.bgmStarted = true;
    }
    return muted;
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
