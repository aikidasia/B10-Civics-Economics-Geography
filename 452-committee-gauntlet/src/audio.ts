import { createAudio } from '@pillowfort/web-kit/audio';

const audio = createAudio({
  bgmVolume: 0.28,
  sfxVolume: 0.72,
  muteStorageKey: 'committee-gauntlet-muted',
  defaultSfxMinGapMs: 40,
});

let loaded = false;
let bgmStarted = false;

export async function initAudioAssets(): Promise<void> {
  if (loaded) return;
  loaded = true;
  await audio.load({
    bgm: 'assets/audio/capitol_bgm.mp3',
    gavel: 'assets/audio/gavel.wav',
    parchment: 'assets/audio/parchment.wav',
    vote_chime: 'assets/audio/vote_chime.wav',
    red_tape: 'assets/audio/red_tape.wav',
    compromise: 'assets/audio/compromise.wav',
    tactic: 'assets/audio/tactic.wav',
    victory: 'assets/audio/victory.wav',
    stall: 'assets/audio/stall.wav',
    click: 'assets/audio/click.wav',
  });
}

export function unlockAndStartBgm(): void {
  void audio.unlock().then(() => {
    if (!bgmStarted) {
      bgmStarted = true;
      audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  });
}

export function playSfx(
  key: 'gavel' | 'parchment' | 'vote_chime' | 'red_tape' | 'compromise' | 'tactic' | 'victory' | 'stall' | 'click',
  opts?: { volume?: number; rate?: number; jitter?: number }
): void {
  audio.playSfx(key, opts);
}

export function toggleMute(): boolean {
  return audio.toggleMute();
}

export function isMuted(): boolean {
  return audio.isMuted();
}
