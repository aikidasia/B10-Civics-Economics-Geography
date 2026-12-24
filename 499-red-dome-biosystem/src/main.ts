import Phaser from 'phaser';
import { createAudio } from '@pillowfort/web-kit/audio';
import { HabitatSim } from './sim/HabitatSim';
import { HabitatScene } from './scenes/HabitatScene';
import { HudController } from './ui/HudController';

async function boot(): Promise<void> {
  // Wait for bundled OFL fonts before rendering canvas labels
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font load errors in headless environments
    }
  }

  // Initialize audio manager (pre-installed @pillowfort/web-kit/audio)
  const audio = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.55,
    muteStorageKey: 'red_dome_biosystem_muted',
  });

  // Load ambient BGM and crisp synthesized SFX
  audio.load({
    bgm: 'assets/audio/mars_ambient.mp3',
    click: 'assets/audio/sfx_click.wav',
    tick: 'assets/audio/sfx_tick.wav',
    alert: 'assets/audio/sfx_alert.wav',
    charter: 'assets/audio/sfx_charter.wav',
    power: 'assets/audio/sfx_power.wav',
    upgrade: 'assets/audio/sfx_upgrade.wav',
    victory: 'assets/audio/sfx_victory.wav',
    fail: 'assets/audio/sfx_fail.wav',
  });

  let bgmStarted = false;
  const ensureAudioStarted = (): void => {
    audio.unlock();
    if (!bgmStarted) {
      bgmStarted = true;
      audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  };
  window.addEventListener('pointerdown', ensureAudioStarted, { once: true });

  let hud: HudController | null = null;

  const sim = new HabitatSim({
    onAlert: () => {
      audio.playSfx('alert', { minGapMs: 1200 });
    },
    onEvent: (ev) => {
      audio.playSfx('charter');
      hud?.showEventModal(ev);
    },
    onEnd: (victory, reason) => {
      audio.playSfx(victory ? 'victory' : 'fail');
      hud?.showEndModal(victory, reason);
    },
  });

  const scene = new HabitatScene();
  scene.attachSim(sim);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#140d12',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      antialias: true,
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  const startMission = (): void => {
    ensureAudioStarted();
    sim.reset(true);
    hud?.syncControlsFromSim();
    hud?.render();
  };

  const restartMission = (): void => {
    ensureAudioStarted();
    sim.reset(true);
    hud?.syncControlsFromSim();
    hud?.render();
  };

  hud = new HudController(sim, audio, startMission, restartMission);

  // Sync HUD smoothly on animation frame
  const hudLoop = (): void => {
    hud?.render();
    requestAnimationFrame(hudLoop);
  };
  requestAnimationFrame(hudLoop);

  // Register deterministic window.game handle for playtesting & telemetry
  const syncPublicState = () => ({
    screen: sim.state.screen,
    score: sim.state.score,
    lives: sim.state.crewAlive,
    sol: Number(sim.state.sol.toFixed(2)),
    o2Pct: Number(sim.state.o2Pct.toFixed(2)),
    co2Ppm: Math.round(sim.state.co2Ppm),
    waterL: Math.round(sim.state.waterL),
    batteryKwh: Math.round(sim.state.batteryKwh),
    morale: Math.round(sim.state.morale),
    weather: sim.state.weather,
    player: { x: 640, y: 360 },
  });

  window.game = {
    get state() {
      return syncPublicState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      hud?.render();
    },
    pause() {
      sim.setControl('speed', 0);
      hud?.syncControlsFromSim();
    },
    resume() {
      sim.setControl('speed', 1);
      hud?.syncControlsFromSim();
    },
    startMission,
    restart: restartMission,
  };
}

boot();
