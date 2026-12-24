import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { EconomyEngine } from './sim/economy';
import { SoundController } from './audio/sound';
import { ConsoleScene } from './scenes/ConsoleScene';
import { HudController } from './ui/hud';
import { EconomySnapshot, GameHandle } from './types';

const SAVE_KEY = 'dual_mandate_helm_v1';

interface SavedProgress {
  bestScore: number;
}

function buildGameStateHandle(snap: EconomySnapshot): GameHandle['state'] {
  return {
    screen: snap.screen,
    score: snap.score,
    lives: Math.max(0, Math.ceil(snap.credibility / 25)),
    quarter: snap.quarter,
    inflation: snap.inflation,
    unemployment: snap.unemployment,
    policyRate: snap.policyRate,
    credibility: snap.credibility,
    player: {
      policyRate: snap.policyRate,
      bondOps: snap.bondOps,
      reserveRatio: snap.reserveRatio,
    },
  };
}

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const saved = await loadState<SavedProgress>(SAVE_KEY, { bestScore: 0 });
  const engine = new EconomyEngine(saved?.bestScore ?? 0);
  const sound = new SoundController();
  void sound.preload();

  const consoleScene = new ConsoleScene();

  let hud: HudController | null = null;
  const syncWindowGame = (snap: EconomySnapshot): void => {
    if (window.game) {
      window.game.state = buildGameStateHandle(snap);
    }
    consoleScene.syncSnapshot(snap);
  };

  hud = new HudController(engine, sound, {
    onStateChanged: (snap) => syncWindowGame(snap),
    onSaveBest: (bestScore) => {
      void saveState<SavedProgress>(SAVE_KEY, { bestScore });
    },
  });

  consoleScene.bindCallbacks(
    () => engine.getSnapshot(),
    (dtSeconds) => hud?.tick(dtSeconds)
  );

  const hostEl = document.getElementById('phaser-host');
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: hostEl ?? undefined,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#10141b',
    antialias: true,
    render: {
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    scene: [consoleScene],
  });

  // Guard WebGL context loss cleanly
  game.events.once(Phaser.Core.Events.READY, () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.style.touchAction = 'none';
      canvas.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
        hud?.setPaused(true);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        hud?.setPaused(false);
      });
    }
  });

  window.game = {
    state: buildGameStateHandle(engine.getSnapshot()),
    sim(seconds: number): void {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        consoleScene.stepSimulationVisuals(dt);
      }
      syncWindowGame(engine.getSnapshot());
    },
    pause(): void {
      hud?.setPaused(true);
      game.scene.pause('ConsoleScene');
    },
    resume(): void {
      hud?.setPaused(false);
      game.scene.resume('ConsoleScene');
    },
    advanceQuarter(): void {
      hud?.handleAdvanceQuarter();
    },
    startNewGame(): void {
      hud?.restartGame();
    },
  };
}

void boot();
