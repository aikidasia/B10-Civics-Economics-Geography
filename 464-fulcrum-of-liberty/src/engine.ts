import EventEmitter from 'eventemitter3';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { CAMPAIGN_DAYS } from './data/campaign';
import type {
  ActiveSunset,
  CampaignResult,
  DayBriefing,
  DecisionRecord,
  DecisionType,
  DirectiveDef,
  GameState,
  LifetimeStats,
} from './types';

const STORAGE_KEY = 'fulcrum_lifetime_v1';
const DEFAULT_LIFETIME: LifetimeStats = {
  bestScore: 0,
  bestGrade: '—',
  campaignsWon: 0,
  campaignsPlayed: 0,
};

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, Math.round(v)));

export interface EngineEvents {
  'state-changed': (state: GameState) => void;
  stamped: (record: DecisionRecord) => void;
  'day-changed': (day: number) => void;
  'event-triggered': (kind: 'protest' | 'freeze' | 'warning' | 'sunset-expired', message: string) => void;
  'game-over': (result: CampaignResult) => void;
}

export class FulcrumEngine extends EventEmitter<EngineEvents> {
  public state: GameState;
  public lifetime: LifetimeStats = { ...DEFAULT_LIFETIME };

  constructor() {
    super();
    this.state = this.createInitialState('title');
  }

  public async loadLifetime(): Promise<LifetimeStats> {
    const raw = await loadState<LifetimeStats>(STORAGE_KEY, DEFAULT_LIFETIME);
    this.lifetime = {
      bestScore: Number.isFinite(raw?.bestScore) ? raw.bestScore : 0,
      bestGrade: typeof raw?.bestGrade === 'string' ? raw.bestGrade : '—',
      campaignsWon: Number.isFinite(raw?.campaignsWon) ? raw.campaignsWon : 0,
      campaignsPlayed: Number.isFinite(raw?.campaignsPlayed) ? raw.campaignsPlayed : 0,
    };
    this.emit('state-changed', this.state);
    return this.lifetime;
  }

  private createInitialState(screen: GameState['screen']): GameState {
    return {
      screen,
      day: 1,
      totalDays: CAMPAIGN_DAYS.length,
      response: 42,
      liberties: 85,
      baseline: 85,
      trust: 68,
      score: 0,
      lives: 3,
      player: {
        day: 1,
        sunsetsEnforced: 0,
        overreachesBlocked: 0,
        baselineDrops: 0,
      },
      protestTurns: 0,
      judicialFreezeTurns: 0,
      activeSunsets: [],
      dayDecisions: {},
      recentEvents: [],
      history: [],
      result: null,
      paused: false,
      elapsed: 0,
    };
  }

  public getCurrentBriefing(): DayBriefing {
    const idx = Math.max(0, Math.min(CAMPAIGN_DAYS.length - 1, this.state.day - 1));
    return CAMPAIGN_DAYS[idx];
  }

  public startGame(): void {
    this.state = this.createInitialState('playing');
    this.recomputeScore();
    this.emit('day-changed', this.state.day);
    this.emit('state-changed', this.state);
  }

  public isActionAllowed(directive: DirectiveDef, decision: DecisionType): boolean {
    if (this.state.screen !== 'playing') return false;
    if (this.state.dayDecisions[directive.id]) return false;
    if (this.state.judicialFreezeTurns > 0) {
      // Supreme Court Injunction freezes executive approvals for 3 turns.
      // Only narrow sunset-limited relief (on allowUnderFreeze directives) or VETO is permitted.
      if (decision === 'approve') return false;
      if (decision === 'sunset' && !directive.allowUnderFreeze) return false;
    }
    return true;
  }

  public allDayDirectivesResolved(): boolean {
    const briefing = this.getCurrentBriefing();
    return briefing.directives.every((d) => Boolean(this.state.dayDecisions[d.id]));
  }

  public decide(directiveId: string, decision: DecisionType): boolean {
    if (this.state.screen !== 'playing') return false;
    const briefing = this.getCurrentBriefing();
    const directive = briefing.directives.find((d) => d.id === directiveId);
    if (!directive) return false;
    if (!this.isActionAllowed(directive, decision)) return false;

    const outcome = directive.outcomes[decision];
    let respDelta = outcome.response;
    const libDelta = outcome.liberties;
    const baseDelta = outcome.baseline;
    const trustDelta = outcome.trust;

    // Disruptive Public Protest reduces positive Emergency Response gains by 35%
    if (this.state.protestTurns > 0 && respDelta > 0) {
      respDelta = Math.max(1, Math.round(respDelta * 0.65));
    }

    const prevLiberties = this.state.liberties;

    // Apply baseline shift first (permanent downward shift when sunset clauses are skipped or rights violated)
    if (baseDelta < 0) {
      this.state.baseline = clamp(this.state.baseline + baseDelta, 0, 100);
      this.state.player.baselineDrops += 1;
    }

    this.state.response = clamp(this.state.response + respDelta, 0, 100);
    // Civil Liberties can never exceed the Permanent Baseline
    this.state.liberties = clamp(this.state.liberties + libDelta, 0, this.state.baseline);
    this.state.trust = clamp(this.state.trust + trustDelta, 0, 100);

    if (decision === 'sunset') {
      this.state.player.sunsetsEnforced += 1;
      const restore = outcome.tempLibertyDip ?? 0;
      if (directive.sunsetTurns > 0) {
        this.state.activeSunsets.push({
          directiveId: directive.id,
          code: directive.code,
          shortTitle: directive.title.split(' ').slice(0, 2).join(' '),
          turnsRemaining: directive.sunsetTurns,
          restoreLiberties: restore,
        });
      }
    } else if (decision === 'veto' && directive.isOverreach) {
      this.state.player.overreachesBlocked += 1;
    }

    const record: DecisionRecord = {
      day: this.state.day,
      directiveId: directive.id,
      code: directive.code,
      title: directive.title,
      decision,
      appliedResponse: respDelta,
      appliedLiberties: libDelta,
      appliedBaseline: baseDelta,
      appliedTrust: trustDelta,
      note: outcome.summary,
    };

    this.state.dayDecisions[directive.id] = record;
    this.state.history.push(record);
    this.recomputeScore();

    this.emit('stamped', record);

    if (prevLiberties > 40 && this.state.liberties <= 40) {
      this.emit('event-triggered', 'warning', 'Civil Liberties dropped into the Warning Zone!');
    }

    // Immediate collapse check
    if (this.checkCollapse()) {
      return true;
    }

    this.emit('state-changed', this.state);
    return true;
  }

  public nextDay(): boolean {
    if (this.state.screen !== 'playing') return false;
    if (!this.allDayDirectivesResolved()) return false;

    const briefing = this.getCurrentBriefing();
    this.state.recentEvents = [];

    // 1. Tick active sunset clauses & restore temporary liberty dips
    const remainingSunsets: ActiveSunset[] = [];
    for (const s of this.state.activeSunsets) {
      const nextTurns = s.turnsRemaining - 1;
      if (nextTurns <= 0) {
        if (s.restoreLiberties > 0) {
          this.state.liberties = clamp(
            this.state.liberties + s.restoreLiberties,
            0,
            this.state.baseline,
          );
        }
        const msg = `SUNSET EXPIRED: ${s.code} lifted cleanly (+${s.restoreLiberties} Liberties restored).`;
        this.state.recentEvents.push(msg);
        this.emit('event-triggered', 'sunset-expired', msg);
      } else {
        remainingSunsets.push({ ...s, turnsRemaining: nextTurns });
      }
    }
    this.state.activeSunsets = remainingSunsets;

    // 2. Final day completion check (after Day 8 rulings)
    if (this.state.day >= this.state.totalDays) {
      this.finalizeCampaign();
      return true;
    }

    // 3. Apply ongoing crisis pressure (extra drag if Protest is active)
    const protestDrag = this.state.protestTurns > 0 ? 3 : 0;
    this.state.response = clamp(
      this.state.response - briefing.dailyPressure - protestDrag,
      0,
      100,
    );

    // 4. Decrement active Protest / Judicial Freeze timers
    if (this.state.protestTurns > 0) this.state.protestTurns -= 1;
    if (this.state.judicialFreezeTurns > 0) this.state.judicialFreezeTurns -= 1;

    // 5. Low Public Trust triggers Protest or Sudden Judicial Intervention (3-turn freeze)
    if (
      this.state.trust < 38 &&
      this.state.protestTurns === 0 &&
      this.state.judicialFreezeTurns === 0
    ) {
      if (this.state.liberties < this.state.response) {
        this.state.judicialFreezeTurns = 3;
        const msg = 'SUPREME COURT INJUNCTION: Executive approvals frozen for 3 turns due to constitutional overreach.';
        this.state.recentEvents.push(msg);
        this.emit('event-triggered', 'freeze', msg);
      } else {
        this.state.protestTurns = 2;
        const msg = 'DISRUPTIVE PUBLIC PROTEST: Directive processing slowed (-35% relief efficiency for 2 turns).';
        this.state.recentEvents.push(msg);
        this.emit('event-triggered', 'protest', msg);
      }
    }

    // 6. Advance to next day
    this.state.day += 1;
    this.state.player.day = this.state.day;
    this.state.dayDecisions = {};
    this.recomputeScore();

    if (this.checkCollapse()) {
      return true;
    }

    this.emit('day-changed', this.state.day);
    this.emit('state-changed', this.state);
    return true;
  }

  private checkCollapse(): boolean {
    if (this.state.response <= 0) {
      this.endWithResult({
        victory: false,
        reason: 'EMERGENCY RESPONSE COLLAPSE',
        grade: 'F',
        score: this.state.score,
        summary:
          'Regional disaster relief stalled completely as floodwaters overwhelmed critical infrastructure. Targeted, time-limited logistics with sunset clauses are essential to stabilize a crisis.',
      });
      return true;
    }
    if (this.state.liberties <= 0) {
      this.endWithResult({
        victory: false,
        reason: 'CIVIL LIBERTIES EXTINGUISHED',
        grade: 'F',
        score: this.state.score,
        summary:
          'Unchecked emergency decrees dismantled habeas corpus and free press protections. A republic cannot survive by abandoning its constitutional core.',
      });
      return true;
    }
    if (this.state.trust <= 0) {
      this.endWithResult({
        victory: false,
        reason: 'PUBLIC TRUST COLLAPSE',
        grade: 'F',
        score: this.state.score,
        summary:
          'Civic consent fractured under repeated overreach and stalled relief. The oversight commission was dissolved amid nationwide unrest.',
      });
      return true;
    }
    return false;
  }

  private finalizeCampaign(): void {
    const { response, liberties, baseline, trust } = this.state;
    const victory = response >= 70 && liberties > 25 && trust > 25;
    const composite = Math.round(response * 0.32 + liberties * 0.28 + baseline * 0.22 + trust * 0.18);

    let grade = 'C';
    if (!victory) {
      grade = response >= 55 ? 'D' : 'F';
    } else if (composite >= 84 && baseline >= 80) {
      grade = 'A+';
    } else if (composite >= 76 && baseline >= 72) {
      grade = 'A';
    } else if (composite >= 68) {
      grade = 'B';
    } else {
      grade = 'C';
    }

    const reason = victory
      ? 'CONSTITUTIONAL STABILITY ACHIEVED'
      : response < 70
      ? 'CRISIS UNCONTAINED (RESPONSE < 70%)'
      : 'CONSTITUTIONAL ORDER COMPROMISED';

    const summary = victory
      ? `Cyclone Meridien was contained (${response}% Response) while holding the Permanent Civil Liberties Baseline at ${baseline}% and Public Trust at ${trust}%. You enforced ${this.state.player.sunsetsEnforced} sunset clauses and vetoed ${this.state.player.overreachesBlocked} constitutional overreaches.`
      : `After 8 crisis cycles, Emergency Response reached ${response}% (goal: 70%) with a Permanent Civil Liberties Baseline of ${baseline}%. Balance sunset-limited relief with firm vetoes on detention and censorship to achieve constitutional stability.`;

    this.endWithResult({
      victory,
      reason,
      grade,
      score: Math.max(this.state.score, composite * 12),
      summary,
    });
  }

  private endWithResult(result: CampaignResult): void {
    this.state.screen = 'gameover';
    this.state.result = result;
    this.state.score = result.score;
    this.state.lives = result.victory ? 3 : 0;

    this.lifetime.campaignsPlayed += 1;
    if (result.victory) this.lifetime.campaignsWon += 1;
    if (result.score > this.lifetime.bestScore) {
      this.lifetime.bestScore = result.score;
      this.lifetime.bestGrade = result.grade;
    }
    void saveState(STORAGE_KEY, this.lifetime);

    this.emit('game-over', result);
    this.emit('state-changed', this.state);
  }

  private recomputeScore(): void {
    const { response, liberties, baseline, trust, player } = this.state;
    const raw =
      response * 3 +
      liberties * 3 +
      baseline * 2 +
      trust * 2 +
      player.sunsetsEnforced * 35 +
      player.overreachesBlocked * 45;
    this.state.score = Math.max(0, Math.round(raw));
    // Lives reflects healthy gauge count (response > 25, liberties > 25, trust > 25)
    this.state.lives =
      (response > 25 ? 1 : 0) + (liberties > 25 ? 1 : 0) + (trust > 25 ? 1 : 0);
  }

  public sim(seconds: number): void {
    if (this.state.paused) return;
    this.state.elapsed += Math.max(0, seconds);
  }

  public pause(): void {
    this.state.paused = true;
  }

  public resume(): void {
    this.state.paused = false;
  }
}
