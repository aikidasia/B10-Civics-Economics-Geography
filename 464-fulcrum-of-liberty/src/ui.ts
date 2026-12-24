import { ADVISORS } from './data/campaign';
import type { FulcrumAudio } from './audio';
import type { CanvasRenderer } from './canvasRenderer';
import type { FulcrumEngine } from './engine';
import type { DecisionType, DirectiveDef, GameState } from './types';

function formatDelta(label: string, val: number): string {
  if (val === 0) return `${label} 0`;
  return `${label} ${val > 0 ? `+${val}` : val}`;
}

function deltaClass(val: number): string {
  if (val > 0) return 'good';
  if (val < -6) return 'bad';
  if (val < 0) return 'warn';
  return '';
}

export class FulcrumUI {
  private engine: FulcrumEngine;
  private audio: FulcrumAudio;
  private renderer: CanvasRenderer;

  private titleOverlay: HTMLElement;
  private titleBestRecord: HTMLElement;
  private startBtn: HTMLButtonElement;
  private hudShell: HTMLElement;
  private hudDay: HTMLElement;
  private hudPhase: HTMLElement;
  private valResponse: HTMLElement;
  private barResponse: HTMLElement;
  private cardResponse: HTMLElement;
  private valLiberties: HTMLElement;
  private barLiberties: HTMLElement;
  private cardLiberties: HTMLElement;
  private markerBaseline: HTMLElement;
  private valBaseline: HTMLElement;
  private valTrust: HTMLElement;
  private barTrust: HTMLElement;
  private cardTrust: HTMLElement;
  private statusStrip: HTMLElement;
  private wireTag: HTMLElement;
  private wireHeadline: HTMLElement;
  private wireBody: HTMLElement;
  private advisorAvatar: HTMLImageElement;
  private advisorName: HTMLElement;
  private advisorQuote: HTMLElement;
  private sunsetsList: HTMLElement;
  private directivesGrid: HTMLElement;
  private footerHint: HTMLElement;
  private nextDayBtn: HTMLButtonElement;
  private muteBtn: HTMLButtonElement;
  private helpBtn: HTMLButtonElement;
  private helpModal: HTMLElement;
  private closeHelpBtn: HTMLButtonElement;
  private gameoverOverlay: HTMLElement;
  private reportTitle: HTMLElement;
  private reportSubtitle: HTMLElement;
  private reportGrade: HTMLElement;
  private statResponse: HTMLElement;
  private statLiberties: HTMLElement;
  private statBaseline: HTMLElement;
  private statTrust: HTMLElement;
  private statSunsets: HTMLElement;
  private statVetoes: HTMLElement;
  private reportSummary: HTMLElement;
  private replayBtn: HTMLButtonElement;

  private lastGamepadPress = 0;

  constructor(engine: FulcrumEngine, audio: FulcrumAudio, renderer: CanvasRenderer) {
    this.engine = engine;
    this.audio = audio;
    this.renderer = renderer;

    const get = <T extends HTMLElement>(id: string): T => {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing DOM element #${id}`);
      return el as T;
    };

    this.titleOverlay = get('title-overlay');
    this.titleBestRecord = get('title-best-record');
    this.startBtn = get<HTMLButtonElement>('start-btn');
    this.hudShell = get('hud-shell');
    this.hudDay = get('hud-day');
    this.hudPhase = get('hud-phase');
    this.valResponse = get('val-response');
    this.barResponse = get('bar-response');
    this.cardResponse = get('card-response');
    this.valLiberties = get('val-liberties');
    this.barLiberties = get('bar-liberties');
    this.cardLiberties = get('card-liberties');
    this.markerBaseline = get('marker-baseline');
    this.valBaseline = get('val-baseline');
    this.valTrust = get('val-trust');
    this.barTrust = get('bar-trust');
    this.cardTrust = get('card-trust');
    this.statusStrip = get('status-strip');
    this.wireTag = get('wire-tag');
    this.wireHeadline = get('wire-headline');
    this.wireBody = get('wire-body');
    this.advisorAvatar = get<HTMLImageElement>('advisor-avatar');
    this.advisorName = get('advisor-name');
    this.advisorQuote = get('advisor-quote');
    this.sunsetsList = get('sunsets-list');
    this.directivesGrid = get('directives-grid');
    this.footerHint = get('footer-hint');
    this.nextDayBtn = get<HTMLButtonElement>('next-day-btn');
    this.muteBtn = get<HTMLButtonElement>('mute-btn');
    this.helpBtn = get<HTMLButtonElement>('help-btn');
    this.helpModal = get('help-modal');
    this.closeHelpBtn = get<HTMLButtonElement>('close-help-btn');
    this.gameoverOverlay = get('gameover-overlay');
    this.reportTitle = get('report-title');
    this.reportSubtitle = get('report-subtitle');
    this.reportGrade = get('report-grade');
    this.statResponse = get('stat-response');
    this.statLiberties = get('stat-liberties');
    this.statBaseline = get('stat-baseline');
    this.statTrust = get('stat-trust');
    this.statSunsets = get('stat-sunsets');
    this.statVetoes = get('stat-vetoes');
    this.reportSummary = get('report-summary');
    this.replayBtn = get<HTMLButtonElement>('replay-btn');

    this.bindEvents();
    this.render(this.engine.state);
  }

  private bindEvents(): void {
    const startAction = () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('click', 0.65);
      this.engine.startGame();
    };

    this.startBtn.addEventListener('click', startAction);
    this.replayBtn.addEventListener('click', startAction);

    this.nextDayBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('click', 0.6);
      this.engine.nextDay();
    });

    this.muteBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      const muted = this.audio.toggleMute();
      this.muteBtn.textContent = muted ? 'MUTED' : 'SFX ON';
    });

    this.helpBtn.addEventListener('click', () => {
      this.audio.playSfx('click', 0.5);
      this.helpModal.classList.remove('hidden');
    });

    this.closeHelpBtn.addEventListener('click', () => {
      this.audio.playSfx('click', 0.5);
      this.helpModal.classList.add('hidden');
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        const muted = this.audio.toggleMute();
        this.muteBtn.textContent = muted ? 'MUTED' : 'SFX ON';
        return;
      }
      if (!this.helpModal.classList.contains('hidden')) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
          this.helpModal.classList.add('hidden');
        }
        return;
      }

      const st = this.engine.state;
      if (st.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startAction();
        return;
      }
      if (st.screen === 'gameover' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startAction();
        return;
      }
      if (st.screen === 'playing') {
        if (e.key === 'Enter' || e.key === ' ') {
          if (this.engine.allDayDirectivesResolved()) {
            e.preventDefault();
            this.engine.nextDay();
          }
          return;
        }
        const keyMap: Record<string, DecisionType> = { '1': 'approve', '2': 'sunset', '3': 'veto' };
        const action = keyMap[e.key];
        if (action) {
          const briefing = this.engine.getCurrentBriefing();
          const pending = briefing.directives.find((d) => !st.dayDecisions[d.id]);
          if (pending && this.engine.isActionAllowed(pending, action)) {
            this.audio.unlockAndStartBgm();
            this.engine.decide(pending.id, action);
          }
        }
      }
    });

    this.engine.on('state-changed', (st) => this.render(st));

    this.engine.on('stamped', (record) => {
      this.renderer.triggerStampEffect(record.decision);
      if (record.decision === 'sunset') {
        this.audio.playSfx('sunset', 0.8);
      } else if (record.decision === 'veto') {
        this.audio.playSfx('veto', 0.78);
      } else {
        this.audio.playSfx('stamp', 0.8);
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(15);
      }
    });

    this.engine.on('day-changed', () => {
      this.audio.playSfx('wire', 0.65);
    });

    this.engine.on('event-triggered', (kind) => {
      if (kind === 'freeze') {
        this.audio.playSfx('gavel', 0.85);
      } else if (kind === 'protest' || kind === 'warning') {
        this.audio.playSfx('warning', 0.8);
      } else if (kind === 'sunset-expired') {
        this.audio.playSfx('sunset', 0.55);
      }
    });

    this.engine.on('game-over', (res) => {
      this.audio.playSfx(res.victory ? 'victory' : 'collapse', 0.82);
    });
  }

  public pollGamepad(nowMs: number): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    if (nowMs - this.lastGamepadPress < 260) return;
    const pads = navigator.getGamepads();
    for (const pad of pads) {
      if (!pad) continue;
      const a = pad.buttons[0]?.pressed; // Sunset / Start / Next
      const b = pad.buttons[1]?.pressed; // Veto
      const x = pad.buttons[2]?.pressed; // Approve
      if (!a && !b && !x) continue;
      this.lastGamepadPress = nowMs;
      const st = this.engine.state;
      if (st.screen === 'title' || st.screen === 'gameover') {
        if (a) {
          this.audio.unlockAndStartBgm();
          this.engine.startGame();
        }
        return;
      }
      if (st.screen === 'playing') {
        if (this.engine.allDayDirectivesResolved() && a) {
          this.engine.nextDay();
          return;
        }
        const briefing = this.engine.getCurrentBriefing();
        const pending = briefing.directives.find((d) => !st.dayDecisions[d.id]);
        if (!pending) return;
        const choice: DecisionType | null = x ? 'approve' : a ? 'sunset' : b ? 'veto' : null;
        if (choice && this.engine.isActionAllowed(pending, choice)) {
          this.audio.unlockAndStartBgm();
          this.engine.decide(pending.id, choice);
        }
      }
    }
  }

  public render(state: GameState): void {
    this.muteBtn.textContent = this.audio.isMuted() ? 'MUTED' : 'SFX ON';

    // Screen visibility
    this.titleOverlay.classList.toggle('hidden', state.screen !== 'title');
    this.hudShell.classList.toggle('hidden', state.screen === 'title');
    this.gameoverOverlay.classList.toggle('hidden', state.screen !== 'gameover');

    if (state.screen === 'title') {
      const lt = this.engine.lifetime;
      if (lt.campaignsPlayed > 0) {
        this.titleBestRecord.textContent = `Best Constitutional Grade: ${lt.bestGrade} (${lt.bestScore} pts) · Campaigns Won: ${lt.campaignsWon}/${lt.campaignsPlayed}`;
      }
      return;
    }

    // Top HUD telemetry
    this.hudDay.textContent = `DAY ${state.day} / ${state.totalDays}`;
    const resolvedCount = Object.keys(state.dayDecisions).length;
    this.hudPhase.textContent =
      resolvedCount >= 2 ? 'READY TO ADVANCE' : `DIRECTIVES ${resolvedCount}/2`;

    this.valResponse.textContent = `${state.response}%`;
    this.barResponse.style.width = `${state.response}%`;
    this.cardResponse.classList.toggle('warning', state.response <= 25);

    this.valLiberties.textContent = `${state.liberties}%`;
    this.barLiberties.style.width = `${state.liberties}%`;
    this.barLiberties.classList.toggle('low', state.liberties <= 40);
    this.cardLiberties.classList.toggle('warning', state.liberties <= 40);
    this.markerBaseline.style.left = `${state.baseline}%`;
    this.valBaseline.textContent = `Base ${state.baseline}%`;

    this.valTrust.textContent = `${state.trust}%`;
    this.barTrust.style.width = `${state.trust}%`;
    this.barTrust.classList.toggle('low', state.trust < 38);
    this.cardTrust.classList.toggle('warning', state.trust < 38);

    // Status Alerts Strip
    const alerts: string[] = [];
    if (state.judicialFreezeTurns > 0) {
      alerts.push(
        `<div class="status-pill freeze">SUPREME COURT INJUNCTION · ${state.judicialFreezeTurns}T FREEZE — Executive approvals locked</div>`,
      );
    }
    if (state.protestTurns > 0) {
      alerts.push(
        `<div class="status-pill protest">DISRUPTIVE PUBLIC PROTEST · ${state.protestTurns}T — Relief efficiency -35%</div>`,
      );
    }
    if (state.liberties <= 40) {
      alerts.push(
        `<div class="status-pill warning">CIVIL LIBERTIES WARNING ZONE (${state.liberties}%) — Avoid further baseline erosion</div>`,
      );
    }
    for (const ev of state.recentEvents) {
      if (ev.startsWith('SUNSET EXPIRED')) {
        alerts.push(`<div class="status-pill sunset-note">${ev}</div>`);
      }
    }
    if (alerts.length > 0) {
      this.statusStrip.classList.remove('hidden');
      this.statusStrip.innerHTML = alerts.join('');
    } else {
      this.statusStrip.classList.add('hidden');
      this.statusStrip.innerHTML = '';
    }

    // Wire Dispatch & Advisor Briefing
    const briefing = this.engine.getCurrentBriefing();
    const advisor = ADVISORS[briefing.advisorId];
    this.wireTag.textContent = `WIRE // DAY ${briefing.day} · ${briefing.wireTime} · STORM DRAG -${briefing.dailyPressure}%`;
    this.wireHeadline.textContent = briefing.wireHeadline;
    this.wireBody.textContent = briefing.wireBody;
    this.advisorAvatar.src = advisor.avatar;
    this.advisorAvatar.alt = advisor.name;
    this.advisorName.textContent = `${advisor.name} · ${advisor.role}`;
    this.advisorQuote.textContent = briefing.advisorQuote;

    // Active Sunset Clauses
    if (state.activeSunsets.length === 0) {
      this.sunsetsList.innerHTML = '<span class="sunset-empty">None active</span>';
    } else {
      this.sunsetsList.innerHTML = state.activeSunsets
        .map(
          (s) =>
            `<span class="sunset-chip">${s.code} · ${s.turnsRemaining}T</span>`,
        )
        .join('');
    }

    // Directive Cards
    this.directivesGrid.innerHTML = '';
    for (const dir of briefing.directives) {
      this.directivesGrid.appendChild(this.buildDirectiveCard(dir, state));
    }

    // Footer & Next Day button
    const allDone = this.engine.allDayDirectivesResolved();
    this.nextDayBtn.disabled = !allDone;
    if (state.day >= state.totalDays) {
      this.nextDayBtn.textContent = 'Seal Final Report';
    } else {
      this.nextDayBtn.textContent = `Advance to Day ${state.day + 1}`;
    }

    const isTouch =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;
    if (allDone) {
      this.footerHint.textContent =
        state.day >= state.totalDays
          ? 'Final directives ruled. Tap to generate your Constitutional Report Card.'
          : isTouch
          ? 'Both directives ruled. Tap Advance to open the next daily wire.'
          : 'Both directives ruled. Press ENTER or click Advance for next wire.';
    } else {
      this.footerHint.textContent = isTouch
        ? 'Tap Approve, Sunset Clause, or Block on both executive directives.'
        : 'Review both directives (Keys 1: Approve · 2: Sunset · 3: Block).';
    }

    // Game Over / Constitutional Report Card
    if (state.screen === 'gameover' && state.result) {
      this.reportTitle.textContent = state.result.reason;
      this.reportSubtitle.textContent = state.result.victory
        ? `Campaign Score: ${state.result.score} · Emergency Powers Wound Down Lawfully`
        : `Campaign Score: ${state.result.score} · Oversight Review Terminated`;
      this.reportGrade.textContent = state.result.grade;
      this.statResponse.textContent = `${state.response}%`;
      this.statLiberties.textContent = `${state.liberties}%`;
      this.statBaseline.textContent = `${state.baseline}%`;
      this.statTrust.textContent = `${state.trust}%`;
      this.statSunsets.textContent = String(state.player.sunsetsEnforced);
      this.statVetoes.textContent = String(state.player.overreachesBlocked);
      this.reportSummary.textContent = state.result.summary;
    }
  }

  private buildDirectiveCard(dir: DirectiveDef, state: GameState): HTMLElement {
    const record = state.dayDecisions[dir.id];
    const card = document.createElement('article');
    card.className = `directive-card${record ? ' resolved' : ''}`;

    const riskClass =
      dir.risk === 'TARGETED RELIEF'
        ? 'risk-low'
        : dir.risk === 'REQUIRES SUNSET'
        ? 'risk-med'
        : 'risk-high';

    const app = dir.outcomes.approve;
    const sun = dir.outcomes.sunset;
    const vet = dir.outcomes.veto;

    card.innerHTML = `
      <div class="dir-top">
        <span class="dir-code">${dir.code}</span>
        <div class="dir-badges">
          <span class="badge cat">${dir.category}</span>
          <span class="badge ${riskClass}">${dir.risk}</span>
        </div>
      </div>
      <h3 class="dir-title">${dir.title}</h3>
      <p class="dir-summary">${dir.summary}</p>
      <div class="dir-impacts">
        <div class="impact-col">
          <span class="impact-head">Approve</span>
          <span class="impact-line ${deltaClass(app.response)}">${formatDelta('Resp', app.response)}</span>
          <span class="impact-line ${deltaClass(app.baseline)}">${formatDelta('Base', app.baseline)}</span>
          <span class="impact-line ${deltaClass(app.trust)}">${formatDelta('Trust', app.trust)}</span>
        </div>
        <div class="impact-col">
          <span class="impact-head">Sunset (${dir.sunsetTurns}T)</span>
          <span class="impact-line ${deltaClass(sun.response)}">${formatDelta('Resp', sun.response)}</span>
          <span class="impact-line ${deltaClass(sun.baseline)}">${formatDelta('Base', sun.baseline)}</span>
          <span class="impact-line ${deltaClass(sun.trust)}">${formatDelta('Trust', sun.trust)}</span>
        </div>
        <div class="impact-col">
          <span class="impact-head">Block / Veto</span>
          <span class="impact-line ${deltaClass(vet.response)}">${formatDelta('Resp', vet.response)}</span>
          <span class="impact-line ${deltaClass(vet.liberties)}">${formatDelta('Lib', vet.liberties)}</span>
          <span class="impact-line ${deltaClass(vet.trust)}">${formatDelta('Trust', vet.trust)}</span>
        </div>
      </div>
    `;

    if (record) {
      const stamp = document.createElement('div');
      stamp.className = `stamp-overlay ${record.decision}`;
      const stampText =
        record.decision === 'sunset'
          ? `SUNSET ${dir.sunsetTurns}T`
          : record.decision === 'veto'
          ? 'VETOED'
          : 'APPROVED';
      stamp.innerHTML =
        record.decision === 'sunset'
          ? `<img src="assets/stamp_sunset.png" alt="Sunset Seal" /><span class="stamp-label">${stampText}</span>`
          : `<span class="stamp-label">${stampText}</span>`;
      card.appendChild(stamp);

      const note = document.createElement('div');
      note.className = 'resolved-note';
      note.textContent = record.note;
      card.appendChild(note);
    } else {
      const actions = document.createElement('div');
      actions.className = 'dir-actions';

      const buttons: Array<{
        type: DecisionType;
        label: string;
        sub: string;
        cls: string;
      }> = [
        {
          type: 'approve',
          label: state.judicialFreezeTurns > 0 ? 'FROZEN' : 'APPROVE',
          sub: state.judicialFreezeTurns > 0 ? 'Court Injunction' : 'No Sunset',
          cls: 'approve',
        },
        {
          type: 'sunset',
          label: 'SUNSET CLAUSE',
          sub: `${dir.sunsetTurns}T + Review`,
          cls: 'sunset',
        },
        {
          type: 'veto',
          label: 'BLOCK / VETO',
          sub: 'Reject Order',
          cls: 'veto',
        },
      ];

      for (const b of buttons) {
        const btn = document.createElement('button');
        btn.className = `act-btn ${b.cls}`;
        btn.disabled = !this.engine.isActionAllowed(dir, b.type);
        btn.innerHTML = `<span>${b.label}</span><small>${b.sub}</small>`;
        btn.addEventListener('click', () => {
          this.audio.unlockAndStartBgm();
          this.engine.decide(dir.id, b.type);
        });
        actions.appendChild(btn);
      }

      card.appendChild(actions);
    }

    return card;
  }
}
