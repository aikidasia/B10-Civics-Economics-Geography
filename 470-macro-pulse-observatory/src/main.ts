import { GameController } from './game/GameController';

async function bootstrap(): Promise<void> {
  // Ensure offline OFL fonts are loaded before Canvas 2D renders typography
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue with fallback fonts if font loading throws
    }
  }

  const root = document.getElementById('app');
  const bgCanvas = document.getElementById('bg-canvas') as HTMLCanvasElement | null;
  if (!root || !bgCanvas) {
    throw new Error('Missing #app or #bg-canvas root elements');
  }

  const controller = new GameController(root, bgCanvas);
  window.game = controller.createHandle();
  await controller.init();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void bootstrap();
  });
} else {
  void bootstrap();
}
