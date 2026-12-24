import { CivicAudio } from './audio';
import { AmbientBgCanvas, HemicycleRenderData, HemicycleRenderer } from './canvasRenderer';
import { PARTIES, PARTY_ORDER, getParty } from './data';
import {
  advanceQuarter,
  buildComparativeSummary,
  getCurrentBill,
  getParlCoalitionSeats,
  getParlWhipCost,
  getPresPartyAyeSeats,
  getPresTotalAyes,
  resolveParlAction,
  resolvePresAction,
  toggleCoalitionParty,
  willPresSign,
} from './sim';
import { GameState, PartyId, SavedProgress } from './types';

const SVG_SOUND_ON =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
const SVG_SOUND_OFF =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>';

function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing DOM element #${id}`);
  return el;
}

export class GameUI {
  private state: GameState;
  private audio: CivicAudio;
  private bgCanvas: AmbientBgCanvas;
  private parlArc: HemicycleRenderer;
  private presArc: HemicycleRenderer;
  private onSaveProgress: (avgEcon: number) => void;
  private onResetState: () => GameState;

  private parlHover: PartyId | null = null;
  private prevGamepadButtons: boolean[] = [];

  constructor(
    state: GameState,
    audio: CivicAudio,
    bgCanvas: AmbientBgCanvas,
    onSaveProgress: (avgEcon: number) => void,
    onResetState: () => GameState
  ) {
    this.state = state;
    this.audio = audio;
    this.bgCanvas = bgCanvas;
    this.onSaveProgress = onSaveProgress;
    this.onResetState = onResetState;

    this.parlArc = new HemicycleRenderer($('parl-arc-canvas') as HTMLCanvasElement);
    this.presArc = new HemicycleRenderer($('pres-arc-canvas') as HTMLCanvasElement);

    this.bindEvents();
    this.renderAll();
    requestAnimationFrame(() => this.handleResize());
  }

  public setState(state: GameState): void {
    this.state = state;
    this.renderAll();
  }

  public setSavedProgress(progress: SavedProgress): void {
    const el = $('title-best');
    if (progress.runsCompleted > 0) {
      el.textContent = `Best Avg Economy: ${progress.bestAvgEconomy}% · Runs Completed: ${progress.runsCompleted}`;
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  }

  public handleResize(): void {
    this.bgCanvas.resize();
    this.parlArc.resize();
    this.presArc.resize();
    this.renderCanvases(0);
  }

  public startGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('advance');
    this.state.screen = 'playing';
    this.renderAll();
    requestAnimationFrame(() => this.handleResize());
  }

  public resetGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('advance');
    this.state = this.onResetState();
    this.state.screen = 'playing';
    this.renderAll();
    requestAnimationFrame(() => this.handleResize());
  }

  private bindEvents(): void {
    $('btn-start').addEventListener('click', () => this.startGame());
    $('btn-play-again').addEventListener('click', () => this.resetGame());
    $('btn-restart-top').addEventListener('click', () => this.resetGame());

    $('btn-mute').addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      $('btn-mute').innerHTML = muted ? SVG_SOUND_OFF : SVG_SOUND_ON;
    });

    $('btn-next-quarter').addEventListener('click', () => this.handleNextQuarter());

    // Parliamentary action buttons
    $('btn-parl-whip').addEventListener('click', () => this.handleParlAction('whip'));
    $('btn-parl-comp').addEventListener('click', () => this.handleParlAction('compromise'));
    $('btn-parl-snap').addEventListener('click', () => this.handleParlAction('snap'));

    // Presidential action buttons
    $('btn-pres-vote').addEventListener('click', () => this.handlePresAction('vote'));
    $('btn-pres-amend').addEventListener('click', () => this.handlePresAction('amend'));
    $('btn-pres-eo').addEventListener('click', () => this.handlePresAction('eo'));

    // Interactive Parliamentary Hemicycle canvas clicks & hover
    const parlCanvas = $('parl-arc-canvas') as HTMLCanvasElement;
    parlCanvas.addEventListener('pointerdown', (e) => {
      if (this.state.screen !== 'playing' || this.state.parl.resolvedThisQuarter) return;
      const partyId = this.parlArc.hitTestParty(e.clientX, e.clientY);
      if (partyId && toggleCoalitionParty(this.state, partyId)) {
        this.audio.playSfx('click');
        this.renderAll();
      }
    });
    parlCanvas.addEventListener('pointermove', (e) => {
      const hit = this.parlArc.hitTestParty(e.clientX, e.clientY);
      if (hit !== this.parlHover) {
        this.parlHover = hit;
      }
    });
    parlCanvas.addEventListener('pointerleave', () => {
      this.parlHover = null;
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();

      if (key === 'm') {
        const muted = this.audio.toggleMute();
        $('btn-mute').innerHTML = muted ? SVG_SOUND_OFF : SVG_SOUND_ON;
        return;
      }

      if (this.state.screen === 'title' && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        this.startGame();
        return;
      }

      if (this.state.screen === 'gameover' && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        this.resetGame();
        return;
      }

      if (this.state.screen !== 'playing') return;

      // 1-5 toggle coalition parties
      const idx = ['1', '2', '3', '4', '5'].indexOf(key);
      if (idx !== -1) {
        const partyId = PARTY_ORDER[idx];
        if (toggleCoalitionParty(this.state, partyId)) {
          this.audio.playSfx('click');
          this.renderAll();
        }
        return;
      }

      if (key === 'arrowright' || key === 'arrowleft') {
        e.preventDefault();
        // Cycle-toggle a party so arrow-key users can assemble coalitions effortlessly
        const target =
          key === 'arrowright'
            ? PARTY_ORDER.find((id) => !this.state.parl.coalition[id]) ?? 'LU'
            : [...PARTY_ORDER].reverse().find((id) => this.state.parl.coalition[id]) ?? 'NF';
        if (toggleCoalitionParty(this.state, target)) {
          this.audio.playSfx('click');
          this.renderAll();
        }
        return;
      }

      if (key === 'q') this.handleParlAction('whip');
      else if (key === 'w') this.handleParlAction('compromise');
      else if (key === 'e') this.handleParlAction('snap');
      else if (key === 'a') this.handlePresAction('vote');
      else if (key === 's') this.handlePresAction('amend');
      else if (key === 'd') this.handlePresAction('eo');
      else if (key === 'enter' || key === ' ') {
        e.preventDefault();
        if (this.bothResolved()) {
          this.handleNextQuarter();
        } else if (!this.state.parl.resolvedThisQuarter && getParlCoalitionSeats(this.state) >= 51) {
          this.handleParlAction('whip');
        } else if (!this.state.pres.resolvedThisQuarter) {
          this.handlePresAction('vote');
        }
      }
    });
  }

  private handleParlAction(action: 'whip' | 'compromise' | 'snap'): void {
    if (this.state.screen !== 'playing' || this.state.parl.resolvedThisQuarter) return;
    this.audio.unlockAndStartBgm();
    const sfx = resolveParlAction(this.state, action);
    this.audio.playSfx(sfx);

    const color = sfx === 'election' ? '#c084fc' : sfx === 'warning' ? '#f87171' : '#38bdf8';
    this.bgCanvas.burst('left', color, sfx === 'election' ? 32 : 20);
    if (navigator.vibrate) navigator.vibrate(sfx === 'election' ? 30 : 12);

    this.renderAll();
  }

  private handlePresAction(action: 'vote' | 'amend' | 'eo'): void {
    if (this.state.screen !== 'playing' || this.state.pres.resolvedThisQuarter) return;
    this.audio.unlockAndStartBgm();
    const sfx = resolvePresAction(this.state, action);
    this.audio.playSfx(sfx);

    const color = sfx === 'veto' ? '#f87171' : sfx === 'override' ? '#34d399' : '#fbbf24';
    this.bgCanvas.burst('right', color, sfx === 'override' ? 34 : 20);
    if (navigator.vibrate) navigator.vibrate(sfx === 'veto' ? 28 : 12);

    this.renderAll();
  }

  private handleNextQuarter(): void {
    if (!this.bothResolved()) return;
    const { finished, hadShock } = advanceQuarter(this.state);
    if (finished) {
      this.audio.playSfx('override');
      const avgEcon = Math.round((this.state.parl.economy + this.state.pres.economy) / 2);
      this.onSaveProgress(avgEcon);
      this.bgCanvas.burst('center', '#34d399', 42);
    } else if (hadShock) {
      this.audio.playSfx('shock');
      this.bgCanvas.burst('center', '#f87171', 28);
    } else {
      this.audio.playSfx('advance');
    }
    this.renderAll();
  }

  private bothResolved(): boolean {
    return this.state.parl.resolvedThisQuarter && this.state.pres.resolvedThisQuarter;
  }

  public pollGamepad(): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = pads && pads[0];
    if (!pad) return;

    const pressed = (i: number) => Boolean(pad.buttons[i]?.pressed);
    const justPressed = (i: number) => pressed(i) && !this.prevGamepadButtons[i];

    if (this.state.screen === 'title' && (justPressed(0) || justPressed(9))) {
      this.startGame();
    } else if (this.state.screen === 'gameover' && (justPressed(0) || justPressed(9))) {
      this.resetGame();
    } else if (this.state.screen === 'playing') {
      if (justPressed(0) && this.bothResolved()) this.handleNextQuarter();
      else if (justPressed(2)) this.handleParlAction('whip'); // X
      else if (justPressed(3)) this.handlePresAction('vote'); // Y
      else if (justPressed(4)) this.handleParlAction('compromise'); // LB
      else if (justPressed(5)) this.handlePresAction('amend'); // RB
    }

    this.prevGamepadButtons = pad.buttons.map((b) => b.pressed);
  }

  public renderCanvases(dt: number): void {
    this.bgCanvas.setTelemetry(this.state.parl.economy, this.state.pres.economy);
    this.bgCanvas.update(dt);
    this.bgCanvas.render();

    if (this.state.screen !== 'playing') return;

    const parlSeats = getParlCoalitionSeats(this.state);
    const parlActive = {} as Record<PartyId, number>;
    for (const id of PARTY_ORDER) {
      parlActive[id] = this.state.parl.coalition[id] ? this.state.parl.seats[id] : 0;
    }
    const parlData: HemicycleRenderData = {
      mode: 'parliamentary',
      seats: this.state.parl.seats,
      activeByParty: parlActive,
      centerValue: `${parlSeats} / 100`,
      centerSub: parlSeats >= 51 ? 'MAJORITY COALITION' : 'MINORITY · NEED 51+',
      centerColor: parlSeats >= 51 ? '#34d399' : '#f87171',
      hoveredParty: this.parlHover,
    };
    this.parlArc.render(parlData, dt);

    const presAyesByParty = getPresPartyAyeSeats(this.state, false);
    const presAyes = getPresTotalAyes(this.state, false);
    const signs = willPresSign(this.state, false);
    const presSub =
      presAyes < 51
        ? 'SHORT OF 51 · STALL'
        : signs
        ? 'WILL PASS & SIGN'
        : presAyes >= 67
        ? '2/3 VETO OVERRIDE!'
        : 'VETO THREAT (<67)';
    const presColor = presAyes >= 51 && (signs || presAyes >= 67) ? '#34d399' : '#fbbf24';

    const presData: HemicycleRenderData = {
      mode: 'presidential',
      seats: this.state.pres.seats,
      activeByParty: presAyesByParty,
      centerValue: `${presAyes} AYE`,
      centerSub: presSub,
      centerColor: presColor,
      hoveredParty: null,
    };
    this.presArc.render(presData, dt);
  }

  public renderAll(): void {
    const s = this.state;
    const isPlaying = s.screen === 'playing';
    const isTitle = s.screen === 'title';
    const isOver = s.screen === 'gameover';

    $('top-hud').classList.toggle('hidden', !isPlaying);
    $('crisis-strip').classList.toggle('hidden', !isPlaying);
    $('consoles-grid').classList.toggle('hidden', !isPlaying);
    $('title-overlay').classList.toggle('hidden', !isTitle);
    $('report-overlay').classList.toggle('hidden', !isOver);

    $('btn-mute').innerHTML = this.audio.isMuted() ? SVG_SOUND_OFF : SVG_SOUND_ON;

    if (isOver) {
      this.renderReportModal();
      return;
    }
    if (!isPlaying) return;

    const bill = getCurrentBill(s);

    // Top HUD
    $('quarter-pill').textContent = `Q${s.quarter} / ${s.maxQuarters}`;
    $('crisis-label').textContent = `QUARTER ${s.quarter} CRISIS BILL`;
    $('crisis-name').textContent = bill.title;

    $('m-parl-econ').textContent = `${s.parl.economy}%`;
    $('m-pres-econ').textContent = `${s.pres.economy}%`;
    $('m-parl-bills').textContent = `${s.parl.billsPassed}`;
    $('m-pres-bills').textContent = `${s.pres.billsPassed}`;
    $('m-parl-dead').textContent = `${s.parl.deadlockTurns}`;
    $('m-pres-dead').textContent = `${s.pres.deadlockTurns}`;
    $('m-parl-coll').textContent = `${s.parl.collapses}`;
    $('m-pres-veto').textContent = `${s.pres.vetoes}`;

    // Shared Crisis Strip
    $('bill-summary').textContent = bill.summary;
    const ideoText =
      bill.ideology < 0 ? 'Center-Left' : bill.ideology > 0 ? 'Center-Right' : 'Centrist';
    $('bill-badges').innerHTML =
      `<span class="bill-badge">${ideoText}</span>` +
      `<span class="bill-badge impact">+${bill.econBoost}% Econ</span>`;

    const shockEl = $('shock-alert');
    if (bill.shock) {
      shockEl.textContent = `${bill.shock.title}: ${bill.shock.detail}`;
      shockEl.classList.remove('hidden');
    } else {
      shockEl.classList.add('hidden');
    }

    const nextBtn = $('btn-next-quarter');
    const readyNext = this.bothResolved();
    nextBtn.classList.toggle('hidden', !readyNext);
    nextBtn.textContent =
      s.quarter >= s.maxQuarters ? 'View Final Report →' : `Advance to Q${s.quarter + 1} →`;

    // LEFT CONSOLE: PARLIAMENTARY
    $('parl-econ-val').textContent = `${s.parl.economy}%`;
    const conf = s.parl.confidence;
    $('parl-conf-val').textContent = `${conf}%`;
    const confBar = $('parl-conf-bar');
    confBar.style.width = `${conf}%`;
    confBar.classList.toggle('med', conf <= 50 && conf > 25);
    confBar.classList.toggle('low', conf <= 25);

    const parlSeats = getParlCoalitionSeats(s);
    const whipCost = getParlWhipCost(s);
    const parlSeatsEl = $('parl-seats-val');
    parlSeatsEl.textContent = `${parlSeats} / 100`;
    parlSeatsEl.className = `stat-pill-val ${parlSeats >= 51 ? 'c-good' : 'c-danger'}`;
    $('parl-friction-val').textContent = parlSeats >= 51 ? `-${whipCost} conf` : 'NO MAJ';

    this.renderParlPartyBar();

    const parlWhipBtn = $('btn-parl-whip') as HTMLButtonElement;
    const parlCompBtn = $('btn-parl-comp') as HTMLButtonElement;
    const parlSnapBtn = $('btn-parl-snap') as HTMLButtonElement;
    const parlDone = s.parl.resolvedThisQuarter;

    parlWhipBtn.disabled = parlDone || parlSeats < 51;
    parlCompBtn.disabled = parlDone || parlSeats < 51;
    parlSnapBtn.disabled = parlDone;
    $('sub-parl-whip').textContent =
      parlSeats >= 51 ? `+${bill.econBoost}% econ · -${whipCost} conf` : 'Need 51+ seats';
    $('sub-parl-comp').textContent = `+${Math.round(bill.econBoost * 0.65)}% econ · +10 conf`;

    const parlStamp = $('parl-stamp');
    const parlNote = $('parl-outcome-note');
    if (s.parl.lastOutcome) {
      parlStamp.textContent = s.parl.lastOutcome.stamp;
      parlStamp.className = `stamp-overlay ${s.parl.lastOutcome.stampClass}`;
      parlNote.textContent = s.parl.lastOutcome.note;
      parlNote.classList.remove('hidden');
    } else {
      parlStamp.classList.add('hidden');
      parlNote.classList.add('hidden');
    }

    // RIGHT CONSOLE: PRESIDENTIAL
    $('pres-econ-val').textContent = `${s.pres.economy}%`;
    const yrsLeft = (s.pres.termRemaining / 4).toFixed(1);
    $('pres-term-val').textContent = `${s.pres.termRemaining} QTRS (${yrsLeft} YR)`;
    $('pres-term-bar').style.width = `${(s.pres.termRemaining / 16) * 100}%`;

    const presAyes = getPresTotalAyes(s, false);
    const amendedAyes = getPresTotalAyes(s, true);
    const signs = willPresSign(s, false);
    const presAyeEl = $('pres-aye-val');
    presAyeEl.textContent = `${presAyes} / 100`;
    presAyeEl.className = `stat-pill-val ${presAyes >= 67 ? 'c-good' : presAyes >= 51 ? 'c-pres' : 'c-danger'}`;

    const stanceEl = $('pres-stance-val');
    if (signs) {
      stanceEl.textContent = 'WILL SIGN';
      stanceEl.className = 'stat-pill-val c-good';
    } else if (presAyes >= 67) {
      stanceEl.textContent = 'OVERRIDE';
      stanceEl.className = 'stat-pill-val c-good';
    } else {
      stanceEl.textContent = 'VETO RISK';
      stanceEl.className = 'stat-pill-val c-danger';
    }

    this.renderPresPartyBar();

    const presVoteBtn = $('btn-pres-vote') as HTMLButtonElement;
    const presAmendBtn = $('btn-pres-amend') as HTMLButtonElement;
    const presEoBtn = $('btn-pres-eo') as HTMLButtonElement;
    const presDone = s.pres.resolvedThisQuarter;

    presVoteBtn.disabled = presDone;
    presAmendBtn.disabled = presDone;
    presEoBtn.disabled = presDone;

    $('sub-pres-vote').textContent =
      presAyes < 51
        ? `Fails (${presAyes}/51 Aye)`
        : signs
        ? `Sign (+${bill.econBoost}% econ)`
        : presAyes >= 67
        ? `2/3 Override (+${bill.econBoost}%)`
        : `Vetoed (${presAyes}/67 Aye)`;
    $('sub-pres-amend').textContent = `${amendedAyes} Aye · +${Math.round(bill.econBoost * 0.6)}% econ`;

    const presStamp = $('pres-stamp');
    const presNote = $('pres-outcome-note');
    if (s.pres.lastOutcome) {
      presStamp.textContent = s.pres.lastOutcome.stamp;
      presStamp.className = `stamp-overlay ${s.pres.lastOutcome.stampClass}`;
      presNote.textContent = s.pres.lastOutcome.note;
      presNote.classList.remove('hidden');
    } else {
      presStamp.classList.add('hidden');
      presNote.classList.add('hidden');
    }
  }

  private renderParlPartyBar(): void {
    const bar = $('parl-party-bar');
    bar.innerHTML = '';
    for (const p of PARTIES) {
      const inCoalition = this.state.parl.coalition[p.id];
      const seats = this.state.parl.seats[p.id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `party-chip ${inCoalition ? 'in-coalition' : ''}`;
      btn.style.setProperty('--party-color', p.color);
      btn.disabled = this.state.parl.resolvedThisQuarter;
      btn.title = `${p.name} (${p.tagline}) — Click to toggle coalition`;
      btn.innerHTML =
        `<span class="party-chip-top"><span class="party-dot"></span>${p.shortName}</span>` +
        `<span class="party-seats">${seats}</span>` +
        `<span class="party-tag">${inCoalition ? 'IN GOV' : 'OPP'}</span>`;
      btn.addEventListener('click', () => {
        if (toggleCoalitionParty(this.state, p.id)) {
          this.audio.playSfx('click');
          this.renderAll();
        }
      });
      bar.appendChild(btn);
    }
  }

  private renderPresPartyBar(): void {
    const bar = $('pres-party-bar');
    bar.innerHTML = '';
    const ayesByParty = getPresPartyAyeSeats(this.state, false);
    for (const p of PARTIES) {
      const seats = this.state.pres.seats[p.id];
      const ayes = ayesByParty[p.id];
      const mostlyAye = ayes >= Math.ceil(seats * 0.5);
      const isPresParty = p.id === this.state.pres.presidentParty;
      const div = document.createElement('div');
      div.className = `party-chip readonly ${mostlyAye ? 'voting-aye' : 'voting-nay'}`;
      div.style.setProperty('--party-color', p.color);
      div.title = `${p.name}: ${ayes}/${seats} voting Aye${isPresParty ? ' (President\'s Party)' : ''}`;
      div.innerHTML =
        `<span class="party-chip-top"><span class="party-dot"></span>${p.shortName}</span>` +
        `<span class="party-seats">${ayes}/${seats}</span>` +
        `<span class="party-tag">${isPresParty ? '★ EXEC' : mostlyAye ? 'AYE' : 'NAY'}</span>`;
      bar.appendChild(div);
    }
  }

  private renderReportModal(): void {
    const s = this.state;
    const summary = buildComparativeSummary(s);
    $('report-headline').textContent = summary.headline;
    $('report-verdict').textContent = summary.verdict;
    $('report-takeaway').textContent = summary.takeaway;

    const rows: Array<[string, string, string]> = [
      ['Metric', 'Parliamentary', 'Presidential'],
      ['Final Economy Health', `${s.parl.economy}%`, `${s.pres.economy}%`],
      ['Crisis Bills Passed', `${s.parl.billsPassed} / ${s.maxQuarters}`, `${s.pres.billsPassed} / ${s.maxQuarters}`],
      ['Deadlock Quarters', `${s.parl.deadlockTurns}`, `${s.pres.deadlockTurns}`],
      [
        'Instability / Checks',
        `${s.parl.collapses} Snap Election${s.parl.collapses === 1 ? '' : 's'}`,
        `${s.pres.vetoes} Veto${s.pres.vetoes === 1 ? '' : 'es'} (${s.pres.vetoesOverridden} Overridden)`,
      ],
      ['Final Stability / Term', `${s.parl.confidence}% Confidence`, `${s.pres.termRemaining} Qtrs Left (Fixed)`],
    ];

    const table = $('report-table');
    table.innerHTML = '';
    rows.forEach((row, rIdx) => {
      row.forEach((cell, cIdx) => {
        const div = document.createElement('div');
        if (rIdx === 0) {
          div.className = `rt-cell rt-head ${cIdx === 1 ? 'c-parl' : cIdx === 2 ? 'c-pres' : ''}`;
        } else {
          div.className = `rt-cell ${cIdx === 0 ? 'rt-label' : cIdx === 1 ? 'c-parl' : 'c-pres'}`;
        }
        div.textContent = cell;
        table.appendChild(div);
      });
    });
  }
}
