import Phaser from 'phaser';
import { GameAudio } from './audio';
import { EconomyEngine } from './economy';
import { PPFChart } from './ppfChart';
import { DioramaScene } from './scenes/DioramaScene';
import { GameHandle, PointClassification, TechUpgrade } from './types';
import { GameUI } from './ui';

class TradeOffIslandApp {
  private economy: EconomyEngine;
  private audio: GameAudio;
  private chart: PPFChart;
  private ui: GameUI;
  private diorama: DioramaScene;
  private phaserGame: Phaser.Game;
  private paused = false;
  private lastTickTime = 0;
  private lastClassification: PointClassification = 'efficient';
  private keysPressed = new Set<string>();

  constructor() {
    this.economy = new EconomyEngine();
    this.audio = new GameAudio();
    this.diorama = new DioramaScene();

    const ppfCanvas = document.getElementById('ppf-canvas') as HTMLCanvasElement;
    this.chart = new PPFChart(ppfCanvas, {
      onInspectPoint: (boats, food, isDrag) => {
        if (this.economy.state.screen !== 'playing') return;
        this.audio.unlockAndStartBgm();
        const cls = this.economy.inspectPoint(boats, food);
        if (!isDrag || cls !== this.lastClassification) {
          if (cls === 'efficient') this.audio.playEfficient();
          else if (cls === 'inefficient') this.audio.playInefficient();
          else this.audio.playUnattainable();
        } else {
          this.audio.playTick(0.85 + this.economy.state.allocation * 0.5);
        }
        this.lastClassification = cls;
        this.syncAll();
      },
    });

    this.ui = new GameUI({
      onStart: () => this.startGame(),
      onRestart: () => this.restartGame(),
      onSliderInput: (u) => {
        if (this.economy.state.screen !== 'playing') return;
        this.audio.unlockAndStartBgm();
        this.economy.setAllocation(u, 1.0);
        this.audio.playTick(0.85 + u * 0.5);
        this.lastClassification = 'efficient';
        this.syncAll();
      },
      onSnapToCurve: () => {
        this.audio.unlockAndStartBgm();
        this.economy.snapToFrontier();
        this.audio.playEfficient();
        this.lastClassification = 'efficient';
        this.syncAll();
      },
      onBuyTech: (id) => this.buyTech(id),
      onEventChoice: (effectId) => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        const msg = this.economy.resolveEventChoice(effectId);
        this.diorama.triggerExpansionVfx(msg.slice(0, 32));
        this.syncAll();
      },
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.ui.setMutedIcon(muted);
      },
    });

    this.ui.setMutedIcon(this.audio.isMuted());

    // Boot Phaser 4 for the live coastal island diorama
    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'phaser-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#1692b3',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.diorama],
    });

    this.diorama.setReadyCallback(() => {
      this.diorama.syncEconomy(this.economy.state);
    });

    this.bindInputs();
    this.registerWindowHandle();
    void this.audio.preload();

    window.addEventListener('resize', () => {
      this.chart.resize();
    });

    // Wait for fonts before first chart paint, then run rAF loop
    document.fonts?.ready?.then(() => {
      this.chart.resize();
      this.syncAll();
    });

    this.syncAll();
    this.lastTickTime = performance.now();
    requestAnimationFrame((now) => this.frameLoop(now));
  }

  private bindInputs(): void {
    window.addEventListener('keydown', (e) => {
      if (this.economy.state.screen === 'title') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.startGame();
        }
        return;
      }

      if (e.code === 'KeyM') {
        const muted = this.audio.toggleMute();
        this.ui.setMutedIcon(muted);
        return;
      }

      if (
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'KeyA' ||
        e.code === 'KeyD'
      ) {
        this.keysPressed.add(e.code);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keysPressed.delete(e.code);
    });
  }

  public startGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playEfficient();
    if (this.economy.state.screen === 'title') {
      this.economy.state.screen = 'playing';
    }
    this.chart.resize();
    this.syncAll();
  }

  public restartGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.economy.reset();
    this.chart.resize();
    this.syncAll();
  }

  public buyTech(id: TechUpgrade['id']): boolean {
    this.audio.unlockAndStartBgm();
    const ok = this.economy.buyTech(id);
    if (!ok) return false;
    this.audio.playTechUpgrade();
    const tech = this.economy.state.techs.find((t) => t.id === id);
    this.diorama.triggerExpansionVfx(
      tech ? `${tech.name} — PPF Expanded!` : 'PPF Expanded!'
    );
    this.syncAll();
    return true;
  }

  private pollControls(dt: number): void {
    if (this.economy.state.screen !== 'playing' || this.economy.state.activeEvent) {
      return;
    }

    let deltaAlloc = 0;
    if (this.keysPressed.has('ArrowLeft') || this.keysPressed.has('KeyA')) {
      deltaAlloc -= 0.48 * dt;
    }
    if (this.keysPressed.has('ArrowRight') || this.keysPressed.has('KeyD')) {
      deltaAlloc += 0.48 * dt;
    }

    // Hardware gamepad support (left stick X or D-pad)
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      const ax = pad.axes[0] ?? 0;
      if (Math.abs(ax) > 0.22) deltaAlloc += ax * 0.55 * dt;
      if (pad.buttons[14]?.pressed) deltaAlloc -= 0.48 * dt;
      if (pad.buttons[15]?.pressed) deltaAlloc += 0.48 * dt;
    }

    if (Math.abs(deltaAlloc) > 0.0001) {
      const nextU = Math.max(
        0,
        Math.min(1, this.economy.state.allocation + deltaAlloc)
      );
      this.economy.setAllocation(nextU, 1.0);
      this.audio.playTick(0.85 + nextU * 0.5);
      this.syncAll();
    }
  }

  public stepSimulation(dt: number): void {
    const out = this.economy.step(dt);
    if (out.cycleCompleted) {
      this.diorama.spawnCyclePopup(
        out.rpEarned,
        this.economy.state.utilization >= 0.975
      );
    }
    if (out.eventTriggered) {
      this.audio.playEventAlert();
    }
    if (out.victoryReached) {
      this.audio.playTechUpgrade();
      this.ui.showVictory(this.economy.state);
    }
    this.syncAll();
  }

  private syncAll(): void {
    this.ui.render(this.economy.state);
    this.diorama.syncEconomy(this.economy.state);
  }

  private frameLoop(now: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTickTime) / 1000));
    this.lastTickTime = now;

    if (!this.paused) {
      this.pollControls(dt);
      this.stepSimulation(dt);
    }

    this.chart.render(this.economy.state, dt);
    requestAnimationFrame((t) => this.frameLoop(t));
  }

  private registerWindowHandle(): void {
    const handle: GameHandle = {
      state: this.economy.state,
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
        }
        this.chart.render(this.economy.state, 0.05);
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      start: () => this.startGame(),
      restart: () => this.restartGame(),
      setAllocation: (u: number, utilization = 1.0) => {
        this.economy.setAllocation(u, utilization);
        this.syncAll();
      },
      inspectPoint: (boats: number, food: number) => {
        const cls = this.economy.inspectPoint(boats, food);
        this.syncAll();
        return cls;
      },
      buyTech: (id: TechUpgrade['id']) => this.buyTech(id),
      triggerEventNow: () => {
        this.economy.triggerNextEvent();
        this.audio.playEventAlert();
        this.syncAll();
      },
    };
    window.game = handle;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new TradeOffIslandApp();
});
