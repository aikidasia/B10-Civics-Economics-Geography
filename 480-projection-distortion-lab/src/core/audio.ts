import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName = 'whoosh' | 'pickup' | 'drop' | 'tick' | 'success' | 'error' | 'click';

export class LabAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'projection_lab_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async initAndUnlock(): Promise<void> {
    this.audio.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.audio.load({
        bgm: 'assets/audio/museum_ambient.mp3',
        whoosh: 'assets/audio/unwrap_whoosh.wav',
        pickup: 'assets/audio/pickup.wav',
        drop: 'assets/audio/drop.wav',
        tick: 'assets/audio/tick.wav',
        success: 'assets/audio/success.wav',
        error: 'assets/audio/error.wav',
        click: 'assets/audio/click.wav',
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 700 });
    }
  }

  play(sfx: SfxName, rate = 1.0): void {
    if (!this.loaded) return;
    const minGapMs = sfx === 'tick' ? 55 : 25;
    this.audio.playSfx(sfx, { rate, jitter: sfx === 'tick' ? 0.04 : 0.02, minGapMs });
  }

  toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (!muted && !this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 400 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    this.audio.dispose();
  }
}
