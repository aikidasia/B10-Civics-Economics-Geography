import Phaser from 'phaser';
import { CircuitScene } from './scenes/CircuitScene';
import { OverlayUI } from './ui/overlay';
import { soundEngine } from './audio/soundEngine';
import { CheckId, UpgradeId } from './types';

async function bootstrap(): Promise<void> {
  // Await offline @font-face typography before creating canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Non-fatal fallback
    }
  }

  // Preload audio buffers in background (playback waits for first user gesture)
  void soundEngine.preload();

  const circuitScene = new CircuitScene();
  new OverlayUI();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'phaser-container',
    backgroundColor: '#0b1117',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [circuitScene],
  });

  // Handle WebGL context loss gracefully
  game.events.once(Phaser.Core.Events.READY, () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (event) => {
        event.preventDefault();
        circuitScene.setPaused(true);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        circuitScene.setPaused(false);
      });
    }
  });

  // Expose deterministic window.game handle for playtesting and inspection
  window.game = {
    get state() {
      return circuitScene.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const stepDt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        circuitScene.stepSimulation(stepDt);
      }
    },
    pause() {
      circuitScene.setPaused(true);
    },
    resume() {
      circuitScene.setPaused(false);
    },
    startGame() {
      circuitScene.startNewRun();
    },
    fireCheck(checkId: CheckId) {
      return circuitScene.handleCheckTrigger(checkId);
    },
    buyUpgrade(upgradeId: UpgradeId) {
      return circuitScene.buyUpgrade(upgradeId);
    },
    nextWave() {
      circuitScene.startNextWave();
    },
  };
}

void bootstrap();
