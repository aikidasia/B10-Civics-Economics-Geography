import Phaser from 'phaser';
import { AudioController } from './audio';
import { AtlasHud } from './hud';
import { AtlasScene } from './scenes/AtlasScene';
import { GameSimulation } from './simulation';
import type { ShockType, ToolType } from './types';

async function bootstrap(): Promise<void> {
  // Wait briefly for offline @font-face fonts so canvas text renders with AtlasSerif
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => setTimeout(resolve, 400)),
    ]);
  } catch {
    // Continue if document.fonts is unavailable
  }

  const sim = new GameSimulation();
  const audio = new AudioController();
  void audio.preload();

  const atlasScene = new AtlasScene();
  atlasScene.sim = sim;

  const hud = new AtlasHud({
    onStart: () => {
      audio.unlockAndStartBgm();
      audio.play('click');
      if (sim.screen === 'title') {
        sim.startGame();
      } else {
        document.getElementById('title-modal')?.classList.add('hud-hidden');
      }
    },
    onRestart: () => {
      audio.unlockAndStartBgm();
      audio.play('click');
      sim.reset('playing');
      atlasScene.refreshBoardAfterReset();
    },
    onContinue: () => {
      audio.play('click');
      sim.continueEndless();
    },
    onSelectTool: (tool: ToolType) => {
      audio.unlockAndStartBgm();
      audio.play('click');
      atlasScene.setSelectedTool(tool);
    },
    onToggleSubsidy: () => {
      audio.unlockAndStartBgm();
      sim.toggleSubsidy();
    },
    onToggleLocalBoost: () => {
      audio.unlockAndStartBgm();
      sim.toggleLocalBoost();
    },
    onToggleSpeed: () => {
      audio.unlockAndStartBgm();
      sim.toggleSpeed();
    },
    onTogglePause: () => {
      audio.unlockAndStartBgm();
      sim.togglePause();
    },
    onToggleMute: () => {
      audio.unlockAndStartBgm();
      return audio.toggleMute();
    },
  });

  hud.setMuteLabel(audio.isMuted());

  atlasScene.onHoverInfo = (html) => hud.setHoverInfo(html);
  atlasScene.onFirstGesture = () => audio.unlockAndStartBgm();

  sim.on('stateChanged', (snap) => {
    hud.update(snap);
    syncWindowHandle();
  });

  sim.on('sfx', (key) => {
    audio.play(key);
  });

  // Keyboard shortcuts for fast desktop planning
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (sim.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      audio.unlockAndStartBgm();
      sim.startGame();
      return;
    }
    if (sim.screen !== 'playing') return;

    const map: Record<string, ToolType> = {
      '1': 'dairy',
      '2': 'grain',
      '3': 'cold_hub',
      '4': 'rail',
      '5': 'clear',
    };
    if (map[e.key]) {
      const tool = map[e.key];
      atlasScene.setSelectedTool(tool);
      hud.setSelectedTool(tool);
      audio.play('click');
    } else if (e.key === ' ') {
      e.preventDefault();
      sim.togglePause();
    } else if (e.key.toLowerCase() === 'q') {
      sim.toggleSubsidy();
    } else if (e.key.toLowerCase() === 'e') {
      sim.toggleLocalBoost();
    } else if (e.key.toLowerCase() === 'm') {
      hud.setMuteLabel(audio.toggleMute());
    }
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#e9dcc0',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [atlasScene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    game.canvas?.addEventListener('webglcontextlost', (evt) => {
      evt.preventDefault();
      sim.paused = true;
    });
    game.canvas?.addEventListener('webglcontextrestored', () => {
      sim.paused = false;
    });
  });

  // Expose deterministic window.game handle for playtesting & inspection
  const syncWindowHandle = (): void => {
    const snap = sim.getSnapshot();
    if (!window.game) return;
    window.game.state = {
      screen: snap.screen,
      score: snap.score,
      lives: snap.foodSecurity,
      budget: snap.budget,
      foodSecurity: snap.foodSecurity,
      metropolisLevel: snap.metropolisLevel,
      cycle: snap.cycle,
      shock: snap.shock.type,
      player: { x: 4, y: 4 },
      avgFreshness: snap.avgFreshness,
      shipments: sim.shipments.length,
    };
  };

  window.game = {
    state: {
      screen: sim.screen,
      score: sim.score,
      lives: sim.foodSecurity,
      budget: sim.budget,
      foodSecurity: sim.foodSecurity,
      metropolisLevel: sim.metropolisLevel,
      cycle: sim.cycle,
      shock: sim.shock.type,
      player: { x: 4, y: 4 },
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      hud.update(sim.getSnapshot());
      syncWindowHandle();
    },
    pause() {
      sim.paused = true;
      hud.update(sim.getSnapshot());
      syncWindowHandle();
    },
    resume() {
      sim.paused = false;
      hud.update(sim.getSnapshot());
      syncWindowHandle();
    },
    start() {
      sim.startGame();
      hud.update(sim.getSnapshot());
      syncWindowHandle();
    },
    restart() {
      sim.reset('playing');
      atlasScene.refreshBoardAfterReset();
      hud.update(sim.getSnapshot());
      syncWindowHandle();
    },
    selectTool(tool: ToolType) {
      atlasScene.setSelectedTool(tool);
      hud.setSelectedTool(tool);
    },
    place(gx: number, gy: number, tool?: ToolType) {
      const ok = sim.placeTool(gx, gy, tool ?? atlasScene.selectedTool);
      if (ok) {
        atlasScene.refreshBoardAfterReset();
        hud.update(sim.getSnapshot());
        syncWindowHandle();
      }
      return ok;
    },
    triggerShock(type: Exclude<ShockType, 'none'>) {
      sim.triggerShockNow(type);
      hud.update(sim.getSnapshot());
      syncWindowHandle();
    },
  };

  // Initial HUD sync
  hud.update(sim.getSnapshot());
  syncWindowHandle();
}

void bootstrap();
