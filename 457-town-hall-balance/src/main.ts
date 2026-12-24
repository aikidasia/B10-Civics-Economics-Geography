import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { civicAudio } from './audio';
import { CityScene } from './scenes/CityScene';
import {
  advanceFiscalYear,
  computeMetrics,
  createInitialState,
  getResidentBubbleForChange,
  resolveEmergencyChoice,
} from './simulation';
import { DepartmentId, PolicyId, SimState } from './types';
import { HudController } from './ui/HudController';

const SAVE_BEST_KEY = 'town_hall_best_score';

let state: SimState = createInitialState(0);
let cityScene: CityScene;
let hud: HudController;
let phaserGame: Phaser.Game;
let lastBubbleAt = 0;

function syncAll(): void {
  const metrics = computeMetrics(state);
  hud.render(state, metrics);
  cityScene?.syncState(state, metrics);
  syncWindowGameHandle(metrics);
}

function syncWindowGameHandle(metrics = computeMetrics(state)): void {
  if (!window.game) return;
  window.game.state.screen = state.screen;
  window.game.state.score = state.score;
  window.game.state.lives = state.approval >= 20 ? Math.max(1, Math.ceil(state.approval / 25)) : 0;
  window.game.state.year = state.year;
  window.game.state.approval = state.approval;
  window.game.state.population = state.population;
  window.game.state.reserves = state.reserves;
  window.game.state.isBalanced = metrics.isBalanced;
}

function maybeEmitResidentBubble(kind: 'property' | 'sales' | DepartmentId): void {
  const now = performance.now();
  if (now - lastBubbleAt < 650) return;
  lastBubbleAt = now;
  const metrics = computeMetrics(state);
  const reaction = getResidentBubbleForChange(kind, state, metrics);
  cityScene?.showResidentBubble(reaction.target, reaction.text, reaction.tone);
  civicAudio.play('bubble');
}

function handleStartGame(): void {
  void civicAudio.initAndUnlock();
  civicAudio.play('lock_budget', 1.1);
  state.screen = 'playing';
  syncAll();
  cityScene?.showResidentBubble(
    'townHall',
    'Welcome, Mayor! Balance Spending <= Revenue for Year 1!',
    'good'
  );
}

function handleChangeTax(kind: 'property' | 'sales', value: number): void {
  if (state.screen !== 'playing') return;
  void civicAudio.initAndUnlock();
  if (kind === 'property') {
    state.propertyTaxRate = Math.max(0.5, Math.min(3.0, Math.round(value * 10) / 10));
  } else {
    state.salesTaxRate = Math.max(0.0, Math.min(10.0, Math.round(value * 2) / 2));
  }
  civicAudio.play('dial');
  syncAll();
  maybeEmitResidentBubble(kind);
}

function handleChangeAllocation(dept: DepartmentId, value: number): void {
  if (state.screen !== 'playing') return;
  void civicAudio.initAndUnlock();
  state.allocations[dept] = Math.max(1.0, Math.round(value * 2) / 2);
  state.selectedDept = dept;
  civicAudio.play('dial');
  syncAll();
  maybeEmitResidentBubble(dept);
}

function handleTogglePolicy(policyId: PolicyId): void {
  if (state.screen !== 'playing' || !state.unlockedPolicies[policyId]) return;
  void civicAudio.initAndUnlock();
  state.activePolicies[policyId] = !state.activePolicies[policyId];
  civicAudio.play(state.activePolicies[policyId] ? 'unlock' : 'dial');
  syncAll();
  cityScene?.showResidentBubble(
    'townHall',
    state.activePolicies[policyId] ? 'Council policy enacted!' : 'Council policy repealed.',
    'good'
  );
}

function handleLockBudget(): boolean {
  if (state.screen !== 'playing') return false;
  void civicAudio.initAndUnlock();
  const metrics = computeMetrics(state);
  if (!metrics.isBalanced) {
    civicAudio.play('warning');
    cityScene?.showResidentBubble('townHall', 'Deficit blocked! Spending must be <= Revenue!', 'bad');
    return false;
  }

  const { report } = advanceFiscalYear(state);
  void saveState(SAVE_BEST_KEY, state.bestScore);

  if (report.pipeBurstOccurred) {
    civicAudio.play('crisis');
    cityScene?.showResidentBubble('waterPipes', 'Water main burst! Flooding on Main Street!', 'bad');
  } else if (state.winterSeverity === 'severe') {
    civicAudio.play('winter');
    cityScene?.celebrateYear();
  } else {
    civicAudio.play('lock_budget');
    cityScene?.celebrateYear();
  }

  if (report.newPoliciesUnlocked.length > 0) {
    civicAudio.play('unlock');
  }

  syncAll();
  return true;
}

function handleContinueFromReport(): void {
  void civicAudio.initAndUnlock();
  if (state.pendingEmergency) {
    state.screen = 'emergency';
    civicAudio.play('crisis');
  } else {
    state.screen = 'playing';
    civicAudio.play('dial');
    if (state.winterSeverity === 'severe') {
      cityScene?.showResidentBubble('townHall', 'Heavy Blizzard forecast this year—plan ahead!', 'warn');
    }
  }
  syncAll();
}

function handleEmergencyChoice(choice: 'reserves' | 'bond' | 'cuts'): void {
  void civicAudio.initAndUnlock();
  const outcome = resolveEmergencyChoice(state, choice);
  civicAudio.play(choice === 'reserves' ? 'lock_budget' : 'warning');
  syncAll();
  if (outcome) {
    cityScene?.showResidentBubble('townHall', outcome, choice === 'reserves' ? 'good' : 'warn');
  }
}

function handleContinueEndless(): void {
  state.endlessMode = true;
  state.screen = 'playing';
  civicAudio.play('unlock');
  syncAll();
}

function handleRestart(): void {
  const best = state.bestScore;
  state = createInitialState(best);
  state.screen = 'playing';
  civicAudio.play('lock_budget', 1.05);
  syncAll();
}

async function boot(): Promise<void> {
  // Wait for local OFL fonts so Canvas text uses Lilita One & Varela Round
  try {
    await document.fonts.ready;
  } catch {
    // Fallback gracefully
  }

  const savedBest = await loadState<number>(SAVE_BEST_KEY, 0);
  state = createInitialState(Number.isFinite(savedBest) ? savedBest : 0);

  hud = new HudController({
    onStartGame: handleStartGame,
    onChangeTax: handleChangeTax,
    onChangeAllocation: handleChangeAllocation,
    onTogglePolicy: handleTogglePolicy,
    onLockBudget: handleLockBudget,
    onEmergencyChoice: handleEmergencyChoice,
    onContinueFromReport: handleContinueFromReport,
    onContinueEndless: handleContinueEndless,
    onRestart: handleRestart,
    onToggleMute: () => civicAudio.toggleMute(),
    onSelectDept: (dept) => {
      state.selectedDept = dept;
      syncAll();
    },
  });
  hud.setMutedIcon(civicAudio.isMuted());

  cityScene = new CityScene();
  cityScene.setSelectCallback((deptId) => {
    void civicAudio.initAndUnlock();
    state.selectedDept = deptId;
    civicAudio.play('dial', 1.15);
    syncAll();
    const metrics = computeMetrics(state);
    const bubble = getResidentBubbleForChange(deptId, state, metrics);
    cityScene.showResidentBubble(bubble.target, bubble.text, bubble.tone);
  });

  const container = document.getElementById('game-container')!;
  phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#5ca949',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [cityScene],
  });

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
  });

  // Register platform auto-save for best score
  registerAutoSave(() => ({ [SAVE_BEST_KEY]: state.bestScore }), { intervalMs: 15000 });

  // Expose deterministic window.game handle for automated playtests
  window.game = {
    state: {
      screen: state.screen,
      score: state.score,
      lives: 3,
      year: state.year,
      approval: state.approval,
      population: state.population,
      reserves: state.reserves,
      isBalanced: true,
      player: { x: 960, y: 270 },
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        cityScene?.stepSimulation(dt);
      }
      syncAll();
    },
    pause() {
      phaserGame?.scene.pause('CityScene');
    },
    resume() {
      phaserGame?.scene.resume('CityScene');
    },
    startGame: handleStartGame,
    lockBudget: handleLockBudget,
    setTax: handleChangeTax,
    setAllocation: handleChangeAllocation,
  };

  syncAll();
}

void boot();
