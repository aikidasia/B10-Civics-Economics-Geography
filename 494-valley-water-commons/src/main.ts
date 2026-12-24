import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { ValleyAudio } from './audio';
import { CutawayScene } from './CutawayScene';
import { createInitialGameState, simulateYearStep } from './simulation';
import type { DrawerTab, GameHandle, GameState } from './types';
import { ValleyUI } from './ui';

const BEST_SCORE_KEY = 'valley_water_commons_best_score';

let state: GameState = createInitialGameState(0);
const audio = new ValleyAudio();
const cutawayScene = new CutawayScene();
let ui: ValleyUI;
let phaserGame: Phaser.Game;
let yearTimeoutId: number | null = null;
let paused = false;

function syncWindowGameState(): void {
  if (!window.game) return;
  window.game.state.screen = state.screen;
  window.game.state.score = state.score;
  window.game.state.lives = state.lives;
  window.game.state.year = state.year;
  window.game.state.aquiferVolumeM3 = state.aquifer.volumeM3;
  window.game.state.waterTableDepthM = state.aquifer.waterTableDepthM;
  window.game.state.townWellStatus = state.aquifer.townWellStatus;
  window.game.state.valleyCredits = state.valleyCredits;
  window.game.state.communityHealth = state.communityHealth;
}

function startNewRun(goToPlaying: boolean): void {
  if (yearTimeoutId !== null) {
    window.clearTimeout(yearTimeoutId);
    yearTimeoutId = null;
  }
  const best = state.bestScore;
  state = createInitialGameState(best);
  if (goToPlaying) {
    state.screen = 'playing';
  }
  cutawayScene.setContext(state, {
    onReady: () => ui.markSceneReady(),
    onSelectFarm: (farmId) => {
      audio.play('click');
      ui.openDrawer('calculator', farmId);
    },
    onSelectCatchment: () => {
      audio.play('click');
      ui.openDrawer('policy');
    },
    onSelectTown: () => {
      audio.play('click');
      ui.openDrawer('help');
    },
  });
  ui.setStateRef(state);
  syncWindowGameState();
  ui.render();
}

function runYearTurn(): void {
  if (state.screen !== 'playing' || state.isSimulatingYear) return;
  state.isSimulatingYear = true;
  state.activeDrawer = null;
  ui.render();

  if (state.weather === 'wet' || state.weather === 'normal') {
    audio.play('rain', 0.65);
  } else {
    audio.play('water', 0.65);
  }

  cutawayScene.triggerYearAnimation();

  // Apply hydrology step right away so the water table visibly animates to its new level
  const report = simulateYearStep(state);
  syncWindowGameState();

  if (state.score >= state.bestScore && state.score > 0) {
    saveState(BEST_SCORE_KEY, state.bestScore).catch(() => {});
  }

  yearTimeoutId = window.setTimeout(() => {
    yearTimeoutId = null;
    state.isSimulatingYear = false;
    if (report.townShortage) {
      audio.play('alert', 0.78);
    } else {
      audio.play('season', 0.6);
    }
    syncWindowGameState();
    ui.render();
    if (state.screen === 'playing') {
      ui.showReportToast();
    }
  }, 1150);
}

async function bootstrap(): Promise<void> {
  // Load persisted best score
  try {
    const savedBest = await loadState<number>(BEST_SCORE_KEY, 0);
    if (Number.isFinite(savedBest) && savedBest > 0) {
      state.bestScore = savedBest;
    }
  } catch {
    // Fallback to 0
  }

  // Wait for bundled OFL fonts before rendering canvas text
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => {});
  }

  // Preload audio buffers
  audio.init();

  ui = new ValleyUI(state, audio, {
    onStartGame: () => {
      state.screen = 'playing';
      syncWindowGameState();
      ui.render();
    },
    onReplayGame: () => {
      startNewRun(true);
    },
    onRunYear: () => {
      runYearTurn();
    },
    onStateMutated: () => {
      syncWindowGameState();
    },
  });

  cutawayScene.setContext(state, {
    onReady: () => {
      ui.markSceneReady();
    },
    onSelectFarm: (farmId) => {
      audio.play('click');
      ui.openDrawer('calculator', farmId);
    },
    onSelectCatchment: () => {
      audio.play('click');
      ui.openDrawer('policy');
    },
    onSelectTown: () => {
      audio.play('click');
      ui.openDrawer('help');
    },
  });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'phaser-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#2b4a5c',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [cutawayScene],
  };

  phaserGame = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Register auto-save for best score
  registerAutoSave(() => ({ [BEST_SCORE_KEY]: state.bestScore }), { intervalMs: 15000 });

  // Expose deterministic window.game handle for playtesting & debugging
  const handle: GameHandle = {
    state: {
      screen: state.screen,
      score: state.score,
      lives: state.lives,
      year: state.year,
      aquiferVolumeM3: state.aquifer.volumeM3,
      waterTableDepthM: state.aquifer.waterTableDepthM,
      townWellStatus: state.aquifer.townWellStatus,
      valleyCredits: state.valleyCredits,
      communityHealth: state.communityHealth,
      player: { x: 0, y: 0 },
    },
    sim(seconds: number): void {
      const steps = Math.max(1, Math.round(seconds * 30));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        cutawayScene.stepVisuals(dt);
      }
      syncWindowGameState();
    },
    pause(): void {
      paused = true;
      phaserGame.scene.pause('CutawayScene');
    },
    resume(): void {
      paused = false;
      phaserGame.scene.resume('CutawayScene');
    },
    startNewGame(): void {
      startNewRun(true);
    },
    advanceYear(): void {
      if (state.screen === 'playing') {
        simulateYearStep(state);
        state.isSimulatingYear = false;
        syncWindowGameState();
        ui.render();
      }
    },
    openDrawer(tab: DrawerTab, farmId?: string): void {
      ui.openDrawer(tab, farmId);
    },
  };

  window.game = handle;
  void paused;
}

bootstrap();
