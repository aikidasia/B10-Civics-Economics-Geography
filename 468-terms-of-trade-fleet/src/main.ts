import Phaser from 'phaser';
import { SoundController } from './audio';
import { HarborScene } from './scenes/HarborScene';
import { HudController } from './ui/HudController';

/**
 * Phaser 4 TileSprite hardware-repeat patch so seamless ocean_water tiles
 * render cleanly under LINEAR_MIPMAP_LINEAR with zero UV border seams.
 */
function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as any)?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite');
  const texturer = nodes?.getNode?.('TexturerTileSprite');
  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (this: any, ctx: any, go: any, el: any) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f.u0 === 0 &&
      f.v0 === 1 &&
      f.u1 === 1 &&
      f.v1 === 0;
    submitter._renderOptions.wrapFrame = !hwRepeat;
    if (hwRepeat) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

async function boot(): Promise<void> {
  // Wait for local OFL fonts to load before drawing Phaser text
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const sound = new SoundController();
  void sound.preload();

  const harborScene = new HarborScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#071422',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: enableTileSpriteHardwareRepeat,
    },
    scene: [harborScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  const getActiveScene = (): HarborScene | null => {
    const s = game.scene.getScene('HarborScene') as HarborScene | null;
    return s && s.scene.isActive() ? s : null;
  };

  const hud = new HudController(sound, getActiveScene);

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return hud.getState();
    },
    sim(seconds: number) {
      const scene = getActiveScene();
      if (!scene) return;
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 0) {
        const dt = Math.min(step, remaining);
        scene.stepSimulation(dt);
        remaining -= dt;
      }
    },
    pause() {
      game.scene.pause('HarborScene');
    },
    resume() {
      game.scene.resume('HarborScene');
    },
    startGame() {
      hud.startGame();
    },
    restartGame() {
      hud.restartGame();
    },
  };
}

void boot();
