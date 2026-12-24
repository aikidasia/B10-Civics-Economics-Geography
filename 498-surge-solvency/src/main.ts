import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { ActuarialSimulation } from './simulation';
import { AudioController } from './sfx';
import { CoastalScene } from './scenes/CoastalScene';
import { GameUI } from './ui';
import { PremiumPolicy, StormOutcome, SurgeTier, YearReport, ZoneId } from './types';

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const sim = new ActuarialSimulation();
  const bus = new EventEmitter();
  const audio = new AudioController();
  const coastalScene = new CoastalScene();
  coastalScene.bindContext(sim, bus);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#163b4b',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [coastalScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
  });

  const ui = new GameUI(sim, bus, audio);

  const syncAll = () => {
    coastalScene.layoutMap();
    coastalScene.syncFromState();
    ui.render();
    syncWindowHandle();
  };

  const runSimulateYear = (forcedOutcome?: StormOutcome): YearReport | null => {
    const snap = sim.getSnapshot();
    if (snap.screen !== 'playing' || snap.isSimulatingStorm || snap.pendingEvent) return null;

    const report = sim.simulateYear(forcedOutcome);
    if (!report) return null;

    sim.setSimulatingStorm(true);
    ui.render();

    if (report.outcome === '100yr') audio.playSurgeWave(3);
    else if (report.outcome === '50yr') audio.playSurgeWave(2);
    else if (report.outcome === '10yr') audio.playSurgeWave(1);
    else audio.playLedgerChime(true);

    coastalScene.playStormAnimation(report, () => {
      sim.setSimulatingStorm(false);
      ui.showYearBanner(report);
      if (report.outcome !== 'calm') {
        audio.playLedgerChime(report.netChangeM >= 0);
      }
      if (sim.getSnapshot().screen === 'gameover') {
        audio.playEndFanfare(sim.getSnapshot().victory === true);
      }
      syncAll();
    });

    syncWindowHandle();
    return report;
  };

  // Wire event bus
  bus.on('scene:ready', () => {
    syncAll();
  });

  bus.on('game:start', () => {
    sim.setScreen('playing');
    syncAll();
  });

  bus.on('game:restart', () => {
    sim.reset('playing');
    document.getElementById('storm-banner')?.classList.add('hidden');
    syncAll();
  });

  bus.on('zone:select', (zone: ZoneId) => {
    const cur = sim.getSnapshot().selectedZone;
    sim.setSelectedZone(cur === zone ? null : zone);
    syncAll();
  });

  bus.on('surge:preview', (tier: SurgeTier) => {
    sim.setPreviewSurge(tier);
    syncAll();
  });

  bus.on('policy:change', (policy: PremiumPolicy) => {
    sim.setPolicy(policy);
    syncAll();
  });

  bus.on('year:simulate', () => {
    runSimulateYear();
  });

  bus.on('state:changed', () => {
    if (sim.getSnapshot().screen === 'gameover') {
      audio.playEndFanfare(sim.getSnapshot().victory === true);
    }
    syncAll();
  });

  // Expose deterministic window.game handle for playtesting and inspection
  const stateObj = {
    screen: sim.getSnapshot().screen,
    score: sim.getSnapshot().score,
    lives: 3,
    year: sim.getSnapshot().year,
    reservesM: sim.getSnapshot().reservesM,
    creditRating: sim.getSnapshot().creditRating,
    totalEalM: sim.getSnapshot().totalEalM,
    player: { x: 0, y: 0 },
  };

  function syncWindowHandle(): void {
    const s = sim.getSnapshot();
    stateObj.screen = s.screen;
    stateObj.score = s.score;
    stateObj.lives = Math.max(0, 3 - s.bailoutCount);
    stateObj.year = s.year;
    stateObj.reservesM = s.reservesM;
    stateObj.creditRating = s.creditRating;
    stateObj.totalEalM = s.totalEalM;
  }

  window.game = {
    state: stateObj,
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      for (let i = 0; i < steps; i++) {
        coastalScene.update(performance.now(), 16.666);
      }
      syncWindowHandle();
    },
    pause() {
      game.scene.pause('CoastalScene');
    },
    resume() {
      game.scene.resume('CoastalScene');
    },
    startNewGame() {
      sim.reset('playing');
      syncAll();
    },
    setSurgePreview(tier: SurgeTier) {
      sim.setPreviewSurge(tier);
      syncAll();
    },
    setPolicy(policy: PremiumPolicy) {
      sim.setPolicy(policy);
      syncAll();
    },
    simulateYear(forcedOutcome?: StormOutcome) {
      return runSimulateYear(forcedOutcome);
    },
  };

  syncWindowHandle();
}

boot();
