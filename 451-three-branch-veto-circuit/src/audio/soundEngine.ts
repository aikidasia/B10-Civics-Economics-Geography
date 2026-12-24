import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'chime_gold'
  | 'alert_buzz'
  | 'upgrade_click'
  | 'wave_fanfare'
  | 'packet_spawn'
  | 'hazard_surge'
  | 'select_ping';

class SoundEngine {
  private audio: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'veto_circuit_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public preload(): Promise<void> {
    if (this.loaded) return Promise.resolve();
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = this.audio
      .load({
        bgm: 'assets/audio/bgm_circuit.mp3',
        chime_gold: 'assets/audio/chime_gold.wav',
        alert_buzz: 'assets/audio/alert_buzz.wav',
        upgrade_click: 'assets/audio/upgrade_click.wav',
        wave_fanfare: 'assets/audio/wave_fanfare.wav',
        packet_spawn: 'assets/audio/packet_spawn.wav',
        hazard_surge: 'assets/audio/hazard_surge.wav',
        select_ping: 'assets/audio/select_ping.wav',
      })
      .then(() => {
        this.loaded = true;
      })
      .catch(() => {
        // Audio is non-fatal in headless environments
      });

    return this.loadingPromise;
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    void this.preload().then(() => {
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      }
    });
  }

  public playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loaded) return;
    this.audio.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}

export const soundEngine = new SoundEngine();
