import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { SoundController } from './audio/sound';
import { TradeSimulation } from './econ/simulation';
import { PortScene } from './scenes/PortScene';
import { HudController } from './ui/hud';
import type { GameHandle, NationId } from './types';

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

async function bootstrap(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  const sim = new TradeSimulation();
  const sound = new SoundController();
  const hud = new HudController(sim, sound);

  // Load persisted best score silently in background
  let bestScore = await loadState<number>('tariff_tide_best_score', 0);
  sim.on('shiftEnd', (summary) => {
    if (summary.won && summary.score > bestScore) {
      bestScore = summary.score;
      void saveState('tariff_tide_best_score', bestScore);
    }
  });

  const portScene = new PortScene();
  portScene.setDependencies(sim, (nationId: NationId) => {
    void sound.unlockAndStartBgm();
    if (sim.getScreen() === 'playing') {
      const routed = sim.routeFirstForNation(nationId);
      if (!routed) {
        sound.play('ticker', { volume: 0.45 });
      }
    }
  });

  const phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#07111c',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      antialias: true,
    },
    scene: [portScene],
    callbacks: {
      postBoot: enableTileSpriteHardwareRepeat,
    },
  });

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Main fixed-step simulation loop hooked to requestAnimationFrame
  let lastFrameMs = performance.now();
  let gamepadCooldown = 0;

  const tick = (nowMs: number): void => {
    const dt = Math.min((nowMs - lastFrameMs) / 1000, 0.1);
    lastFrameMs = nowMs;

    sim.step(dt);

    // Optional hardware gamepad polling (A/B/X route invoices 1-3, Start pauses)
    if (gamepadCooldown > 0) {
      gamepadCooldown -= dt;
    } else if (typeof navigator.getGamepads === 'function') {
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (pad && sim.getScreen() === 'playing') {
        const snap = sim.getSnapshot();
        if (pad.buttons[0]?.pressed && snap.invoices[0]) {
          sim.routeInvoice(snap.invoices[0].id);
          gamepadCooldown = 0.35;
        } else if (pad.buttons[1]?.pressed && snap.invoices[1]) {
          sim.routeInvoice(snap.invoices[1].id);
          gamepadCooldown = 0.35;
        } else if (pad.buttons[2]?.pressed && snap.invoices[2]) {
          sim.routeInvoice(snap.invoices[2].id);
          gamepadCooldown = 0.35;
        } else if (pad.buttons[9]?.pressed) {
          sim.pause();
          gamepadCooldown = 0.4;
        }
      }
    }

    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const screen = sim.getScreen();

    if (e.code === 'KeyM') {
      void sound.unlockAndStartBgm();
      sound.toggleMute();
      hud.syncMuteLabel();
      return;
    }

    if (screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      void sound.unlockAndStartBgm();
      sound.play('click');
      sim.startShift(1);
      return;
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (screen === 'playing') {
        e.preventDefault();
        sim.pause();
      } else if (screen === 'paused') {
        e.preventDefault();
        sim.resume();
      }
      return;
    }

    if (screen === 'playing') {
      const snap = sim.getSnapshot();
      if (e.key === '1' && snap.invoices[0]) sim.routeInvoice(snap.invoices[0].id);
      else if (e.key === '2' && snap.invoices[1]) sim.routeInvoice(snap.invoices[1].id);
      else if (e.key === '3' && snap.invoices[2]) sim.routeInvoice(snap.invoices[2].id);
    }
  });

  // Expose deterministic window.game handle for playtesting & debugging
  const handle: GameHandle = {
    get state() {
      return sim.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      hud.render(sim.getSnapshot(), true);
    },
    pause() {
      sim.pause();
    },
    resume() {
      sim.resume();
    },
    startShift(shiftNum = 1) {
      sim.startShift(shiftNum);
    },
    routeInvoice(invoiceId: number) {
      return sim.routeInvoice(invoiceId);
    },
    adjustTariff(nationId: NationId, delta: number) {
      sim.adjustTariff(nationId, delta);
    },
    launchRestriction(nationId: NationId) {
      return sim.launchRestriction(nationId);
    },
  };

  window.game = handle;
}

void bootstrap();
