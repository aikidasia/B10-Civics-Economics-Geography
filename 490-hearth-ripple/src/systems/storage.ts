import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { SaveState } from '../types';
import { SCENARIOS } from '../data/scenarios';

const SAVE_KEY = 'hearth_ripple_progress_v1';
const HIGH_SCORE_KEY = 'high_score';

export const DEFAULT_SAVE: SaveState = {
  schemaVersion: 1,
  researchPoints: 0,
  highScore: 0,
  streak: 0,
  bestStreak: 0,
  unlockedIds: ['coffeehouses', 'writing_scripts'],
  solvedIds: [],
  revealedRouteIds: [],
  activeScenarioId: 'coffeehouses',
};

const VALID_SCENARIO_IDS = new Set(SCENARIOS.map((s) => s.id));

export async function hydrateProgress(): Promise<SaveState> {
  const raw = await loadState<Partial<SaveState>>(SAVE_KEY, DEFAULT_SAVE);
  const validUnlocked = Array.isArray(raw?.unlockedIds)
    ? raw.unlockedIds.filter((id): id is string => typeof id === 'string' && VALID_SCENARIO_IDS.has(id))
    : [...DEFAULT_SAVE.unlockedIds];

  // Always guarantee the 2 starter scenarios remain unlocked
  for (const starter of DEFAULT_SAVE.unlockedIds) {
    if (!validUnlocked.includes(starter)) validUnlocked.push(starter);
  }

  const validSolved = Array.isArray(raw?.solvedIds)
    ? raw.solvedIds.filter((id): id is string => typeof id === 'string' && VALID_SCENARIO_IDS.has(id))
    : [];

  const validRoutes = Array.isArray(raw?.revealedRouteIds)
    ? raw.revealedRouteIds.filter((id): id is string => typeof id === 'string' && VALID_SCENARIO_IDS.has(id))
    : [];

  const activeScenarioId =
    typeof raw?.activeScenarioId === 'string' && validUnlocked.includes(raw.activeScenarioId)
      ? raw.activeScenarioId
      : DEFAULT_SAVE.activeScenarioId;

  const rp = Number.isFinite(raw?.researchPoints) ? Math.max(0, Number(raw!.researchPoints)) : 0;
  const highScore = Number.isFinite(raw?.highScore) ? Math.max(rp, Number(raw!.highScore)) : rp;
  const streak = Number.isFinite(raw?.streak) ? Math.max(0, Number(raw!.streak)) : 0;
  const bestStreak = Number.isFinite(raw?.bestStreak) ? Math.max(streak, Number(raw!.bestStreak)) : streak;

  return {
    schemaVersion: 1,
    researchPoints: rp,
    highScore,
    streak,
    bestStreak,
    unlockedIds: validUnlocked,
    solvedIds: validSolved,
    revealedRouteIds: validRoutes,
    activeScenarioId,
  };
}

export async function persistProgress(state: SaveState): Promise<void> {
  try {
    await saveState(SAVE_KEY, state);
    await saveState(HIGH_SCORE_KEY, state.highScore);
  } catch {
    // Non-fatal fallback handled internally by web-kit
  }
}

export function bindAutoSave(getSnapshot: () => SaveState): () => void {
  return registerAutoSave(
    () => {
      const snap = getSnapshot();
      return {
        [SAVE_KEY]: snap,
        [HIGH_SCORE_KEY]: snap.highScore,
      };
    },
    { intervalMs: 12000 }
  );
}
