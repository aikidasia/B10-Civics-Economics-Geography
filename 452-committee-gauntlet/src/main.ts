import Phaser from 'phaser';
import { initAudioAssets } from './audio';
import { GameEngine } from './game/GameEngine';
import { CapitolScene } from './scenes/CapitolScene';
import { GameUI } from './ui/GameUI';
import type { EmergencyTacticId } from './types';

async function boot(): Promise<void> {
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Proceed cleanly if font API unavailable
  }

  void initAudioAssets();

  const engine = new GameEngine();
  new GameUI(engine);

  const phaserConfig: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0f1929',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [CapitolScene],
  };

  const phaserGame = new Phaser.Game(phaserConfig);

  // Drive deterministic session clock via requestAnimationFrame
  let lastTs = performance.now();
  const stepLoop = (now: number) => {
    const dt = Math.min((now - lastTs) / 1000, 0.1);
    lastTs = now;
    engine.tick(dt);
    requestAnimationFrame(stepLoop);
  };
  requestAnimationFrame(stepLoop);

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose typed window.game handle for deterministic testing & inspection
  window.game = {
    get state() {
      return engine.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        engine.tick(dt);
      }
    },
    pause() {
      engine.pause();
    },
    resume() {
      engine.resume();
    },
    start() {
      engine.start();
    },
    restart() {
      engine.restart();
    },
    applyAmendment(id: string) {
      engine.applyAmendment(id);
    },
    applyCompromise() {
      engine.applyCompromise();
    },
    reconcileClause(clauseId: string, choice: 'house' | 'senate' | 'compromise') {
      engine.reconcileClause(clauseId, choice);
    },
    attemptAdvance() {
      engine.attemptAdvance();
    },
    deployTactic(tactic: EmergencyTacticId) {
      engine.deployTactic(tactic);
    },
  };
}

void boot();
