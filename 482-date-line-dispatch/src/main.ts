import Phaser from 'phaser';
import { SoundManager } from './audio/soundManager';
import { GameController } from './game/GameController';
import { WorldMapScene } from './game/WorldMapScene';
import { HudOverlay } from './ui/HudOverlay';

async function bootstrap(): Promise<void> {
  // Wait for bundled OFL fonts before rendering Phaser canvas text
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const sound = new SoundManager();
  void sound.init();

  const controller = new GameController(sound);
  void controller.hydrateSave();

  const hud = new HudOverlay(controller, sound);
  const mapScene = new WorldMapScene();
  mapScene.setController(controller);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#050c18',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [mapScene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  controller.once('sceneReady', () => {
    hud.markSceneReady();
  });

  // Expose deterministic window.game handle for pf-playtest & automated inspection
  window.game = {
    get state() {
      return {
        screen: controller.screen,
        score: controller.score,
        highScore: controller.highScore,
        lives: Math.max(0, Math.ceil(controller.reputation / 20)),
        reputation: controller.reputation,
        shift: controller.shiftNumber,
        streak: controller.streak,
        queueCount: controller.queue.length,
        rebookCount: controller.rebookAlerts.length,
        player: {
          selectedFlightId: controller.selectedFlightId,
          inputHour: controller.inputHour,
          inputDayDelta: controller.inputDayDelta,
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds * 30));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        controller.step(dt);
      }
      hud.renderAll();
    },
    pause() {
      controller.paused = true;
    },
    resume() {
      controller.paused = false;
    },
    startShift(shiftNum?: number) {
      if (shiftNum && shiftNum > 1) {
        controller.startShift(shiftNum);
      } else {
        controller.startNewGame();
      }
    },
    solveSelected() {
      return controller.solveSelected();
    },
  };
}

void bootstrap();
