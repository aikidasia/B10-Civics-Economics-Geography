import {
  ActiveLobbyEvent,
  BlocTag,
  ClauseGroup,
  GameScreen,
  Outcome,
  Phase,
  SealStampBanner,
  SimEvent,
  StateEntity,
} from '../types';
import { STATE_SEEDS } from '../data/states';
import { createInitialClauses, LOBBY_EVENT_TEMPLATES } from '../data/amendment';

export const HOUSE_THRESHOLD = 290;
export const HOUSE_TOTAL = 435;
export const SENATE_THRESHOLD = 67;
export const SENATE_TOTAL = 100;
export const RATIFY_THRESHOLD = 38;
export const STATES_TOTAL = 50;
export const TOTAL_MONTHS = 84; // 7-year Article V sunset deadline

export const COST_LOBBY_BLOC = 22;
export const COST_LOBBY_STATE = 14;
export const COST_COUNTER = 25;
export const COST_COMPROMISE = 28;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export class ArticleVSimulation {
  screen: GameScreen = 'title';
  phase: Phase = 'congress';
  outcome: Outcome = 'none';
  paused = false;
  speedMultiplier: 1 | 2 = 1;

  monthsRemaining = TOTAL_MONTHS;
  capital = 62;
  maxCapital = 100;
  score = 0;

  houseVotes = 0;
  senateVotes = 0;
  ratifiedCount = 0;
  congressFinalHouse = 0;
  congressFinalSenate = 0;

  states: StateEntity[] = [];
  clauses: ClauseGroup[] = [];
  blocBonus: Record<BlocTag, number> = { rural: 0, urban: 0, large: 0, small: 0 };
  nationalBonus = 0;

  selectedStateCode: string | null = null;
  hoveredStateCode: string | null = null;
  activeLobby: ActiveLobbyEvent | null = null;
  sealBanner: SealStampBanner | null = null;

  private lobbyCooldown = 11;
  private lobbyCounter = 0;
  private listeners: Array<(ev: SimEvent) => void> = [];

  constructor() {
    this.reset('title');
  }

  onEvent(cb: (ev: SimEvent) => void): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((fn) => fn !== cb);
    };
  }

  private emit(ev: SimEvent): void {
    for (const cb of this.listeners) cb(ev);
  }

  reset(nextScreen: GameScreen = 'playing'): void {
    this.screen = nextScreen;
    this.phase = 'congress';
    this.outcome = 'none';
    this.paused = false;
    this.speedMultiplier = 1;
    this.monthsRemaining = TOTAL_MONTHS;
    this.capital = 62;
    this.score = 0;
    this.ratifiedCount = 0;
    this.congressFinalHouse = 0;
    this.congressFinalSenate = 0;
    this.blocBonus = { rural: 0, urban: 0, large: 0, small: 0 };
    this.nationalBonus = 0;
    this.clauses = createInitialClauses();
    this.activeLobby = null;
    this.sealBanner = null;
    this.lobbyCooldown = 11;
    this.lobbyCounter = 0;
    this.selectedStateCode = 'PA';

    this.states = STATE_SEEDS.map((seed) => ({
      ...seed,
      support: seed.baseSupport,
      targetSupport: seed.baseSupport,
      directBonus: 0,
      status: 'uncommitted',
      ratifyProgress: 0,
      flipAnim: 0,
      glowTimer: 0,
      pulseTimer: 0,
    }));

    this.recomputeTargets();
    for (const st of this.states) {
      st.support = st.targetSupport;
      this.updateStateStatus(st);
    }
    this.recomputeCounts();
  }

  startGame(): void {
    this.reset('playing');
  }

  getBlocDeltasFromClauses(): Record<BlocTag, number> {
    const totals: Record<BlocTag, number> = { rural: 0, urban: 0, large: 0, small: 0 };
    for (const group of this.clauses) {
      const opt = group.options[group.selectedIndex];
      totals.rural += opt.deltas.rural;
      totals.urban += opt.deltas.urban;
      totals.large += opt.deltas.large;
      totals.small += opt.deltas.small;
    }
    return totals;
  }

  getBlocAverageSupport(): Record<BlocTag, number> {
    const sums: Record<BlocTag, number> = { rural: 0, urban: 0, large: 0, small: 0 };
    const counts: Record<BlocTag, number> = { rural: 0, urban: 0, large: 0, small: 0 };
    for (const st of this.states) {
      sums[st.urbanRural] += st.support;
      counts[st.urbanRural] += 1;
      sums[st.sizeBloc] += st.support;
      counts[st.sizeBloc] += 1;
    }
    return {
      rural: Math.round(sums.rural / Math.max(1, counts.rural)),
      urban: Math.round(sums.urban / Math.max(1, counts.urban)),
      large: Math.round(sums.large / Math.max(1, counts.large)),
      small: Math.round(sums.small / Math.max(1, counts.small)),
    };
  }

  isStateThreatened(st: StateEntity): boolean {
    if (!this.activeLobby || st.status === 'ratified') return false;
    return st.urbanRural === this.activeLobby.affectedBloc || st.sizeBloc === this.activeLobby.affectedBloc;
  }

  private recomputeTargets(): void {
    const clauseDeltas = this.getBlocDeltasFromClauses();
    for (const st of this.states) {
      if (st.status === 'ratified') {
        st.targetSupport = Math.max(st.support, 86);
        continue;
      }
      const urDelta = clauseDeltas[st.urbanRural] + this.blocBonus[st.urbanRural];
      const szDelta = clauseDeltas[st.sizeBloc] + this.blocBonus[st.sizeBloc];
      const lobbyPenalty = this.isStateThreatened(st) && this.activeLobby ? this.activeLobby.penalty : 0;
      st.targetSupport = clamp(
        st.baseSupport + urDelta * 0.72 + szDelta * 0.72 + this.nationalBonus + st.directBonus - lobbyPenalty,
        14,
        96,
      );
    }
  }

  private updateStateStatus(st: StateEntity): void {
    if (st.status === 'ratified') return;
    if (st.support >= 58) {
      st.status = 'leaning';
    } else if (st.support >= 44) {
      st.status = 'uncommitted';
    } else {
      st.status = 'opposed';
    }
  }

  private recomputeCounts(): void {
    let house = 0;
    let senate = 0;
    let ratified = 0;
    for (const st of this.states) {
      if (st.status === 'ratified') {
        ratified++;
        house += st.houseSeats;
        senate += 2;
      } else {
        const houseRatio = clamp((st.support - 23) / 60, 0, 1);
        house += Math.round(st.houseSeats * houseRatio);
        if (st.support >= 65) {
          senate += 2;
        } else if (st.support >= 47) {
          senate += 1;
        }
      }
    }
    if (this.phase === 'congress') {
      this.houseVotes = clamp(house, 0, HOUSE_TOTAL);
      this.senateVotes = clamp(senate, 0, SENATE_TOTAL);
    } else {
      this.houseVotes = this.congressFinalHouse;
      this.senateVotes = this.congressFinalSenate;
    }
    this.ratifiedCount = ratified;
  }

  selectClause(clauseId: string, optionIndex: 0 | 1): boolean {
    if (this.screen !== 'playing') return false;
    const group = this.clauses.find((c) => c.id === clauseId);
    if (!group || group.selectedIndex === optionIndex) return false;
    group.selectedIndex = optionIndex;

    // If the active special interest lobby opposed the previous stance, revising appeases them!
    if (
      this.activeLobby &&
      this.activeLobby.targetClauseId === clauseId &&
      this.activeLobby.targetOptionIndex !== optionIndex
    ) {
      const title = this.activeLobby.title;
      this.activeLobby = null;
      this.lobbyCooldown = 16;
      this.emit({
        type: 'lobby-resolved',
        message: `${title} withdrew after clause revision!`,
      });
    }

    this.recomputeTargets();
    return true;
  }

  lobbyBloc(bloc: BlocTag): boolean {
    if (this.screen !== 'playing' || this.capital < COST_LOBBY_BLOC) return false;
    this.capital -= COST_LOBBY_BLOC;
    this.blocBonus[bloc] = clamp(this.blocBonus[bloc] + 9.5, -10, 26);
    for (const st of this.states) {
      if (st.urbanRural === bloc || st.sizeBloc === bloc) {
        st.pulseTimer = 0.65;
      }
    }
    this.recomputeTargets();
    this.emit({
      type: 'action-feedback',
      message: `Lobbied ${bloc.toUpperCase()} bloc (+9 support)`,
    });
    return true;
  }

  lobbyState(code: string): boolean {
    if (this.screen !== 'playing' || this.capital < COST_LOBBY_STATE) return false;
    const st = this.states.find((s) => s.code === code);
    if (!st || st.status === 'ratified') return false;
    this.capital -= COST_LOBBY_STATE;
    st.directBonus = clamp(st.directBonus + 16, 0, 36);
    st.pulseTimer = 0.9;
    this.recomputeTargets();
    this.emit({
      type: 'action-feedback',
      stateCode: st.code,
      message: `Lobbied ${st.name} legislature (+16)`,
    });
    return true;
  }

  counterCampaign(): boolean {
    if (this.screen !== 'playing' || this.capital < COST_COUNTER) return false;
    this.capital -= COST_COUNTER;
    if (this.activeLobby) {
      const title = this.activeLobby.title;
      const bloc = this.activeLobby.affectedBloc;
      this.activeLobby = null;
      this.lobbyCooldown = 18;
      this.blocBonus[bloc] = clamp(this.blocBonus[bloc] + 4, -10, 26);
      this.nationalBonus = clamp(this.nationalBonus + 2.5, 0, 14);
      this.emit({
        type: 'lobby-resolved',
        message: `Counter-campaign defeated ${title}!`,
      });
    } else {
      this.nationalBonus = clamp(this.nationalBonus + 4, 0, 14);
      this.emit({
        type: 'action-feedback',
        message: 'Public campaign lifted national support (+4)',
      });
    }
    for (const st of this.states) {
      if (st.status !== 'ratified') st.pulseTimer = 0.6;
    }
    this.recomputeTargets();
    return true;
  }

  compromise(): boolean {
    if (this.screen !== 'playing' || this.capital < COST_COMPROMISE) return false;
    this.capital -= COST_COMPROMISE;
    if (this.activeLobby) {
      const title = this.activeLobby.title;
      const bloc = this.activeLobby.affectedBloc;
      this.activeLobby = null;
      this.lobbyCooldown = 20;
      this.blocBonus[bloc] = clamp(this.blocBonus[bloc] + 7.5, -10, 26);
      this.emit({
        type: 'lobby-resolved',
        message: `Compromise reached with ${title} (+7 ${bloc})`,
      });
    } else {
      this.blocBonus.rural = clamp(this.blocBonus.rural + 4.5, -10, 26);
      this.blocBonus.urban = clamp(this.blocBonus.urban + 4.5, -10, 26);
      this.blocBonus.large = clamp(this.blocBonus.large + 4.5, -10, 26);
      this.blocBonus.small = clamp(this.blocBonus.small + 4.5, -10, 26);
      this.emit({
        type: 'action-feedback',
        message: 'Bipartisan summit boosted all 4 blocs!',
      });
    }
    for (const st of this.states) {
      if (st.status !== 'ratified') st.pulseTimer = 0.7;
    }
    this.recomputeTargets();
    return true;
  }

  private spawnSpecialInterestLobby(): void {
    // Prefer a template that opposes one of the player's currently selected clauses
    const matching = LOBBY_EVENT_TEMPLATES.filter((tpl) => {
      const clause = this.clauses.find((c) => c.id === tpl.targetClauseId);
      return clause && clause.selectedIndex === tpl.targetOptionIndex;
    });
    const pool = matching.length > 0 ? matching : LOBBY_EVENT_TEMPLATES;
    const picked = pool[this.lobbyCounter % pool.length];
    this.lobbyCounter++;
    this.activeLobby = {
      ...picked,
      remainingSec: picked.durationSec,
    };
    this.recomputeTargets();
    this.emit({
      type: 'lobby-spawned',
      message: `${picked.title} opposes your amendment!`,
    });
  }

  step(rawDt: number): void {
    const dt = Math.min(rawDt, 0.1);

    // Advance seal banner even if paused/gameover so stamps finish cleanly
    if (this.sealBanner) {
      this.sealBanner.elapsed += dt;
      if (this.sealBanner.elapsed >= this.sealBanner.duration) {
        this.sealBanner = null;
      }
    }

    // Advance tile flip/glow animations
    for (const st of this.states) {
      if (st.status === 'ratified' && st.flipAnim < 1) {
        st.flipAnim = Math.min(1, st.flipAnim + dt * 2.1);
      }
      if (st.glowTimer > 0) st.glowTimer = Math.max(0, st.glowTimer - dt);
      if (st.pulseTimer > 0) st.pulseTimer = Math.max(0, st.pulseTimer - dt);
    }

    if (this.screen !== 'playing' || this.paused) return;

    const simDt = dt * this.speedMultiplier;

    // 1. Sunset clock (0.48 months/sec -> ~175s total at 1x)
    this.monthsRemaining = Math.max(0, this.monthsRemaining - simDt * 0.48);

    // 2. Campaign capital regeneration
    this.capital = Math.min(this.maxCapital, this.capital + simDt * 5.8);

    // 3. Gentle decay of temporary bloc bonuses so ongoing strategy matters
    const decay = simDt * 0.14;
    this.blocBonus.rural = Math.max(0, this.blocBonus.rural - decay);
    this.blocBonus.urban = Math.max(0, this.blocBonus.urban - decay);
    this.blocBonus.large = Math.max(0, this.blocBonus.large - decay);
    this.blocBonus.small = Math.max(0, this.blocBonus.small - decay);

    // 4. Special Interest Lobby lifecycle
    if (this.activeLobby) {
      this.activeLobby.remainingSec -= simDt;
      if (this.activeLobby.remainingSec <= 0) {
        this.activeLobby = null;
        this.lobbyCooldown = 16;
      }
    } else {
      this.lobbyCooldown -= simDt;
      if (this.lobbyCooldown <= 0) {
        this.spawnSpecialInterestLobby();
      }
    }

    this.recomputeTargets();

    // 5. Smoothly move state support toward target
    const lerpRate = Math.min(1, simDt * 1.9);
    for (const st of this.states) {
      st.support += (st.targetSupport - st.support) * lerpRate;
      this.updateStateStatus(st);

      // Phase 2: States >= 67% support ratify in smooth waves
      if (this.phase === 'ratification' && st.status !== 'ratified') {
        if (st.support >= 67) {
          const speed = 0.14 + (st.support - 67) * 0.018;
          st.ratifyProgress = Math.min(1, st.ratifyProgress + simDt * speed);
          if (st.ratifyProgress >= 1) {
            st.status = 'ratified';
            st.flipAnim = 0.01;
            st.glowTimer = 2.6;
            this.score += 35;
            this.emit({
              type: 'state-ratified',
              stateCode: st.code,
              message: `${st.name} ratified!`,
            });
          }
        } else {
          st.ratifyProgress = Math.max(0, st.ratifyProgress - simDt * 0.12);
        }
      }
    }

    this.recomputeCounts();

    // 6. Phase 1 -> Phase 2 Transition (2/3 House AND 2/3 Senate)
    if (
      this.phase === 'congress' &&
      this.houseVotes >= HOUSE_THRESHOLD &&
      this.senateVotes >= SENATE_THRESHOLD
    ) {
      this.phase = 'ratification';
      this.congressFinalHouse = this.houseVotes;
      this.congressFinalSenate = this.senateVotes;
      this.capital = Math.min(this.maxCapital, this.capital + 22);
      this.score += 400;
      this.sealBanner = {
        kind: 'congress',
        title: 'PASSED CONGRESS · 2/3 SUPERMAJORITY',
        subtitle: `House ${this.congressFinalHouse}/435 · Senate ${this.congressFinalSenate}/100 — Sent to the 50 States!`,
        elapsed: 0,
        duration: 2.8,
      };
      this.emit({ type: 'congress-passed' });
    }

    // 7. Victory check (38 / 50 States Ratified)
    if (this.phase === 'ratification' && this.ratifiedCount >= RATIFY_THRESHOLD) {
      this.screen = 'gameover';
      this.outcome = 'ratified';
      this.score += Math.round(this.monthsRemaining * 18) + 500;
      this.sealBanner = {
        kind: 'victory',
        title: '28TH AMENDMENT RATIFIED',
        subtitle: `${this.ratifiedCount}/50 States Ratified — Inscribed in the Constitution!`,
        elapsed: 0,
        duration: 3.2,
      };
      this.emit({ type: 'victory' });
      return;
    }

    // 8. Sunset Deadline Defeat check (even 37/50 sends it to the Archive!)
    if (this.monthsRemaining <= 0) {
      this.screen = 'gameover';
      this.outcome = 'archived';
      this.sealBanner = {
        kind: 'archive',
        title: 'PROPOSAL ARCHIVED',
        subtitle:
          this.phase === 'congress'
            ? `Expired in Congress (${this.houseVotes}/290 H · ${this.senateVotes}/67 S)`
            : `Fell short at ${this.ratifiedCount}/38 States when the sunset deadline hit.`,
        elapsed: 0,
        duration: 3.2,
      };
      this.emit({ type: 'archived' });
    }
  }
}
