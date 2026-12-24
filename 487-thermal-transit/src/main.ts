import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { SoundEngine, type SfxKind } from './audio';
import { TOOLS } from './constants';
import { IsometricRenderer } from './renderer';
import { CitySimulation } from './simulation';
import { ActionResult, GameScreen, ToolId } from './types';
import { UIController } from './ui';

interface SavedRecord {
  bestWalkability: number;
  lowestTemp: number;
  victories: number;
}

const DEFAULT_RECORD: SavedRecord = {
  bestWalkability: 24,
  lowestTemp: 38.5,
  victories: 0,
};

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const sim = new CitySimulation();
  const renderer = new IsometricRenderer(canvas);
  const sound = new SoundEngine();

  let screen: GameScreen = 'title';
  let thermalView = false;
  let selectedTool: ToolId = 'rail';
  let speed = 1; // 0 = paused, 1 = 1x, 2 = 2x
  let record: SavedRecord = { ...DEFAULT_RECORD };

  loadState<SavedRecord>('thermal_transit_records', DEFAULT_RECORD)
    .then((loaded) => {
      if (loaded && typeof loaded === 'object') {
        record = {
          bestWalkability: Number.isFinite(loaded.bestWalkability)
            ? loaded.bestWalkability
            : DEFAULT_RECORD.bestWalkability,
          lowestTemp: Number.isFinite(loaded.lowestTemp)
            ? loaded.lowestTemp
            : DEFAULT_RECORD.lowestTemp,
          victories: Number.isFinite(loaded.victories) ? loaded.victories : 0,
        };
      }
    })
    .catch(() => undefined);

  const selectTool = (tool: ToolId): void => {
    selectedTool = tool;
    renderer.selectedTool = tool;
    ui.setSelectedTool(tool);
    sound.play('uiClick');
  };

  const toggleThermal = (force?: boolean): void => {
    thermalView = force !== undefined ? force : !thermalView;
    ui.setThermalActive(thermalView);
    sound.play(thermalView ? 'thermalOn' : 'thermalOff');
  };

  const cycleSpeed = (): void => {
    speed = speed === 1 ? 2 : speed === 2 ? 0 : 1;
    ui.setSpeed(speed);
    sound.play('uiClick');
  };

  const startGame = (): void => {
    if (screen === 'playing') return;
    screen = 'playing';
    sound.unlockAndStartBgm();
    sound.play('tramChime');
    ui.showGameplay();
    ui.setSelectedTool(selectedTool);
    ui.updateMetrics(sim);
    ui.showBanner(
      'Tip: Press T for Thermal IR to locate red-hot parking lots, then connect Transit Hubs!',
      'info'
    );
  };

  const resetCity = (): void => {
    sim.reset();
    thermalView = false;
    speed = 1;
    ui.setThermalActive(false);
    ui.setSpeed(1);
    ui.updateMetrics(sim);
    renderer.centerCamera();
    sound.play('uiClick');
    ui.showBanner('New metropolis loaded — ready to cool the heat island!', 'info');
  };

  const ui = new UIController({
    onStart: startGame,
    onSelectTool: selectTool,
    onToggleThermal: () => toggleThermal(),
    onCycleSpeed: cycleSpeed,
    onToggleMute: () => {
      sound.unlockAndStartBgm();
      const muted = sound.toggleMute();
      ui.setMuted(muted);
    },
    onReset: resetCity,
    onSubsidy: () => {
      sound.unlockAndStartBgm();
      sim.useEmergencySubsidy();
      ui.updateMetrics(sim);
    },
    onZoomIn: () => {
      renderer.zoom = Math.min(1.85, renderer.zoom * 1.18);
      sound.play('uiClick');
    },
    onZoomOut: () => {
      renderer.zoom = Math.max(0.5, renderer.zoom / 1.18);
      sound.play('uiClick');
    },
    onCenter: () => {
      renderer.centerCamera();
      sound.play('uiClick');
    },
    onContinueEndless: () => {
      sim.endlessMode = true;
      sound.play('uiClick');
    },
  });

  ui.setMuted(sound.isMuted());
  ui.setSelectedTool(selectedTool);
  ui.setSpeed(speed);
  ui.updateMetrics(sim);

  // Simulation event hooks
  sim.on('banner', (msg, tone) => ui.showBanner(msg, tone));
  sim.on('sfx', (kind) => sound.play(kind as SfxKind));
  sim.on('metricsChanged', () => {
    ui.updateMetrics(sim);
    record.bestWalkability = Math.max(record.bestWalkability, sim.metrics.walkability);
    record.lowestTemp = Math.min(record.lowestTemp, sim.metrics.avgTemp);
  });
  sim.on('victory', () => {
    record.victories += 1;
    saveState('thermal_transit_records', record).catch(() => undefined);
    ui.showVictory(sim);
  });

  registerAutoSave(() => ({ thermal_transit_records: record }), { intervalMs: 15000 });

  // Pointer & Touch Controls (pan + tap-to-build + pinch-to-zoom)
  let dragging = false;
  let movedDist = 0;
  let lastPtrX = 0;
  let lastPtrY = 0;
  const activePointers = new Map<number, { x: number; y: number }>();
  let prevPinchDist = 0;

  const applyToolAt = (gx: number, gy: number, tool: ToolId = selectedTool): ActionResult => {
    const res = sim.applyTool(gx, gy, tool);
    sound.play(res.sfx);
    if (!res.ok) {
      ui.showBanner(res.message, 'info');
    } else {
      ui.updateMetrics(sim);
      const t = sim.getTile(gx, gy);
      ui.updateHoveredTile(t, selectedTool);
    }
    return res;
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (screen !== 'playing') return;
    sound.unlockAndStartBgm();
    canvas.setPointerCapture(e.pointerId);
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1) {
      dragging = true;
      movedDist = 0;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
    } else if (activePointers.size === 2) {
      dragging = false;
      const pts = Array.from(activePointers.values());
      prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (prevPinchDist > 0) {
        renderer.zoom = Math.max(0.5, Math.min(1.85, renderer.zoom * (dist / prevPinchDist)));
      }
      prevPinchDist = dist;
      return;
    }

    if (dragging) {
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      movedDist += Math.hypot(dx, dy);
      if (movedDist > 7) {
        canvas.classList.add('panning');
        renderer.camX -= dx / renderer.zoom;
        renderer.camY -= dy / renderer.zoom;
      }
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
    }

    const hovered = renderer.screenToGrid(e.clientX, e.clientY);
    renderer.hoveredTile = hovered;
    if (screen === 'playing') {
      ui.updateHoveredTile(hovered ? sim.getTile(hovered.x, hovered.y) : null, selectedTool);
    }
  });

  const finishPointer = (e: PointerEvent): void => {
    const wasSingleTap = dragging && movedDist <= 7 && activePointers.size === 1;
    activePointers.delete(e.pointerId);
    if (activePointers.size === 0) {
      dragging = false;
      canvas.classList.remove('panning');
    }
    if (wasSingleTap && screen === 'playing') {
      const cell = renderer.screenToGrid(e.clientX, e.clientY);
      if (cell) {
        applyToolAt(cell.x, cell.y, selectedTool);
      }
    }
  };

  canvas.addEventListener('pointerup', finishPointer);
  canvas.addEventListener('pointercancel', finishPointer);

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      renderer.zoom = Math.max(0.5, Math.min(1.85, renderer.zoom * factor));
    },
    { passive: false }
  );

  // Keyboard controls (WASD/Arrows pan, T thermal, 1-7 tools, Space speed, +/- zoom)
  const keysHeld = new Set<string>();
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && screen === 'title') {
      startGame();
      return;
    }
    if (screen !== 'playing') return;

    const k = e.key.toLowerCase();
    keysHeld.add(k);

    if (k === 't') {
      toggleThermal();
    } else if (k === ' ') {
      e.preventDefault();
      cycleSpeed();
    } else if (k === '=' || k === '+') {
      renderer.zoom = Math.min(1.85, renderer.zoom * 1.15);
    } else if (k === '-' || k === '_') {
      renderer.zoom = Math.max(0.5, renderer.zoom / 1.15);
    } else {
      const match = TOOLS.find((t) => t.hotkey === k);
      if (match) selectTool(match.id);
    }
  });

  window.addEventListener('keyup', (e) => {
    keysHeld.delete(e.key.toLowerCase());
  });

  window.addEventListener('resize', () => {
    renderer.resize();
  });

  // Expose deterministic window.game handle for playtesting & inspection
  const syncHandleState = (): void => {
    if (!window.game) return;
    window.game.state.screen = screen;
    window.game.state.score = sim.metrics.walkability;
    window.game.state.lives = Math.max(0, 5 - sim.metrics.brownoutCount);
    window.game.state.player = { x: Math.round(renderer.camX), y: Math.round(renderer.camY) };
    window.game.state.thermalView = thermalView;
    window.game.state.selectedTool = selectedTool;
    window.game.state.speed = speed;
    window.game.state.heatSpikeActive = sim.heatSpikeActive;
    window.game.state.boomActive = sim.boomActive;
    window.game.state.victoryAchieved = sim.victoryAchieved;
    window.game.state.metrics = { ...sim.metrics };
  };

  window.game = {
    state: {
      screen,
      score: sim.metrics.walkability,
      lives: 5,
      player: { x: 0, y: 0 },
      thermalView,
      selectedTool,
      speed,
      heatSpikeActive: false,
      boomActive: false,
      victoryAchieved: false,
      metrics: { ...sim.metrics },
    },
    sim(seconds: number) {
      const stepDt = 0.05;
      let remaining = Math.max(0, seconds);
      while (remaining > 0) {
        const dt = Math.min(stepDt, remaining);
        sim.step(dt);
        remaining -= dt;
      }
      sim.recalculateMetrics();
      ui.updateMetrics(sim);
      syncHandleState();
    },
    pause() {
      speed = 0;
      ui.setSpeed(0);
      syncHandleState();
    },
    resume() {
      speed = 1;
      ui.setSpeed(1);
      syncHandleState();
    },
    start: startGame,
    toggleThermal,
    selectTool,
    applyToolAt,
    triggerHeatSpike() {
      sim.triggerHeatSpike();
      ui.updateMetrics(sim);
      syncHandleState();
    },
    useSubsidy() {
      const ok = sim.useEmergencySubsidy();
      ui.updateMetrics(sim);
      syncHandleState();
      return ok;
    },
    reset: resetCity,
  };

  // Main animation loop
  let lastTs = performance.now();
  let uiSyncAccum = 0;

  const frame = (ts: number): void => {
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    // Smooth keyboard camera pan
    const panSpeed = 380 / renderer.zoom;
    if (keysHeld.has('w') || keysHeld.has('arrowup')) renderer.camY -= panSpeed * rawDt;
    if (keysHeld.has('s') || keysHeld.has('arrowdown')) renderer.camY += panSpeed * rawDt;
    if (keysHeld.has('a') || keysHeld.has('arrowleft')) renderer.camX -= panSpeed * rawDt;
    if (keysHeld.has('d') || keysHeld.has('arrowright')) renderer.camX += panSpeed * rawDt;

    // Step simulation (runs gently behind title screen too for live animated city!)
    const effectiveSpeed = screen === 'title' ? 0.45 : speed;
    if (effectiveSpeed > 0) {
      sim.step(rawDt * effectiveSpeed);
    }

    renderer.render(sim, thermalView, rawDt);

    uiSyncAccum += rawDt;
    if (uiSyncAccum >= 0.25) {
      uiSyncAccum = 0;
      ui.updateMetrics(sim);
      syncHandleState();
    }

    requestAnimationFrame(frame);
  };

  requestAnimationFrame(frame);
}

bootstrap();
