import { CHAMBERS } from '../data/legislation';
import { gameEvents } from '../events';
import { playSfx } from '../audio';
import type {
  ActiveArgument,
  AmendmentCard,
  Bottleneck,
  ConferenceClause,
  EmergencyTacticId,
  GameStateSnapshot,
  ScreenState,
  TacticUsage,
} from '../types';

export class GameEngine {
  private screen: ScreenState = 'title';
  private stageIndex = 0;
  private yeas = 0;
  private neededYeas = 12;
  private totalSeats = 21;
  private timeRemaining = 48;
  private maxTime = 48;
  private clockFrozenSeconds = 0;
  private perks = 100;
  private score = 0;
  private bottlenecks: Bottleneck[] = [];
  private amendments: AmendmentCard[] = [];
  private conferenceClauses: ConferenceClause[] = [];
  private activeArgument: ActiveArgument | null = null;
  private tacticsUsed: TacticUsage = { speech: false, store: false, rider: false };
  private compromisesMade = 0;
  private amendmentsPassed = 0;
  private stallReason = '';
  private civicsLesson = '';
  private paused = false;

  constructor() {
    this.loadStage(0, false);
  }

  public getSnapshot(): GameStateSnapshot {
    const stageName =
      this.stageIndex >= CHAMBERS.length
        ? "The President's Desk"
        : CHAMBERS[this.stageIndex].name;

    return {
      screen: this.screen,
      stageIndex: this.stageIndex,
      stageName,
      yeas: this.yeas,
      neededYeas: this.neededYeas,
      totalSeats: this.totalSeats,
      timeRemaining: Math.max(0, this.timeRemaining),
      maxTime: this.maxTime,
      clockFrozenSeconds: Math.max(0, this.clockFrozenSeconds),
      perks: this.perks,
      score: this.score,
      lives: this.screen === 'stall' ? 0 : 1,
      bottlenecks: this.bottlenecks.map((b) => ({ ...b })),
      amendments: this.amendments.map((a) => ({ ...a })),
      conferenceClauses: this.conferenceClauses.map((c) => ({ ...c })),
      activeArgument: this.activeArgument ? { ...this.activeArgument } : null,
      tacticsUsed: { ...this.tacticsUsed },
      compromisesMade: this.compromisesMade,
      amendmentsPassed: this.amendmentsPassed,
      stallReason: this.stallReason,
      civicsLesson: this.civicsLesson,
      player: {
        chamberIndex: this.stageIndex,
        billIntegrity: this.perks,
      },
    };
  }

  public start(): void {
    this.screen = 'playing';
    this.perks = 100;
    this.score = 0;
    this.compromisesMade = 0;
    this.amendmentsPassed = 0;
    this.tacticsUsed = { speech: false, store: false, rider: false };
    this.stallReason = '';
    this.civicsLesson = '';
    this.paused = false;
    this.loadStage(0, true);
    playSfx('parchment');
    this.emitState();
    gameEvents.emit('toast', {
      text: 'H.R. 452 introduced! Negotiate amendments & clear red-tape bottlenecks.',
      tone: 'info',
    });
  }

  public restart(): void {
    this.start();
  }

  public pause(): void {
    this.paused = true;
  }

  public resume(): void {
    this.paused = false;
  }

  private loadStage(index: number, resetScoreBonus: boolean): void {
    this.stageIndex = index;
    const cfg = CHAMBERS[index];
    this.yeas = cfg.startingYeas;
    this.neededYeas = cfg.neededYeas;
    this.totalSeats = cfg.totalSeats;
    this.timeRemaining = cfg.sessionSeconds;
    this.maxTime = cfg.sessionSeconds;
    this.clockFrozenSeconds = 0;
    this.activeArgument = null;
    this.bottlenecks = cfg.bottlenecks.map((b) => ({ ...b, cleared: false }));
    this.amendments = cfg.amendments.map((a) => ({ ...a, used: false }));
    this.conferenceClauses = (cfg.conferenceClauses ?? []).map((c) => ({
      ...c,
      choice: 'mismatched',
    }));
    if (resetScoreBonus) {
      // Fresh stage state
    }
  }

  public tick(dtSeconds: number): void {
    if (this.paused || this.screen !== 'playing') return;
    if (dtSeconds <= 0) return;

    if (this.clockFrozenSeconds > 0) {
      this.clockFrozenSeconds = Math.max(0, this.clockFrozenSeconds - dtSeconds);
      this.emitState();
      return;
    }

    this.timeRemaining -= dtSeconds;
    if (this.timeRemaining <= 0) {
      this.timeRemaining = 0;
      const anyTacticLeft =
        !this.tacticsUsed.speech || !this.tacticsUsed.store || !this.tacticsUsed.rider;
      if (anyTacticLeft) {
        this.screen = 'emergency';
        playSfx('red_tape');
        gameEvents.emit('toast', {
          text: 'Session clock expired! Deploy an Emergency Tactic to keep H.R. 452 alive.',
          tone: 'warn',
        });
      } else {
        this.triggerStall(
          'Session Adjourned — Out of Time',
          'In Congress, bills that fail to clear committee or floor votes before a session adjourns "die in committee" unless rescued by floor maneuvers or carried over.'
        );
      }
    }
    this.emitState();
  }

  public applyAmendment(amendmentId: string): void {
    if (this.screen !== 'playing') return;
    if (this.activeArgument) {
      playSfx('red_tape');
      gameEvents.emit('toast', {
        text: 'Committee members are arguing! Use Compromise Pressure first.',
        tone: 'warn',
      });
      return;
    }

    const card = this.amendments.find((a) => a.id === amendmentId);
    if (!card || card.used) return;

    card.used = true;
    this.amendmentsPassed += 1;
    this.yeas = Math.min(this.totalSeats, this.yeas + card.yeasDelta);
    this.perks = Math.max(10, Math.min(100, this.perks + card.perkDelta));
    this.score += 120;

    let clearedTape = false;
    if (card.clearsBottleneckId) {
      const bn = this.bottlenecks.find((b) => b.id === card.clearsBottleneckId);
      if (bn && !bn.cleared) {
        bn.cleared = true;
        clearedTape = true;
        this.score += 150;
      }
    }

    if (card.controversial) {
      this.activeArgument = {
        amendmentTitle: card.title,
        prompt:
          card.argumentPrompt ??
          'Committee members are arguing over this clause! Apply Compromise Pressure to win stubborn votes.',
        perkCost: card.compromisePerkCost ?? 10,
        bonusYeas: card.compromiseBonusYeas ?? 3,
      };
      playSfx('red_tape');
      gameEvents.emit('fx:argument');
      gameEvents.emit('toast', {
        text: `Controversial amendment! Lawmakers are arguing over "${card.title}".`,
        tone: 'warn',
      });
    } else {
      playSfx(clearedTape ? 'gavel' : 'vote_chime');
      gameEvents.emit('fx:amendment', { yeasDelta: card.yeasDelta, clearedTape });
      gameEvents.emit('toast', {
        text: clearedTape
          ? `${card.title} adopted! +${card.yeasDelta} Yeas & Red-Tape bottleneck cleared.`
          : `${card.title} adopted! +${card.yeasDelta} Yeas.`,
        tone: 'good',
      });
    }

    this.emitState();
  }

  public applyCompromise(): void {
    if (this.screen !== 'playing' || !this.activeArgument) return;

    const arg = this.activeArgument;
    this.perks = Math.max(10, this.perks - arg.perkCost);
    this.yeas = Math.min(this.totalSeats, this.yeas + arg.bonusYeas);
    this.compromisesMade += 1;
    this.score += 180;
    this.activeArgument = null;

    playSfx('compromise');
    gameEvents.emit('fx:compromise', { bonusYeas: arg.bonusYeas });
    gameEvents.emit('toast', {
      text: `Compromise Pressure worked! Traded ${arg.perkCost}% perks for +${arg.bonusYeas} stubborn Yeas.`,
      tone: 'good',
    });

    this.emitState();
  }

  public reconcileClause(clauseId: string, choice: 'house' | 'senate' | 'compromise'): void {
    if (this.screen !== 'playing') return;
    if (this.activeArgument) {
      playSfx('red_tape');
      gameEvents.emit('toast', {
        text: 'Resolve the committee argument with Compromise Pressure first!',
        tone: 'warn',
      });
      return;
    }

    const clause = this.conferenceClauses.find((c) => c.id === clauseId);
    if (!clause) return;

    const wasMismatched = clause.choice === 'mismatched';
    clause.choice = choice;

    if (wasMismatched) {
      if (choice === 'compromise') {
        this.yeas = Math.min(this.totalSeats, this.yeas + 2);
        this.perks = Math.max(10, this.perks - 5);
        this.score += 200;
        playSfx('compromise');
      } else {
        this.yeas = Math.min(this.totalSeats, this.yeas + 1);
        this.score += 120;
        playSfx('vote_chime');
        // Picking one chamber's version without compromise sparks a bicameral dispute
        if (!this.activeArgument && this.yeas < this.neededYeas) {
          this.activeArgument = {
            amendmentTitle: clause.section,
            prompt: `The opposing chamber's conferees object to adopting only the ${choice === 'house' ? 'House' : 'Senate'} text! Use Compromise Pressure to trade a minor perk and lock in their votes.`,
            perkCost: 10,
            bonusYeas: 2,
          };
          gameEvents.emit('fx:argument');
        }
      }
    } else {
      playSfx('click');
    }

    // Check if all 3 clauses are now reconciled -> clear Text Mismatch Flag!
    const allMatched = this.conferenceClauses.every((c) => c.choice !== 'mismatched');
    if (allMatched) {
      const bn = this.bottlenecks.find((b) => b.id === 'text-discrepancy');
      if (bn && !bn.cleared) {
        bn.cleared = true;
        this.score += 250;
        playSfx('gavel');
        gameEvents.emit('fx:amendment', { yeasDelta: 0, clearedTape: true });
        gameEvents.emit('toast', {
          text: 'Identical bicameral text achieved! Text Mismatch Flag cleared.',
          tone: 'good',
        });
      }
    } else {
      gameEvents.emit('toast', {
        text: `${clause.section} unified (${choice === 'compromise' ? 'Bicameral Compromise' : choice.toUpperCase() + ' text'}).`,
        tone: 'info',
      });
    }

    this.emitState();
  }

  public attemptAdvance(): void {
    if (this.screen !== 'playing') return;

    const cfg = CHAMBERS[this.stageIndex];
    const activeBottlenecks = this.bottlenecks.filter((b) => !b.cleared);

    // 1. Check Bicameral Conference identical text rule first!
    if (cfg.isConference) {
      const mismatched = this.conferenceClauses.filter((c) => c.choice === 'mismatched');
      if (mismatched.length > 0) {
        this.triggerStall(
          'STALLED: Mismatched House & Senate Texts Sent to White House',
          'Under the U.S. Constitution (Article I, Section 7 — Presentment Clause), BOTH the House and Senate must pass the exact same identical text before a bill can be sent to the President.'
        );
        return;
      }
    }

    // 2. Ignoring committee bottlenecks stalls the bill automatically!
    if (activeBottlenecks.length > 0) {
      const names = activeBottlenecks.map((b) => b.label).join(', ');
      this.triggerStall(
        `STALLED: Ignored Committee Bottleneck (${names})`,
        'Ignoring procedural bottlenecks — such as Jurisdiction Holds, Rules Calendar Logjams, or Senate Holds — causes a bill to stall automatically before reaching a valid floor vote.'
      );
      return;
    }

    // 3. Active unresolved argument blocks advancing
    if (this.activeArgument) {
      playSfx('red_tape');
      gameEvents.emit('toast', {
        text: 'Members are still arguing! Use Compromise Pressure before calling the vote.',
        tone: 'warn',
      });
      return;
    }

    // 4. Need majority / cloture threshold
    if (this.yeas < this.neededYeas) {
      playSfx('red_tape');
      gameEvents.emit('toast', {
        text: `Not enough votes yet (${this.yeas}/${this.neededYeas} Yeas). Negotiate more amendments!`,
        tone: 'warn',
      });
      return;
    }

    // Chamber cleared!
    const timeBonus = Math.round(this.timeRemaining * 8);
    this.score += 300 + timeBonus;
    playSfx('gavel');

    const fromStage = this.stageIndex;
    const nextStage = this.stageIndex + 1;

    if (nextStage >= CHAMBERS.length) {
      // Reached The President's Desk -> Victory!
      this.stageIndex = nextStage;
      this.screen = 'victory';
      this.score += this.perks * 5;
      this.civicsLesson =
        'By clearing House Subcommittee markup, Rules Committee scheduling, Senate floor amendments, and reconciling one identical text in Conference Committee, H.R. 452 fulfilled the Constitutional legislative process and was signed into law!';
      playSfx('victory');
      gameEvents.emit('fx:chamber-cleared', { fromStage, toStage: nextStage });
      gameEvents.emit('fx:victory');
      this.emitState();
      return;
    }

    this.loadStage(nextStage, false);
    gameEvents.emit('fx:chamber-cleared', { fromStage, toStage: nextStage });
    gameEvents.emit('toast', {
      text: `Vote Passed! Advancing to ${CHAMBERS[nextStage].name}.`,
      tone: 'good',
    });
    this.emitState();
  }

  public deployTactic(tactic: EmergencyTacticId): void {
    if (this.screen !== 'playing' && this.screen !== 'emergency') return;
    if (this.tacticsUsed[tactic]) {
      playSfx('red_tape');
      gameEvents.emit('toast', {
        text: 'That emergency tactic has already been used this session.',
        tone: 'warn',
      });
      return;
    }

    this.tacticsUsed[tactic] = true;
    const wasEmergency = this.screen === 'emergency';
    this.screen = 'playing';

    if (tactic === 'speech') {
      // Marathon Floor Speech: halts the clock for 18s (and adds 8s safety buffer if expired)
      this.clockFrozenSeconds = 18;
      if (this.timeRemaining < 10) this.timeRemaining = 10;
      gameEvents.emit('toast', {
        text: 'Marathon Floor Speech deployed! Session clock halted for 18 seconds.',
        tone: 'good',
      });
    } else if (tactic === 'store') {
      // Store for Next Session: resets session timer to full while keeping votes & cleared tape
      this.timeRemaining = this.maxTime;
      this.clockFrozenSeconds = 0;
      this.score = Math.max(0, this.score - 80);
      gameEvents.emit('toast', {
        text: 'Bill stored for Next Session! Timer reset with all progress preserved.',
        tone: 'good',
      });
    } else if (tactic === 'rider') {
      // Sneak into Unrelated Spending Package: bypasses active bottlenecks & adds momentum votes
      let clearedCount = 0;
      for (const b of this.bottlenecks) {
        if (!b.cleared) {
          b.cleared = true;
          clearedCount += 1;
        }
      }
      // If in Conference Committee, also reconcile one mismatched clause automatically as a rider
      if (CHAMBERS[this.stageIndex]?.isConference) {
        const mismatch = this.conferenceClauses.find((c) => c.choice === 'mismatched');
        if (mismatch) mismatch.choice = 'compromise';
      }
      const boost = Math.max(2, Math.ceil((this.neededYeas - this.yeas) * 0.6));
      this.yeas = Math.min(this.totalSeats, this.yeas + boost);
      this.perks = Math.max(10, this.perks - 10);
      if (wasEmergency || this.timeRemaining < 15) {
        this.timeRemaining = Math.max(this.timeRemaining, 18);
      }
      this.activeArgument = null;
      gameEvents.emit('toast', {
        text: `Snuck into Spending Package! Bypassed ${clearedCount} bottleneck(s) & gained +${boost} Yeas.`,
        tone: 'good',
      });
    }

    playSfx('tactic');
    gameEvents.emit('fx:tactic', { tactic });
    this.emitState();
  }

  private triggerStall(reason: string, lesson: string): void {
    this.screen = 'stall';
    this.stallReason = reason;
    this.civicsLesson = lesson;
    playSfx('stall');
    gameEvents.emit('fx:stall', { reason });
    this.emitState();
  }

  private emitState(): void {
    gameEvents.emit('state:changed', this.getSnapshot());
  }
}
