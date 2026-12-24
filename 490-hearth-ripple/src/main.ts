import Phaser from 'phaser';
import { BarrierType, DiffusionType, HiddenTradeRoute, PredictionResult, SaveState } from './types';
import { SCENARIOS, getScenarioById } from './data/scenarios';
import { MapScene } from './scenes/MapScene';
import { GameAudio } from './systems/audio';
import { DEFAULT_SAVE, bindAutoSave, hydrateProgress, persistProgress } from './systems/storage';
import { HudController } from './ui/HudController';

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback serif
    }
  }

  const audio = new GameAudio();
  void audio.preload();

  let save: SaveState = structuredClone(DEFAULT_SAVE);
  try {
    save = await hydrateProgress();
  } catch {
    save = structuredClone(DEFAULT_SAVE);
  }

  let screen: 'title' | 'playing' | 'gameover' = 'title';
  let activeScenario = getScenarioById(save.activeScenarioId);
  let observationStartMs = performance.now();

  const mapScene = new MapScene();
  let hud!: HudController;

  const selectScenario = (id: string): boolean => {
    if (!save.unlockedIds.includes(id)) return false;
    activeScenario = getScenarioById(id);
    save.activeScenarioId = activeScenario.id;
    observationStartMs = performance.now();
    mapScene.setRevealedRoutes(save.revealedRouteIds);
    mapScene.loadScenario(activeScenario.id, true);
    hud.syncState(save, activeScenario);
    hud.setPlayButtonState(true);
    void persistProgress(save);
    return true;
  };

  const unlockScenario = (id: string): boolean => {
    const target = getScenarioById(id);
    if (save.unlockedIds.includes(target.id)) return true;
    if (save.researchPoints < target.unlockCost) return false;

    save.researchPoints -= target.unlockCost;
    save.unlockedIds.push(target.id);
    audio.playUnlock();
    hud.showToast(`Unlocked: ${target.title}!`);
    selectScenario(target.id);
    return true;
  };

  const submitPrediction = (
    mechanism: DiffusionType,
    barrier: BarrierType
  ): PredictionResult | null => {
    const mechOk = mechanism === activeScenario.mechanism;
    const barOk = barrier === activeScenario.barrier;
    const fullyCorrect = mechOk && barOk;

    let pointsAwarded = 0;
    let speedBonus = 0;
    let streakMultiplier = 1;
    let revealedRoute: HiddenTradeRoute | null = null;

    const elapsedSec = (performance.now() - observationStartMs) / 1000;
    const alreadySolved = save.solvedIds.includes(activeScenario.id);

    if (fullyCorrect) {
      save.streak += 1;
      save.bestStreak = Math.max(save.bestStreak, save.streak);
      streakMultiplier = Math.min(2.5, 1 + (save.streak - 1) * 0.5);
      speedBonus = elapsedSec < 18 ? 45 : elapsedSec < 32 ? 25 : 10;
      const basePoints = alreadySolved ? 40 : 100;
      pointsAwarded = Math.round((basePoints + speedBonus) * streakMultiplier);
      save.researchPoints += pointsAwarded;
      save.highScore = Math.max(save.highScore, save.researchPoints);

      if (!alreadySolved) {
        save.solvedIds.push(activeScenario.id);
      }
      if (!save.revealedRouteIds.includes(activeScenario.id)) {
        save.revealedRouteIds.push(activeScenario.id);
        revealedRoute = activeScenario.hiddenRoute;
        mapScene.setRevealedRoutes(save.revealedRouteIds);
      }
      audio.playCorrect();
    } else {
      save.streak = 0;
      if (mechOk || barOk) {
        pointsAwarded = alreadySolved ? 10 : 25;
        save.researchPoints += pointsAwarded;
        save.highScore = Math.max(save.highScore, save.researchPoints);
      }
      audio.playWrong();
    }

    const newlyAffordableIds = SCENARIOS.filter(
      (s) => !save.unlockedIds.includes(s.id) && save.researchPoints >= s.unlockCost
    ).map((s) => s.id);

    hud.syncState(save, activeScenario);
    void persistProgress(save);

    return {
      scenarioId: activeScenario.id,
      mechanismCorrect: mechOk,
      barrierCorrect: barOk,
      fullyCorrect,
      pointsAwarded,
      speedBonus,
      streakMultiplier,
      streak: save.streak,
      revealedRoute,
      newlyAffordableIds,
    };
  };

  hud = new HudController(audio, {
    onStartGame: () => {
      screen = 'playing';
      hud.hideTitle();
      observationStartMs = performance.now();
      mapScene.setRevealedRoutes(save.revealedRouteIds);
      mapScene.setTitleMode(false);
      hud.syncState(save, activeScenario);
      hud.setPlayButtonState(true);
    },
    onSelectScenario: (id) => {
      selectScenario(id);
    },
    onUnlockScenario: (id) => unlockScenario(id),
    onSubmitPrediction: (m, b) => submitPrediction(m, b),
    onTogglePlay: () => {
      const next = !mapScene.isPlaying();
      if (next && mapScene.getWaveProgress() >= 0.99) {
        mapScene.replayWave();
        return true;
      }
      mapScene.setPlaying(next);
      return next;
    },
    onReplay: () => {
      mapScene.replayWave();
    },
    onToggleSpeed: () => {
      const next: 1 | 2 = mapScene.getSpeed() === 1 ? 2 : 1;
      mapScene.setSpeed(next);
      return next;
    },
    onZoomIn: () => mapScene.zoomBy(1.22),
    onZoomOut: () => mapScene.zoomBy(0.82),
    onZoomReset: () => mapScene.focusScenarioCamera(true),
  });

  mapScene.configure(audio, {
    onReady: () => {
      mapScene.setRevealedRoutes(save.revealedRouteIds);
      mapScene.loadScenario(activeScenario.id, false);
      hud.syncState(save, activeScenario);
      hud.setSceneReady();
    },
    onWaveUpdate: (progress, year, phaseLabel) => {
      hud.updateWaveBar(progress, year, phaseLabel);
      if (progress >= 1) {
        hud.setPlayButtonState(false);
      }
    },
    onTooltip: (tip) => {
      hud.showTooltip(tip);
    },
    onBarrierTwist: (msg) => {
      hud.showToast(msg);
    },
  });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#233338',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [mapScene],
  };

  const phaserGame = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
  });

  // Register periodic / tab-close auto-save
  bindAutoSave(() => ({ ...save }));

  // Expose deterministic window.game handle for playtesting & debugging
  window.game = {
    get state() {
      return {
        screen,
        score: save.researchPoints,
        lives: 3,
        researchPoints: save.researchPoints,
        streak: save.streak,
        scenarioId: activeScenario.id,
        waveProgress: Number(mapScene.getWaveProgress().toFixed(3)),
        playing: mapScene.isPlaying(),
        speed: mapScene.getSpeed(),
        solvedCount: save.solvedIds.length,
        unlockedCount: save.unlockedIds.length,
        player: mapScene.getCameraSnapshot(),
      };
    },
    sim(seconds: number) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 0) {
        const dt = Math.min(step, remaining);
        mapScene.stepWave(dt);
        remaining -= dt;
      }
    },
    pause() {
      mapScene.setPlaying(false);
      hud.setPlayButtonState(false);
    },
    resume() {
      mapScene.setPlaying(true);
      hud.setPlayButtonState(true);
    },
    selectScenario,
    submitPrediction,
  };
}

void bootstrap();
