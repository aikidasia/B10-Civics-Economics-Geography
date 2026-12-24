import { createAudio } from '@pillowfort/web-kit/audio';

export type SfxName =
  | 'click'
  | 'parchment'
  | 'flip'
  | 'chime'
  | 'stamp'
  | 'alert'
  | 'victory'
  | 'archive';

export class CivicAudio {
  private audio = createAudio({
    bgmVolume: 0.28,
    sfxVolume: 0.72,
    muteStorageKey: 'article_v_marathon_muted',
    defaultSfxMinGapMs: 55,
  });
  private loaded = false;
  private startedBgm = false;

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/civic_bgm.mp3',
      click: 'assets/audio/sfx_click.wav',
      parchment: 'assets/audio/sfx_parchment.wav',
      flip: 'assets/audio/sfx_flip.wav',
      chime: 'assets/audio/sfx_chime.wav',
      stamp: 'assets/audio/sfx_stamp.wav',
      alert: 'assets/audio/sfx_alert.wav',
      victory: 'assets/audio/sfx_victory.wav',
      archive: 'assets/audio/sfx_archive.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.startedBgm) {
      this.startedBgm = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 700 });
    }
  }

  play(name: SfxName, rate = 1): void {
    this.audio.playSfx(name, { rate, jitter: 0.03 });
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
