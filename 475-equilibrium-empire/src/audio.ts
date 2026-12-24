import { createAudio } from '@pillowfort/web-kit/audio';

const audio = createAudio({
  bgmVolume: 0.28,
  sfxVolume: 0.6,
  muteStorageKey: 'equilibrium_empire_muted',
  defaultSfxMinGapMs: 45,
});

let loaded = false;
let bgmStarted = false;

export async function initAudioAssets(): Promise<void> {
  if (loaded) return;
  loaded = true;
  await audio.load({
    bgm: 'assets/audio/bgm_empire.mp3',
    tick: 'assets/audio/sfx_tick.wav',
    tab: 'assets/audio/sfx_tab.wav',
    toggle: 'assets/audio/sfx_toggle.wav',
    cash: 'assets/audio/sfx_cash.wav',
    alert: 'assets/audio/sfx_alert.wav',
    mastery: 'assets/audio/sfx_mastery.wav',
  });
}

export function unlockAndStartBgm(): void {
  audio.unlock();
  if (!bgmStarted) {
    bgmStarted = true;
    audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 400 });
  }
}

export function playTick(): void {
  audio.playSfx('tick', { volume: 0.35, jitter: 0.08, minGapMs: 55 });
}

export function playTab(): void {
  audio.playSfx('tab', { volume: 0.5, jitter: 0.04 });
}

export function playToggle(): void {
  audio.playSfx('toggle', { volume: 0.45, jitter: 0.05 });
}

export function playCash(): void {
  audio.playSfx('cash', { volume: 0.65 });
}

export function playAlert(): void {
  audio.playSfx('alert', { volume: 0.65, minGapMs: 260 });
}

export function playMastery(): void {
  audio.playSfx('mastery', { volume: 0.75 });
}

export function toggleAudioMute(): boolean {
  const muted = audio.toggleMute();
  return muted;
}

export function isAudioMuted(): boolean {
  return audio.isMuted();
}
