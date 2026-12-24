import { gameAudio } from './audio';
import { BridgeRenderer } from './bridgeRenderer';
import {
  createInitialStruts,
  FREIGHT_TRUCKS,
  HEARING_QUESTIONS,
  INITIAL_AUDIT_POINTS,
  INITIAL_BUDGET,
  TRIG_REFERENCE,
  ULTRASONIC_SCAN_COST,
  VECTOR_TOLERANCE_KN,
} from './data';
import type {
  GameHandle,
  GameStateSnapshot,
  InquiryStage,
  ScreenState,
  StrutData,
} from './types';
import { renderVectorDiagram } from './vectorDiagram';

class TrussAndTestimonyGame {
  private renderer: BridgeRenderer;
  private screen: ScreenState = 'title';
  private stage: InquiryStage = 1;
  private struts: StrutData[] = createInitialStruts();
  private selectedStrutId = 'S1';

  private auditPoints = INITIAL_AUDIT_POINTS;
  private budget = INITIAL_BUDGET;
  private budgetCutTriggered = false;
  private budgetCutModalOpen = false;
  private showHeatmap = true;
  private showVectors = true;
  private showTrigRef = false;

  private activeTruckId: string | null = null;
  private truckProgress = -1;
  private truckLoadMultiplier = 1.0;

  private hearingIndex = 0;
  private hearingPassedCount = 0;
  private hearingFeedback = '';
  private hearingFeedbackOk = false;

  private retrofitProgress = 0;
  private errorShake = 0;
  private time = 0;
  private paused = false;
  private toastTimer = 0;
  private lastRafTime = 0;
  private rafId = 0;

  // DOM refs
  private hudBar: HTMLElement;
  private hudStage: HTMLElement;
  private hudAp: HTMLElement;
  private hudBudget: HTMLElement;
  private hudCutBadge: HTMLElement;
  private hudSf: HTMLElement;
  private btnHeatmap: HTMLButtonElement;
  private btnVectors: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private bridgeCanvas: HTMLCanvasElement;
  private bridgeFooter: HTMLElement;
  private strutQuickBar: HTMLElement;
  private bridgeToast: HTMLElement;
  private dossierPanel: HTMLElement;
  private titleOverlay: HTMLElement;
  private budgetCutModal: HTMLElement;
  private endModal: HTMLElement;

  constructor() {
    this.bridgeCanvas = this.mustEl<HTMLCanvasElement>('bridge-canvas');
    this.hudBar = this.mustEl('hud-bar');
    this.hudStage = this.mustEl('hud-stage');
    this.hudAp = this.mustEl('hud-ap');
    this.hudBudget = this.mustEl('hud-budget');
    this.hudCutBadge = this.mustEl('hud-cut-badge');
    this.hudSf = this.mustEl('hud-sf');
    this.btnHeatmap = this.mustEl<HTMLButtonElement>('btn-toggle-heatmap');
    this.btnVectors = this.mustEl<HTMLButtonElement>('btn-toggle-vectors');
    this.btnMute = this.mustEl<HTMLButtonElement>('btn-toggle-mute');
    this.bridgeFooter = this.mustEl('bridge-footer');
    this.strutQuickBar = this.mustEl('strut-quick-bar');
    this.bridgeToast = this.mustEl('bridge-toast');
    this.dossierPanel = this.mustEl('dossier-panel');
    this.titleOverlay = this.mustEl('title-overlay');
    this.budgetCutModal = this.mustEl('budget-cut-modal');
    this.endModal = this.mustEl('end-modal');

    this.renderer = new BridgeRenderer(this.bridgeCanvas);
    this.mustEl('workspace').classList.add('full-bridge');
    this.bindEvents();
    this.updateControlHint();
    this.renderer.resize();
    this.registerWindowHandle();
    this.syncHud();

    // Start loop after fonts are ready (or immediately if already ready)
    void document.fonts.ready.then(() => {
      this.renderer.resize();
    });

    this.lastRafTime = performance.now();
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private mustEl<T extends HTMLElement = HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing DOM element #${id}`);
    return el as T;
  }

  private updateControlHint(): void {
    const hint = document.getElementById('control-hint');
    if (!hint) return;
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    hint.textContent = isCoarse
      ? 'Tap bridge struts to inspect & adjust sliders'
      : 'Click bridge struts to inspect · Enter to start';
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.renderer.resize();
      this.redrawVectorDiagramIfPresent();
    });

    this.mustEl('btn-start').addEventListener('click', () => {
      this.startInvestigation();
    });

    this.mustEl('btn-replay').addEventListener('click', () => {
      gameAudio.playSfx('click');
      this.resetAndStart();
    });

    this.mustEl('btn-ack-cut').addEventListener('click', () => {
      gameAudio.playSfx('click');
      this.budgetCutModalOpen = false;
      this.budgetCutModal.classList.add('hidden');
      this.renderDossier();
    });

    this.btnHeatmap.addEventListener('click', () => {
      gameAudio.playSfx('click');
      this.showHeatmap = !this.showHeatmap;
      this.btnHeatmap.classList.toggle('active', this.showHeatmap);
    });

    this.btnVectors.addEventListener('click', () => {
      gameAudio.playSfx('click');
      this.showVectors = !this.showVectors;
      this.btnVectors.classList.toggle('active', this.showVectors);
    });

    this.btnMute.addEventListener('click', () => {
      void gameAudio.unlockAndStartBgm();
      const muted = gameAudio.toggleMute();
      this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
      this.btnMute.classList.toggle('active', !muted);
    });

    // Click / tap on bridge canvas to select strut
    this.bridgeCanvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      const hit = this.renderer.hitTestStrut(e.clientX, e.clientY, this.struts);
      if (hit) {
        gameAudio.playSfx('click');
        this.selectStrut(hit);
      }
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startInvestigation();
        return;
      }
      if (this.screen === 'playing' && !this.budgetCutModalOpen) {
        if (e.key === '1') this.selectStrut('S1');
        else if (e.key === '2') this.selectStrut('S2');
        else if (e.key === '3') this.selectStrut('S3');
        else if (e.key === '4') this.selectStrut('S4');
      }
    });
  }

  startInvestigation(): void {
    void gameAudio.unlockAndStartBgm();
    gameAudio.playSfx('gavel', 0.65);
    this.screen = 'playing';
    this.mustEl('workspace').classList.remove('full-bridge');
    this.titleOverlay.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
    this.bridgeFooter.classList.remove('hidden');
    this.dossierPanel.classList.remove('hidden');
    this.renderer.resize();
    this.syncHud();
    this.renderQuickBar();
    this.renderDossier();
    this.showToast('Stage 1: Resolve horizontal (Fx) & vertical (Fy) force vectors for all 4 struts.', 'info');
  }

  private resetAndStart(): void {
    this.stage = 1;
    this.struts = createInitialStruts();
    this.selectedStrutId = 'S1';
    this.auditPoints = INITIAL_AUDIT_POINTS;
    this.budget = INITIAL_BUDGET;
    this.budgetCutTriggered = false;
    this.budgetCutModalOpen = false;
    this.activeTruckId = null;
    this.truckProgress = -1;
    this.hearingIndex = 0;
    this.hearingPassedCount = 0;
    this.hearingFeedback = '';
    this.retrofitProgress = 0;
    this.errorShake = 0;
    this.endModal.classList.add('hidden');
    this.budgetCutModal.classList.add('hidden');
    this.startInvestigation();
  }

  selectStrut(id: string): void {
    if (!this.struts.some((s) => s.id === id)) return;
    this.selectedStrutId = id;
    this.renderQuickBar();
    if (this.stage === 1 || this.stage === 2) {
      this.renderDossier();
    }
  }

  private getSelectedStrut(): StrutData {
    return this.struts.find((s) => s.id === this.selectedStrutId) ?? this.struts[0];
  }

  private computeAggregateSafetyFactor(): number {
    if (this.retrofitProgress > 0.7 || this.screen === 'victory') return 2.45;
    return Math.min(...this.struts.map((s) => s.trueSafetyFactor));
  }

  private syncHud(): void {
    const stageLabels: Record<InquiryStage, string> = {
      1: 'STAGE 1/3 · FORCE VECTORS',
      2: 'STAGE 2/3 · FREIGHT & AUDIT',
      3: 'STAGE 3/3 · COUNCIL HEARING',
    };
    this.hudStage.textContent =
      this.screen === 'retrofitting' || this.screen === 'victory'
        ? 'RETROFIT CERTIFIED · COMPLETE'
        : stageLabels[this.stage];

    this.hudAp.textContent = `${this.auditPoints} AP`;
    this.hudAp.className =
      'metric-value ' +
      (this.auditPoints >= 70 ? 'ap-good' : this.auditPoints >= 40 ? 'ap-warn' : 'ap-crit');

    this.hudBudget.textContent = `$${this.budget.toLocaleString()}`;
    this.hudCutBadge.classList.toggle('hidden', !this.budgetCutTriggered);

    const sf = this.computeAggregateSafetyFactor();
    if (sf >= 1.5) {
      this.hudSf.textContent = `${sf.toFixed(2)} SAFE`;
      this.hudSf.className = 'metric-value sf-safe';
    } else if (sf >= 1.1) {
      this.hudSf.textContent = `${sf.toFixed(2)} WARN`;
      this.hudSf.className = 'metric-value sf-warn';
    } else {
      this.hudSf.textContent = `${sf.toFixed(2)} CRIT`;
      this.hudSf.className = 'metric-value sf-crit';
    }

    const muted = gameAudio.isMuted();
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
    this.btnMute.classList.toggle('active', !muted);
  }

  private showToast(msg: string, tone: 'info' | 'success' | 'error' = 'info'): void {
    this.bridgeToast.textContent = msg;
    this.bridgeToast.classList.remove('hidden', 'toast-error', 'toast-success');
    if (tone === 'error') this.bridgeToast.classList.add('toast-error');
    if (tone === 'success') this.bridgeToast.classList.add('toast-success');
    this.toastTimer = 4.2;
  }

  private renderQuickBar(): void {
    this.strutQuickBar.innerHTML = '';
    for (const s of this.struts) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'strut-pill';
      if (s.id === this.selectedStrutId) btn.classList.add('selected');

      let badge = '';
      if (this.stage === 1) {
        if (s.vectorSolved) {
          btn.classList.add('done');
          badge = '✓';
        }
      } else {
        if (s.verified) {
          btn.classList.add(s.isCritical ? 'crit' : 'done');
          badge = s.isCritical ? '!' : '✓';
        }
      }

      btn.innerHTML = `<span>${s.code}</span>${badge ? `<strong>${badge}</strong>` : ''}`;
      btn.addEventListener('click', () => {
        gameAudio.playSfx('click');
        this.selectStrut(s.id);
      });
      this.strutQuickBar.appendChild(btn);
    }
  }

  private renderDossier(): void {
    if (this.stage === 1) {
      this.renderStage1Dossier();
    } else if (this.stage === 2) {
      this.renderStage2Dossier();
    } else {
      this.renderStage3Dossier();
    }
  }

  // =========================================================================
  // STAGE 1: FORCE VECTOR RECONSTRUCTION (TRIGONOMETRY)
  // =========================================================================
  private renderStage1Dossier(): void {
    const s = this.getSelectedStrut();
    const solvedCount = this.struts.filter((st) => st.vectorSolved).length;

    this.dossierPanel.innerHTML = `
      <div class="dossier-header">
        <div class="dossier-kicker">STAGE 1 OF 3 · TRIGONOMETRY RECONSTRUCTION (${solvedCount}/4)</div>
        <div class="dossier-title">${s.code}: ${s.name}</div>
        <div class="dossier-sub">${s.jointLabel} · Resolve F into horizontal &amp; vertical components.</div>
      </div>

      <div class="card-box">
        <div class="stat-row"><span>Applied Axial Load (F)</span><strong>${s.loadKN} kN</strong></div>
        <div class="stat-row"><span>Strut Elevation Angle (θ)</span><strong>${s.angleDeg}°</strong></div>
        <div class="stat-row"><span>Equations</span><strong>Fx = F·cos(θ) · Fy = F·sin(θ)</strong></div>
      </div>

      <div class="vector-canvas-wrap">
        <canvas id="vector-canvas"></canvas>
      </div>

      <div class="card-box">
        <div class="slider-group">
          <div class="slider-header">
            <span style="color:#38bdf8">Horizontal Fx = F·cos(${s.angleDeg}°)</span>
            <strong id="val-fx">${s.playerFx} kN</strong>
          </div>
          <div class="slider-controls">
            <button type="button" class="nudge-btn" id="fx-dec" ${s.vectorSolved ? 'disabled' : ''}>−</button>
            <input type="range" id="slider-fx" min="0" max="${s.loadKN}" step="1" value="${s.playerFx}" ${s.vectorSolved ? 'disabled' : ''} />
            <button type="button" class="nudge-btn" id="fx-inc" ${s.vectorSolved ? 'disabled' : ''}>+</button>
          </div>
        </div>

        <div class="slider-group">
          <div class="slider-header">
            <span style="color:#f472b6">Vertical Fy = F·sin(${s.angleDeg}°)</span>
            <strong id="val-fy">${s.playerFy} kN</strong>
          </div>
          <div class="slider-controls">
            <button type="button" class="nudge-btn" id="fy-dec" ${s.vectorSolved ? 'disabled' : ''}>−</button>
            <input type="range" id="slider-fy" min="0" max="${s.loadKN}" step="1" value="${s.playerFy}" ${s.vectorSolved ? 'disabled' : ''} />
            <button type="button" class="nudge-btn" id="fy-inc" ${s.vectorSolved ? 'disabled' : ''}>+</button>
          </div>
        </div>
      </div>

      <button type="button" class="btn-secondary" id="btn-trig-ref" style="min-height:36px;padding:6px 10px;font-size:12px;">
        ${this.showTrigRef ? 'HIDE TRIG REFERENCE TABLE' : 'SHOW TRIG REFERENCE TABLE (cos / sin)'}
      </button>

      ${
        this.showTrigRef
          ? `<div class="trig-ref">
              ${TRIG_REFERENCE.map(
                (t) => `<div><strong>${t.deg}°</strong><span>cos ${t.cos}</span><span>sin ${t.sin}</span></div>`
              ).join('')}
            </div>`
          : ''
      }

      ${
        s.vectorSolved
          ? `<div class="card-box" style="border-color: rgba(52,211,153,0.5);">
              <div class="stat-row"><span>VECTOR LOCKED</span><strong class="text-success">${s.axialType.toUpperCase()}</strong></div>
              <div class="stat-row"><span>Verified Components</span><strong>Fx ${s.targetFx} kN · Fy ${s.targetFy} kN</strong></div>
            </div>`
          : `<button type="button" class="btn-primary" id="btn-lock-vector">LOCK VECTOR CALCULATION</button>`
      }

      ${
        solvedCount === this.struts.length
          ? `<button type="button" class="btn-success" id="btn-to-stage2">PROCEED TO STAGE 2: FREIGHT AUDIT →</button>`
          : ''
      }
    `;

    this.redrawVectorDiagramIfPresent();

    const updateFx = (val: number) => {
      s.playerFx = Math.max(0, Math.min(s.loadKN, val));
      const lbl = document.getElementById('val-fx');
      const sl = document.getElementById('slider-fx') as HTMLInputElement | null;
      if (lbl) lbl.textContent = `${s.playerFx} kN`;
      if (sl) sl.value = String(s.playerFx);
      this.redrawVectorDiagramIfPresent();
    };

    const updateFy = (val: number) => {
      s.playerFy = Math.max(0, Math.min(s.loadKN, val));
      const lbl = document.getElementById('val-fy');
      const sl = document.getElementById('slider-fy') as HTMLInputElement | null;
      if (lbl) lbl.textContent = `${s.playerFy} kN`;
      if (sl) sl.value = String(s.playerFy);
      this.redrawVectorDiagramIfPresent();
    };

    document.getElementById('slider-fx')?.addEventListener('input', (e) => {
      updateFx(Number((e.target as HTMLInputElement).value));
    });
    document.getElementById('slider-fy')?.addEventListener('input', (e) => {
      updateFy(Number((e.target as HTMLInputElement).value));
    });
    document.getElementById('fx-dec')?.addEventListener('click', () => updateFx(s.playerFx - 1));
    document.getElementById('fx-inc')?.addEventListener('click', () => updateFx(s.playerFx + 1));
    document.getElementById('fy-dec')?.addEventListener('click', () => updateFy(s.playerFy - 1));
    document.getElementById('fy-inc')?.addEventListener('click', () => updateFy(s.playerFy + 1));

    document.getElementById('btn-trig-ref')?.addEventListener('click', () => {
      gameAudio.playSfx('click');
      this.showTrigRef = !this.showTrigRef;
      this.renderDossier();
    });

    document.getElementById('btn-lock-vector')?.addEventListener('click', () => {
      this.verifyVectorCalculation(s);
    });

    document.getElementById('btn-to-stage2')?.addEventListener('click', () => {
      gameAudio.playSfx('gavel', 0.65);
      this.stage = 2;
      this.selectedStrutId = 'S1';
      this.syncHud();
      this.renderQuickBar();
      this.renderDossier();
      this.showToast('Stage 2: Run freight trucks & classify each strut’s Safety Factor (SF ≥ 1.50).', 'info');
    });
  }

  private redrawVectorDiagramIfPresent(): void {
    const vc = document.getElementById('vector-canvas') as HTMLCanvasElement | null;
    if (vc && this.stage === 1) {
      renderVectorDiagram(vc, this.getSelectedStrut());
    }
  }

  private verifyVectorCalculation(s: StrutData): void {
    const errX = Math.abs(s.playerFx - s.targetFx);
    const errY = Math.abs(s.playerFy - s.targetFy);

    if (errX <= VECTOR_TOLERANCE_KN && errY <= VECTOR_TOLERANCE_KN) {
      s.vectorSolved = true;
      s.playerFx = s.targetFx;
      s.playerFy = s.targetFy;
      this.auditPoints = Math.min(120, this.auditPoints + 5);
      gameAudio.playSfx('lock', 0.8);
      this.renderer.spawnSparks(s.id, s.axialType === 'compression' ? '#fb7185' : '#38bdf8', 18);
      this.showToast(
        `${s.code} Locked! ${s.axialType.toUpperCase()} verified (Fx=${s.targetFx}, Fy=${s.targetFy} kN).`,
        'success'
      );

      // Auto-advance selection to next unsolved strut
      const next = this.struts.find((st) => !st.vectorSolved);
      if (next) this.selectedStrutId = next.id;

      this.syncHud();
      this.renderQuickBar();
      this.renderDossier();
    } else {
      this.applyAuditPenalty(15);
      const hintX =
        errX > VECTOR_TOLERANCE_KN
          ? s.playerFx > s.targetFx
            ? 'Fx too high'
            : 'Fx too low'
          : 'Fx accurate';
      const hintY =
        errY > VECTOR_TOLERANCE_KN
          ? s.playerFy > s.targetFy
            ? 'Fy too high'
            : 'Fy too low'
          : 'Fy accurate';
      this.showToast(`Vector mismatch (-15 AP): ${hintX}, ${hintY}. Check cos/sin(θ).`, 'error');
    }
  }

  // =========================================================================
  // STAGE 2: FREIGHT LOAD & SAFETY FACTOR VERIFICATION + BUDGET CUT
  // =========================================================================
  private renderStage2Dossier(): void {
    const s = this.getSelectedStrut();
    const verifiedCount = this.struts.filter((st) => st.verified).length;
    const canAffordScan = this.budget >= ULTRASONIC_SCAN_COST;

    this.dossierPanel.innerHTML = `
      <div class="dossier-header">
        <div class="dossier-kicker">STAGE 2 OF 3 · FREIGHT &amp; SAFETY AUDIT (${verifiedCount}/4)</div>
        <div class="dossier-title">${s.code}: ${s.name}</div>
        <div class="dossier-sub">Safe civic code requires Safety Factor SF = Yield / Load ≥ 1.50.</div>
      </div>

      <div class="card-box">
        <div class="dossier-kicker">1. HEAVY FREIGHT LOAD TEST</div>
        <div class="truck-list">
          ${FREIGHT_TRUCKS.map(
            (t) => `
            <button type="button" class="truck-btn" data-truck="${t.id}" ${this.truckProgress >= 0 ? 'disabled' : ''}>
              <div>
                <strong>${t.name}</strong>
                <small>${t.description}</small>
              </div>
              <span class="truck-cost">${t.cost === 0 ? 'FREE' : '$' + t.cost.toLocaleString()}</span>
            </button>`
          ).join('')}
        </div>
      </div>

      <div class="card-box">
        <div class="dossier-kicker">2. DEFERRED MAINTENANCE LEDGER (${s.code})</div>
        <div class="stat-row"><span>Axial Stress Type</span><strong class="${s.axialType === 'compression' ? 'text-danger' : ''}">${s.axialType.toUpperCase()}</strong></div>
        <div class="stat-row"><span>Last Full Inspection</span><strong class="${s.yearsDeferred >= 10 ? 'text-danger' : 'text-success'}">${s.lastInspectionYear} (${s.yearsDeferred} yrs ago)</strong></div>
        <div class="stat-row"><span>Peak 48T Freight Load</span><strong>${s.peakFreightLoadKN} kN</strong></div>
        <div class="stat-row"><span>Nominal Steel Yield</span><strong>${s.nominalYieldKN} kN</strong></div>
        <p style="font-size:12px;color:#cbd5e1;line-height:1.35;margin-top:2px;">
          Field Note: ${s.corrosionNote}
        </p>

        ${
          s.scanned || s.verified
            ? `<div style="border-top:1px solid rgba(148,163,184,0.2);padding-top:6px;margin-top:2px;">
                <div class="stat-row"><span>Actual Remaining Yield</span><strong>${s.actualYieldKN} kN</strong></div>
                <div class="stat-row">
                  <span>Measured Safety Factor</span>
                  <strong class="${s.isCritical ? 'text-danger' : 'text-success'}">${s.trueSafetyFactor.toFixed(2)} (${s.isCritical ? 'CRITICAL < 1.5' : 'SAFE ≥ 1.5'})</strong>
                </div>
              </div>`
            : `<button type="button" class="btn-secondary" id="btn-scan-strut" ${canAffordScan ? '' : 'disabled'}>
                ULTRASONIC CRACK SCAN ($${ULTRASONIC_SCAN_COST.toLocaleString()})
              </button>
              ${
                !canAffordScan
                  ? `<span style="font-size:11px;color:#fbbf24;font-family:var(--font-mono);">Insufficient funds — classify using Maintenance Ledger &amp; Heatmap!</span>`
                  : ''
              }`
        }
      </div>

      ${
        s.verified
          ? `<div class="card-box" style="border-color:${s.isCritical ? 'rgba(244,63,94,0.6)' : 'rgba(52,211,153,0.6)'}">
              <div class="stat-row">
                <span>AUDIT CLASSIFICATION</span>
                <strong class="${s.isCritical ? 'text-danger' : 'text-success'}">${s.isCritical ? 'FLAGGED CRITICAL' : 'CERTIFIED SAFE'}</strong>
              </div>
            </div>`
          : `<div class="card-box">
              <div class="dossier-kicker">3. CLASSIFY ${s.code} FOR COUNCIL LEDGER</div>
              <div class="btn-row">
                <button type="button" class="btn-success" id="btn-mark-safe">PASS (SF ≥ 1.5)</button>
                <button type="button" class="btn-danger" id="btn-mark-crit">FLAG CRITICAL</button>
              </div>
            </div>`
      }

      ${
        verifiedCount === this.struts.length
          ? `<button type="button" class="btn-primary" id="btn-to-stage3">CONVENE CITY COUNCIL HEARING →</button>`
          : ''
      }
    `;

    this.dossierPanel.querySelectorAll<HTMLButtonElement>('[data-truck]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const truckId = btn.dataset.truck;
        if (truckId) this.launchFreightTruck(truckId);
      });
    });

    document.getElementById('btn-scan-strut')?.addEventListener('click', () => {
      this.scanStrut(s);
    });

    document.getElementById('btn-mark-safe')?.addEventListener('click', () => {
      this.classifyStrut(s, false);
    });

    document.getElementById('btn-mark-crit')?.addEventListener('click', () => {
      this.classifyStrut(s, true);
    });

    document.getElementById('btn-to-stage3')?.addEventListener('click', () => {
      gameAudio.playSfx('gavel', 0.8);
      this.stage = 3;
      this.hearingIndex = 0;
      this.hearingFeedback = '';
      this.syncHud();
      this.renderQuickBar();
      this.renderDossier();
      this.showToast('Stage 3: Testify before the Civic Safety Panel using your audit data.', 'info');
    });
  }

  private launchFreightTruck(truckId: string): void {
    const spec = FREIGHT_TRUCKS.find((t) => t.id === truckId);
    if (!spec) return;
    if (this.budget < spec.cost) {
      gameAudio.playSfx('error');
      this.showToast('Insufficient budget for that freight closure test.', 'error');
      return;
    }
    this.budget -= spec.cost;
    this.activeTruckId = spec.id;
    this.truckLoadMultiplier = spec.loadMultiplier;
    this.truckProgress = -0.2;
    this.showHeatmap = true;
    this.btnHeatmap.classList.add('active');
    gameAudio.playSfx('truck', 0.8);
    this.syncHud();
    this.renderDossier();
    this.showToast(`${spec.name} crossing span — observe red compression spikes on S1 & S4!`, 'info');
  }

  private scanStrut(s: StrutData): void {
    if (s.scanned || this.budget < ULTRASONIC_SCAN_COST) return;
    this.budget -= ULTRASONIC_SCAN_COST;
    s.scanned = true;
    gameAudio.playSfx(s.isCritical ? 'alarm' : 'lock', 0.75);
    if (s.isCritical) {
      this.renderer.spawnSparks(s.id, '#f43f5e', 16);
      this.showToast(`${s.code} SCAN ALERT: Remaining yield ${s.actualYieldKN} kN → SF ${s.trueSafetyFactor.toFixed(2)} (CRITICAL)!`, 'error');
    } else {
      this.renderer.spawnSparks(s.id, '#38bdf8', 12);
      this.showToast(`${s.code} Scan Clear: SF ${s.trueSafetyFactor.toFixed(2)} meets 1.50 code.`, 'success');
    }
    this.syncHud();
    this.renderDossier();
    this.maybeTriggerBudgetCut();
  }

  private classifyStrut(s: StrutData, flaggedCritical: boolean): void {
    s.verified = true;
    s.playerFlaggedCritical = flaggedCritical;
    if (flaggedCritical === s.isCritical) {
      this.auditPoints = Math.min(120, this.auditPoints + 5);
      gameAudio.playSfx('lock', 0.75);
      this.showToast(
        `${s.code} Audit Confirmed (${s.isCritical ? 'CRITICAL' : 'SAFE'}, SF ${s.trueSafetyFactor.toFixed(2)}).`,
        'success'
      );
    } else {
      this.applyAuditPenalty(20);
      this.showToast(
        `Misclassified ${s.code} (-20 AP)! True SF is ${s.trueSafetyFactor.toFixed(2)} (${s.isCritical ? 'CRITICAL' : 'SAFE'}).`,
        'error'
      );
    }

    const next = this.struts.find((st) => !st.verified);
    if (next) this.selectedStrutId = next.id;

    this.syncHud();
    this.renderQuickBar();
    this.renderDossier();
    this.maybeTriggerBudgetCut();
  }

  private maybeTriggerBudgetCut(): void {
    if (this.budgetCutTriggered || this.screen !== 'playing') return;
    const progress = this.struts.filter((s) => s.scanned || s.verified).length;
    if (progress >= 2 && this.struts.some((s) => !s.verified)) {
      this.budgetCutTriggered = true;
      const prev = this.budget;
      this.budget = Math.floor(this.budget * 0.5 / 1000) * 1000;
      this.budgetCutModalOpen = true;
      this.mustEl('cut-prev').textContent = `$${prev.toLocaleString()}`;
      this.mustEl('cut-next').textContent = `$${this.budget.toLocaleString()}`;
      this.budgetCutModal.classList.remove('hidden');
      gameAudio.playSfx('alarm', 0.85);
      this.syncHud();
    }
  }

  // =========================================================================
  // STAGE 3: CITY COUNCIL BUDGET HEARING & RETROFIT
  // =========================================================================
  private renderStage3Dossier(): void {
    const q = HEARING_QUESTIONS[this.hearingIndex];
    if (!q) return;

    this.dossierPanel.innerHTML = `
      <div class="dossier-header">
        <div class="dossier-kicker">STAGE 3 OF 3 · COUNCIL TESTIMONY (${this.hearingIndex + 1}/${HEARING_QUESTIONS.length})</div>
        <div class="dossier-title">Civic Safety Panel Hearing</div>
      </div>

      <div class="card-box">
        <div class="speaker-bar">
          <img src="assets/sprites/council_chair_portrait.png" alt="${q.speaker}" class="speaker-portrait" />
          <div>
            <strong style="font-size:14px;">${q.speaker}</strong>
            <div style="font-size:11px;color:var(--amber);font-family:var(--font-mono);">${q.role}</div>
          </div>
        </div>
        <p class="hearing-prompt">“${q.prompt}”</p>
      </div>

      ${
        this.hearingFeedback
          ? `<div class="card-box" style="border-color:${this.hearingFeedbackOk ? 'var(--green)' : 'var(--red)'};">
              <div style="font-size:12.5px;line-height:1.4;color:${this.hearingFeedbackOk ? '#a7f3d0' : '#fecdd3'};">
                ${this.hearingFeedback}
              </div>
            </div>`
          : ''
      }

      <div style="display:flex;flex-direction:column;gap:7px;">
        ${q.choices
          .map(
            (c) => `
            <button type="button" class="choice-btn" data-choice="${c.id}">
              <strong>${c.label}</strong>
              <span>${c.detail}</span>
            </button>`
          )
          .join('')}
      </div>

      <div class="card-box">
        <div class="dossier-kicker">ATTACHED AUDIT LEDGER (EVIDENCE)</div>
        <table class="ledger-mini">
          <thead>
            <tr><th>STRUT</th><th>LOAD</th><th>TYPE</th><th>SF</th><th>STATUS</th></tr>
          </thead>
          <tbody>
            ${this.struts
              .map(
                (s) => `
                <tr>
                  <td><strong>${s.code}</strong></td>
                  <td>${s.loadKN}kN</td>
                  <td>${s.axialType === 'compression' ? 'COMP' : 'TENS'}</td>
                  <td class="${s.isCritical ? 'text-danger' : 'text-success'}">${s.trueSafetyFactor.toFixed(2)}</td>
                  <td class="${s.isCritical ? 'text-danger' : 'text-success'}">${s.isCritical ? 'CRIT' : 'SAFE'}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    this.dossierPanel.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const choiceId = btn.dataset.choice;
        const choice = q.choices.find((c) => c.id === choiceId);
        if (!choice) return;
        this.submitHearingAnswer(choice.isCorrect, choice.feedback);
      });
    });
  }

  private submitHearingAnswer(isCorrect: boolean, feedback: string): void {
    this.hearingFeedback = feedback;
    this.hearingFeedbackOk = isCorrect;

    if (isCorrect) {
      this.hearingPassedCount++;
      this.auditPoints = Math.min(120, this.auditPoints + 10);
      gameAudio.playSfx('gavel', 0.85);
      this.syncHud();

      if (this.hearingIndex + 1 < HEARING_QUESTIONS.length) {
        this.hearingIndex++;
        this.showToast('Testimony accepted by Civic Safety Panel (+10 AP).', 'success');
        this.renderDossier();
      } else {
        this.beginRetrofitSequence();
      }
    } else {
      this.applyAuditPenalty(20);
      this.showToast('Council challenge failed (-20 AP). Cite your audit ledger!', 'error');
      if (this.screen === 'playing') {
        this.renderDossier();
      }
    }
  }

  private beginRetrofitSequence(): void {
    this.screen = 'retrofitting';
    this.retrofitProgress = 0;
    this.truckProgress = -0.22;
    this.truckLoadMultiplier = 1.0;
    gameAudio.playSfx('retrofit', 0.9);
    this.renderer.spawnSparks('S1', '#34d399', 26);
    this.renderer.spawnSparks('S4', '#34d399', 26);
    this.showToast('FUNDING APPROVED! Installing Grade-50 Steel Retrofit on S1 & S4...', 'success');
    this.syncHud();
    this.dossierPanel.innerHTML = `
      <div class="dossier-header">
        <div class="dossier-kicker">RETROFIT IN PROGRESS</div>
        <div class="dossier-title">Grade-50 Steel Span Upgrade</div>
        <div class="dossier-sub">Replacing fatigued end-portal struts S1 &amp; S4 and certifying freight clearance...</div>
      </div>
      <div class="card-box" style="border-color: var(--green);">
        <div class="stat-row"><span>Bond Authorized</span><strong class="text-success">$3,800,000</strong></div>
        <div class="stat-row"><span>Target Safety Factor</span><strong class="text-success">2.45 (CERTIFIED)</strong></div>
        <div class="stat-row"><span>Inspection Covenant</span><strong>Annual Ring-Fenced</strong></div>
      </div>
    `;
  }

  private applyAuditPenalty(points: number): void {
    this.auditPoints = Math.max(0, this.auditPoints - points);
    this.errorShake = 1.0;
    gameAudio.playSfx('error', 0.85);
    this.renderer.spawnSparks(this.selectedStrutId, '#f43f5e', 14);
    this.syncHud();

    if (this.auditPoints <= 0) {
      this.triggerGameOver();
    }
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    gameAudio.playSfx('alarm', 0.9);
    this.mustEl('end-stamp').textContent = 'INQUIRY TERMINATED // STRUCTURAL FAILURE';
    this.mustEl('end-title').textContent = 'AUDIT FAILED';
    this.mustEl('end-summary').textContent =
      'Repeated calculation and testimony errors eroded Council confidence. Without emergency retrofit funding, the Millbrook River Truss suffered critical gusset failure under heavy freight.';
    this.mustEl('end-stats').innerHTML = `
      <div class="end-stat"><span>AUDIT POINTS</span><strong class="text-danger">0 AP</strong></div>
      <div class="end-stat"><span>STAGE REACHED</span><strong>${this.stage} / 3</strong></div>
      <div class="end-stat"><span>SAFETY FACTOR</span><strong class="text-danger">0.84 FAIL</strong></div>
    `;
    this.endModal.classList.remove('hidden');
  }

  private triggerVictory(): void {
    this.screen = 'victory';
    for (const s of this.struts) s.retrofitted = true;
    this.syncHud();
    const grade = this.auditPoints >= 100 ? 'S' : this.auditPoints >= 80 ? 'A' : 'B';

    this.mustEl('end-stamp').textContent = 'CIVIC SAFETY BOARD // RETROFIT CERTIFIED';
    this.mustEl('end-title').textContent = 'BRIDGE RETROFITTED & FUNDED';
    this.mustEl('end-summary').textContent =
      'Your trigonometric vector reconstruction and disciplined budget audit secured $3.8M for Grade-50 steel retrofits on S1 and S4. The Millbrook River Truss is now certified safe for 50-year heavy freight service.';
    this.mustEl('end-stats').innerHTML = `
      <div class="end-stat"><span>FINAL GRADE</span><strong class="text-success">${grade}</strong></div>
      <div class="end-stat"><span>AUDIT POINTS</span><strong>${this.auditPoints} AP</strong></div>
      <div class="end-stat"><span>SAFETY FACTOR</span><strong class="text-success">2.45 SAFE</strong></div>
    `;
    this.endModal.classList.remove('hidden');
  }

  // =========================================================================
  // SIMULATION STEP & MAIN LOOP
  // =========================================================================
  step(dt: number): void {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.time += clampedDt;

    if (this.errorShake > 0) {
      this.errorShake = Math.max(0, this.errorShake - clampedDt * 2.8);
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= clampedDt;
      if (this.toastTimer <= 0) {
        this.bridgeToast.classList.add('hidden');
      }
    }

    // Freight truck crossing animation
    if (this.truckProgress >= -0.25 && this.truckProgress <= 1.25) {
      this.truckProgress += clampedDt * 0.28;
      // Trigger subtle warning sparks when crossing un-retrofitted critical struts
      if (this.screen === 'playing' && this.retrofitProgress < 0.5) {
        if (Math.abs(this.truckProgress - 0.14) < 0.015) {
          this.renderer.spawnSparks('S1', '#f43f5e', 10);
        }
        if (Math.abs(this.truckProgress - 0.86) < 0.015) {
          this.renderer.spawnSparks('S4', '#f43f5e', 10);
        }
      }
      if (this.truckProgress > 1.25) {
        this.truckProgress = -1;
        this.activeTruckId = null;
        if (this.screen === 'playing' && this.stage === 2) {
          this.renderDossier();
        }
      }
    }

    // Retrofit visual upgrade sequence
    if (this.screen === 'retrofitting') {
      this.retrofitProgress = Math.min(1, this.retrofitProgress + clampedDt * 0.34);
      if (this.retrofitProgress >= 0.4 && !this.struts[0].retrofitted) {
        this.struts[0].retrofitted = true;
        this.renderer.spawnSparks('S1', '#34d399', 24);
      }
      if (this.retrofitProgress >= 0.65 && !this.struts[3].retrofitted) {
        this.struts[3].retrofitted = true;
        this.renderer.spawnSparks('S4', '#34d399', 24);
      }
      if (this.retrofitProgress >= 1) {
        this.triggerVictory();
      }
    }

    this.renderer.updateSparks(clampedDt);
  }

  private renderFrame(): void {
    this.renderer.render({
      screen: this.screen,
      stage: this.stage,
      struts: this.struts,
      selectedStrutId: this.selectedStrutId,
      showHeatmap: this.showHeatmap,
      showVectors: this.showVectors,
      truckProgress: this.truckProgress,
      truckLoadMultiplier: this.truckLoadMultiplier,
      retrofitProgress: this.retrofitProgress,
      errorShake: this.errorShake,
      time: this.time,
    });
  }

  private loop(now: number): void {
    const dt = (now - this.lastRafTime) / 1000;
    this.lastRafTime = now;
    if (!this.paused) {
      this.step(dt);
    }
    this.renderFrame();
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private getSnapshot(): GameStateSnapshot {
    const anchor = this.renderer.getSelectedStrutAnchor(this.selectedStrutId, this.struts);
    const mappedScreen =
      this.screen === 'victory' ? 'gameover' : this.screen === 'retrofitting' ? 'playing' : this.screen;
    return {
      screen: mappedScreen,
      stage: this.stage,
      score: this.auditPoints,
      auditPoints: this.auditPoints,
      maxAuditPoints: 120,
      budget: this.budget,
      budgetCutTriggered: this.budgetCutTriggered,
      safetyFactor: this.computeAggregateSafetyFactor(),
      selectedStrutId: this.selectedStrutId,
      showHeatmap: this.showHeatmap,
      showVectors: this.showVectors,
      hearingIndex: this.hearingIndex,
      hearingPassedCount: this.hearingPassedCount,
      activeTruckId: this.activeTruckId,
      truckProgress: this.truckProgress,
      retrofitProgress: this.retrofitProgress,
      lives: Math.max(0, Math.ceil(this.auditPoints / 20)),
      player: {
        x: Math.round(anchor.x),
        y: Math.round(anchor.y),
        selectedStrut: this.selectedStrutId,
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state(): GameStateSnapshot {
        return self.getSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
        self.renderFrame();
      },
      pause(): void {
        self.paused = true;
      },
      resume(): void {
        self.paused = false;
        self.lastRafTime = performance.now();
      },
      startInvestigation(): void {
        self.startInvestigation();
      },
      selectStrut(id: string): void {
        self.selectStrut(id);
      },
      setStageForTest(stage: InquiryStage): void {
        if (self.screen === 'title') self.startInvestigation();
        self.stage = stage;
        if (stage >= 2) {
          for (const s of self.struts) {
            s.vectorSolved = true;
            s.playerFx = s.targetFx;
            s.playerFy = s.targetFy;
          }
        }
        if (stage >= 3) {
          for (const s of self.struts) {
            s.scanned = true;
            s.verified = true;
            s.playerFlaggedCritical = s.isCritical;
          }
        }
        self.syncHud();
        self.renderQuickBar();
        self.renderDossier();
      },
    };
    window.game = handle;
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
  }
}

new TrussAndTestimonyGame();
