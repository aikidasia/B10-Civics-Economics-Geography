import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { BasinAudio } from './audio';
import { BasinSimulation } from './simulation';
import { WatershedScene } from './scenes/WatershedScene';
import { BasinUI } from './ui';
import type { GameHandle, SaveData } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  treatiesRatified: 0,
};

async function bootstrap(): Promise<void> {
  // Wait for bundled offline fonts before drawing Phaser canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 1200)),
      ]);
    } catch {
      // Proceed even if font promise rejects
    }
  }

  const saved = await loadState<SaveData>('silt_sovereignty_records', DEFAULT_SAVE);
  const initialBest = Number.isFinite(saved?.highScore) ? saved.highScore : 0;
  let treatiesRatified = Number.isFinite(saved?.treatiesRatified) ? saved.treatiesRatified : 0;

  const sim = new BasinSimulation(initialBest);
  const audio = new BasinAudio();
  void audio.init();

  const ui = new BasinUI(sim, audio);
  const watershedScene = new WatershedScene();

  watershedScene.bindContext(
    sim,
    (nation) => ui.focusNation(nation),
    () => ui.setReady()
  );

  // Persist lifetime records on treaty completion and auto-save
  sim.on('gameOver', (victory, st) => {
    if (victory) treatiesRatified += 1;
    void saveState<SaveData>('silt_sovereignty_records', {
      schemaVersion: 1,
      highScore: st.highScore,
      treatiesRatified,
    });
  });

  registerAutoSave(
    () => ({
      silt_sovereignty_records: {
        schemaVersion: 1,
        highScore: sim.state.highScore,
        treatiesRatified,
      },
    }),
    { intervalMs: 15000 }
  );

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0f2426',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      antialias: true,
    },
    scene: [watershedScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle for pf-playtest and debugging
  const handle: GameHandle = {
    get state() {
      const s = sim.state;
      return {
        screen: s.screen,
        score: s.score,
        lives: Math.max(0, Math.round(s.treatyStability)),
        player: {
          year: s.year,
          season: s.season,
          treatyStability: Math.round(s.treatyStability),
          salinity: Number(s.salinity.toFixed(1)),
          riceYield: Math.round(s.riceYield),
          hydroOutput: Math.round(s.hydroOutput),
          fishHealth: Math.round(s.fishHealth),
          commissionCp: Math.round(s.commissionCp),
          activeCrisis: s.activeCrisis ? s.activeCrisis.id : null,
        },
      };
    },
    sim(seconds: number): void {
      const steps = Math.max(1, Math.ceil(seconds / 0.1));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.tick(dt, true);
      }
      ui.render(sim.state);
    },
    pause(): void {
      sim.setPaused(true);
    },
    resume(): void {
      sim.setPaused(false);
    },
    startGame(): void {
      sim.startNewGame();
    },
    restart(): void {
      sim.startNewGame();
    },
    stepSeason(): void {
      sim.stepToNextSeason();
    },
    setVardaniaRelease(value: number): void {
      sim.setVardaniaRelease(value);
    },
    setKaelorRelease(value: number): void {
      sim.setKaelorRelease(value);
    },
    triggerTestCrisis(): void {
      sim.triggerTestCrisis();
    },
  };

  window.game = handle;
}

void bootstrap();
