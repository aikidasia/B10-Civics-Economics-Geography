import { FulcrumAudio } from './audio';
import { CanvasRenderer } from './canvasRenderer';
import { FulcrumEngine } from './engine';
import { FulcrumUI } from './ui';
import type { DecisionType } from './types';

async function bootstrap(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if a font fails to report ready
    }
  }

  const bgCanvas = document.getElementById('bg-canvas') as HTMLCanvasElement | null;
  const fulcrumCanvas = document.getElementById('fulcrum-canvas') as HTMLCanvasElement | null;
  if (!bgCanvas || !fulcrumCanvas) {
    throw new Error('Required canvas elements not found');
  }

  const audio = new FulcrumAudio();
  void audio.preload();

  const engine = new FulcrumEngine();
  const renderer = new CanvasRenderer(bgCanvas, fulcrumCanvas);
  const ui = new FulcrumUI(engine, audio, renderer);
  void engine.loadLifetime();

  const onResize = () => {
    renderer.resize();
  };
  window.addEventListener('resize', onResize);

  // Handle WebGL/Canvas context loss gracefully if ever triggered
  bgCanvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose typed window.game handle for deterministic inspection & automated playtests
  window.game = {
    get state() {
      return engine.state;
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        engine.sim(dt);
        renderer.render(dt, engine.state);
      }
    },
    pause() {
      engine.pause();
    },
    resume() {
      engine.resume();
    },
    startGame() {
      audio.unlockAndStartBgm();
      engine.startGame();
    },
    decide(directiveId: string, decision: DecisionType) {
      return engine.decide(directiveId, decision);
    },
    nextDay() {
      return engine.nextDay();
    },
  };

  let lastTime = performance.now();
  const tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (!engine.state.paused) {
      engine.sim(dt);
      ui.pollGamepad(now);
    }
    renderer.render(dt, engine.state);
    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}

void bootstrap();
