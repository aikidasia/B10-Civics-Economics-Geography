import Phaser from 'phaser';
import { CourtroomAudio } from './audio';
import { GameController } from './game/GameController';
import { BenchScene } from './scenes/BenchScene';
import { CourtroomUI } from './ui/CourtroomUI';

async function bootstrap(): Promise<void> {
  // Wait for offline @font-face fonts before initializing canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if needed
    }
  }

  const audio = new CourtroomAudio();
  void audio.preload();

  const controller = new GameController(audio);
  await controller.initStorage();

  const phaserParent = document.getElementById('phaser-container');
  const uiOverlay = document.getElementById('ui-overlay');
  if (!phaserParent || !uiOverlay) {
    throw new Error('Missing #phaser-container or #ui-overlay in index.html');
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: phaserParent,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#1d100a',
    antialias: true,
    render: {
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    scene: [BenchScene],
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

  new CourtroomUI(uiOverlay, controller);

  // Expose deterministic debug/playtest handle on window.game
  window.game = {
    get state() {
      return controller.getState();
    },
    sim(seconds: number) {
      controller.sim(seconds);
    },
    pause() {
      controller.pause();
      game.scene.pause('BenchScene');
    },
    resume() {
      controller.resume();
      game.scene.resume('BenchScene');
    },
    startNewTerm: () => controller.startNewTerm(),
    inspectEvidence: (id) => controller.inspectEvidence(id),
    resolveSpecialEvent: (choiceId) => controller.resolveSpecialEvent(choiceId),
    selectAmendment: (id) => controller.selectAmendment(id),
    selectLegalTest: (testId) => controller.selectLegalTest(testId),
    selectRuling: (side) => controller.selectRuling(side),
    submitRuling: () => controller.submitRuling(),
    nextCase: () => controller.nextCase(),
    answerHearing: (optId) => controller.answerHearing(optId),
    toggleMute: () => controller.toggleMute(),
  };

  // Unlock WebAudio on the very first user gesture anywhere on screen
  const onFirstGesture = () => {
    audio.unlockAndStartBgm();
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
  };
  window.addEventListener('pointerdown', onFirstGesture, { passive: true });
  window.addEventListener('keydown', onFirstGesture, { passive: true });
}

void bootstrap();
