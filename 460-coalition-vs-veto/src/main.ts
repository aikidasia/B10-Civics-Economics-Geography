import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { CivicAudio } from './audio';
import { AmbientBgCanvas } from './canvasRenderer';
import { createInitialState } from './sim';
import { GameState, SavedProgress } from './types';
import { GameUI } from './ui';

const SAVE_KEY = 'coalition_vs_veto_progress_v1';

async function bootstrap(): Promise<void> {
  // Wait briefly for offline OFL fonts to load before drawing canvas text
  if (document.fonts && document.fonts.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => setTimeout(resolve, 400)),
    ]);
  }

  let state: GameState = createInitialState();
  const audio = new CivicAudio();
  const bgCanvasEl = document.getElementById('bg-canvas') as HTMLCanvasElement;
  const bgCanvas = new AmbientBgCanvas(bgCanvasEl);

  let saved: SavedProgress = { bestAvgEconomy: 0, runsCompleted: 0 };

  const handleSaveProgress = (avgEcon: number) => {
    saved = {
      bestAvgEconomy: Math.max(saved.bestAvgEconomy, avgEcon),
      runsCompleted: saved.runsCompleted + 1,
    };
    ui.setSavedProgress(saved);
    void saveState(SAVE_KEY, saved);
  };

  const handleResetState = (): GameState => {
    state = createInitialState();
    if (window.game) {
      window.game.state = state;
    }
    return state;
  };

  const ui = new GameUI(state, audio, bgCanvas, handleSaveProgress, handleResetState);

  // Hydrate saved progress asynchronously
  loadState<SavedProgress>(SAVE_KEY, saved).then((loaded) => {
    if (loaded && typeof loaded.bestAvgEconomy === 'number') {
      saved = loaded;
      ui.setSavedProgress(saved);
    }
  });

  // Responsive viewport resize handling
  const onResize = () => ui.handleResize();
  window.addEventListener('resize', onResize);

  // Main 60 FPS animation loop
  let paused = false;
  let lastTs = performance.now();

  const step = (dt: number) => {
    ui.pollGamepad();
    ui.renderCanvases(dt);
  };

  const loop = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    if (!paused) {
      step(dt);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    state,
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        step(dt);
      }
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
      lastTs = performance.now();
    },
    start() {
      ui.startGame();
    },
    reset() {
      ui.resetGame();
    },
  };
}

void bootstrap();
