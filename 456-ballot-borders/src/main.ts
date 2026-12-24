import { SoundController } from './audio';
import { ElectoralCollegeController } from './electoralView';
import { HexMapRenderer } from './mapRenderer';
import { autoStraightenOneBorder, evaluateMap } from './metrics';
import { DISTRICT_COLORS, instantiateScenarioHexes, SCENARIOS } from './scenarios';
import type { AppScreen, HexCell, MapMetrics, ScenarioDef, StraightenResult, ViewMode } from './types';

class BallotBordersApp {
  private screen: AppScreen = 'title';
  private mode: ViewMode = 'redistrict';
  private scenarioIndex = 0;
  private scenario: ScenarioDef = SCENARIOS[0];
  private hexes: HexCell[] = [];
  private metrics!: MapMetrics;
  private selectedDistrict = 1;
  private isPainting = false;
  private paintModeDistrict = 1;
  private lastPaintedHexId: string | null = null;
  private elapsedSec = 0;
  private wavesTriggered = 0;
  private autoStraightenCount = 0;
  private certifiedScenarios = new Set<string>();
  private score = 0;
  private paused = false;
  private thinIdleTimer = 0;
  private lastValidDistricts = new Set<number>();
  private lastWarnState = false;
  private toastTimer = 0;

  private sound = new SoundController();
  private renderer!: HexMapRenderer;
  private ecController!: ElectoralCollegeController;
  private canvas!: HTMLCanvasElement;

  // DOM refs
  private titleOverlay!: HTMLElement;
  private redistrictView!: HTMLElement;
  private electoralView!: HTMLElement;
  private tabRedistrict!: HTMLButtonElement;
  private tabElectoral!: HTMLButtonElement;
  private scenarioTabsEl!: HTMLElement;
  private brushBarEl!: HTMLElement;
  private districtListEl!: HTMLElement;
  private popVoteBarBlue!: HTMLElement;
  private popVoteText!: HTMLElement;
  private seatBarBlue!: HTMLElement;
  private seatBarText!: HTMLElement;
  private distortionNoteEl!: HTMLElement;
  private compactScoreEl!: HTMLElement;
  private compactGradeEl!: HTMLElement;
  private compactFillEl!: HTMLElement;
  private geometryWarnEl!: HTMLElement;
  private briefingEl!: HTMLElement;
  private toastEl!: HTMLElement;
  private waveBtn!: HTMLButtonElement;
  private certifyBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private certModal!: HTMLElement;
  private certBodyEl!: HTMLElement;
  private scoreEl!: HTMLElement;

  private rafId = 0;
  private lastFrameMs = 0;

  public async init(): Promise<void> {
    this.bindDom();
    this.renderer = new HexMapRenderer(this.canvas);
    this.ecController = new ElectoralCollegeController(this.electoralView, () => {
      this.sound.unlockAndStartBgm();
      this.sound.play('tab');
    });

    await this.sound.preload();
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    this.loadScenarioById(SCENARIOS[0].id, false);
    this.bindEvents();
    this.registerWindowHandle();
    this.handleResize();

    this.lastFrameMs = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - this.lastFrameMs) / 1000));
      this.lastFrameMs = now;
      if (!this.paused) {
        this.step(dt);
      }
      this.renderer.render(this.hexes, this.metrics, this.selectedDistrict);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  private bindDom(): void {
    this.canvas = document.getElementById('hex-canvas') as HTMLCanvasElement;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.redistrictView = document.getElementById('redistrict-view')!;
    this.electoralView = document.getElementById('electoral-view')!;
    this.tabRedistrict = document.getElementById('tab-redistrict') as HTMLButtonElement;
    this.tabElectoral = document.getElementById('tab-electoral') as HTMLButtonElement;
    this.scenarioTabsEl = document.getElementById('scenario-tabs')!;
    this.brushBarEl = document.getElementById('brush-bar')!;
    this.districtListEl = document.getElementById('district-list')!;
    this.popVoteBarBlue = document.getElementById('pop-vote-blue')!;
    this.popVoteText = document.getElementById('pop-vote-text')!;
    this.seatBarBlue = document.getElementById('seat-bar-blue')!;
    this.seatBarText = document.getElementById('seat-bar-text')!;
    this.distortionNoteEl = document.getElementById('distortion-note')!;
    this.compactScoreEl = document.getElementById('compact-score')!;
    this.compactGradeEl = document.getElementById('compact-grade')!;
    this.compactFillEl = document.getElementById('compact-fill')!;
    this.geometryWarnEl = document.getElementById('geometry-warn')!;
    this.briefingEl = document.getElementById('scenario-briefing')!;
    this.toastEl = document.getElementById('editorial-toast')!;
    this.waveBtn = document.getElementById('btn-wave') as HTMLButtonElement;
    this.certifyBtn = document.getElementById('btn-certify') as HTMLButtonElement;
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
    this.certModal = document.getElementById('cert-modal')!;
    this.certBodyEl = document.getElementById('cert-body')!;
    this.scoreEl = document.getElementById('hud-score')!;
  }

  private bindEvents(): void {
    const startBtn = document.getElementById('btn-start-game') as HTMLButtonElement;
    const startGame = () => {
      if (this.screen === 'playing') return;
      this.screen = 'playing';
      document.body.classList.remove('on-title');
      this.titleOverlay.classList.add('hidden');
      this.sound.unlockAndStartBgm();
      this.sound.play('tab');
      requestAnimationFrame(() => this.handleResize());
      this.showToast('Select a district brush (1–4) and drag across hexes to draw fair borders.', 'info', 4.5);
    };
    startBtn.addEventListener('click', startGame);
    this.titleOverlay.addEventListener('click', (e) => {
      if (e.target === this.titleOverlay) startGame();
    });

    this.tabRedistrict.addEventListener('click', () => this.setMode('redistrict'));
    this.tabElectoral.addEventListener('click', () => this.setMode('electoral'));

    document.getElementById('btn-straighten')!.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.runAutoStraighten(false);
    });

    this.waveBtn.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      if (!this.triggerNextWave()) {
        this.showToast('All suburban census waves for this scenario have arrived.', 'info', 3);
      }
    });

    document.getElementById('btn-reset')!.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.play('tab');
      this.loadScenarioById(this.scenario.id, true);
      this.showToast(`Reset ${this.scenario.name}.`, 'info', 2.5);
    });

    this.certifyBtn.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.attemptCertify();
    });

    this.muteBtn.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      const muted = this.sound.toggleMute();
      this.muteBtn.textContent = muted ? 'Sound: Off' : 'Sound: On';
      this.muteBtn.setAttribute('aria-pressed', String(muted));
    });

    document.getElementById('btn-cert-next')!.addEventListener('click', () => {
      this.certModal.classList.add('hidden');
      this.sound.play('tab');
      const nextIdx = (this.scenarioIndex + 1) % SCENARIOS.length;
      this.loadScenarioById(SCENARIOS[nextIdx].id, true);
    });

    document.getElementById('btn-cert-ec')!.addEventListener('click', () => {
      this.certModal.classList.add('hidden');
      this.setMode('electoral');
    });

    document.getElementById('btn-cert-close')!.addEventListener('click', () => {
      this.certModal.classList.add('hidden');
      this.sound.play('tab');
    });

    // Pointer / Touch drag-to-paint on the Hex Canvas
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing' || this.mode !== 'redistrict') return;
      this.sound.unlockAndStartBgm();
      this.canvas.setPointerCapture(e.pointerId);
      this.isPainting = true;
      this.lastPaintedHexId = null;
      this.paintModeDistrict = e.button === 2 ? 0 : this.selectedDistrict;
      this.paintAtClient(e.clientX, e.clientY);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.mode !== 'redistrict') return;
      const hit = this.renderer.hitTest(e.clientX, e.clientY, this.hexes);
      this.renderer.setHoveredHex(hit ? hit.id : null);
      if (this.isPainting && this.screen === 'playing') {
        this.paintAtClient(e.clientX, e.clientY);
      }
    });

    const endPaint = () => {
      this.isPainting = false;
      this.lastPaintedHexId = null;
    };
    this.canvas.addEventListener('pointerup', endPaint);
    this.canvas.addEventListener('pointercancel', endPaint);
    this.canvas.addEventListener('pointerleave', () => {
      this.renderer.setHoveredHex(null);
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startGame();
        return;
      }
      if (this.screen !== 'playing') return;
      if (e.key >= '1' && e.key <= String(this.scenario.numDistricts)) {
        this.selectDistrict(Number(e.key));
      } else if (e.key === '0' || e.key === 'e' || e.key === 'E') {
        this.selectDistrict(0);
      } else if (e.key === 'a' || e.key === 'A') {
        this.runAutoStraighten(false);
      } else if (e.key === 'c' || e.key === 'C') {
        this.attemptCertify();
      } else if (e.key === 'm' || e.key === 'M') {
        const muted = this.sound.toggleMute();
        this.muteBtn.textContent = muted ? 'Sound: Off' : 'Sound: On';
      }
    });

    window.addEventListener('resize', () => this.handleResize());
  }

  private handleResize(): void {
    this.renderer.resize(this.hexes);
  }

  public setMode(mode: ViewMode): void {
    this.mode = mode;
    this.sound.unlockAndStartBgm();
    this.sound.play('tab');
    this.tabRedistrict.classList.toggle('active', mode === 'redistrict');
    this.tabElectoral.classList.toggle('active', mode === 'electoral');
    this.redistrictView.classList.toggle('hidden', mode !== 'redistrict');
    this.electoralView.classList.toggle('hidden', mode !== 'electoral');
    if (mode === 'redistrict') {
      requestAnimationFrame(() => this.handleResize());
    }
  }

  public loadScenarioById(id: string, announce: boolean): void {
    const idx = SCENARIOS.findIndex((s) => s.id === id);
    this.scenarioIndex = idx >= 0 ? idx : 0;
    this.scenario = SCENARIOS[this.scenarioIndex];
    this.hexes = instantiateScenarioHexes(this.scenario);
    this.selectedDistrict = 1;
    this.elapsedSec = 0;
    this.wavesTriggered = 0;
    this.thinIdleTimer = 0;
    this.lastValidDistricts.clear();
    this.lastWarnState = false;

    this.recomputeMetrics();
    this.renderScenarioTabs();
    this.renderBrushBar();
    this.updateHud();
    this.renderer.fitToHexes(this.hexes);

    if (announce) {
      this.showToast(`${this.scenario.name}: ${this.scenario.subtitle}`, 'info', 3.5);
    }
  }

  private selectDistrict(d: number): void {
    if (d < 0 || d > this.scenario.numDistricts) return;
    this.selectedDistrict = d;
    this.sound.play('tab', { rate: 0.95 + d * 0.06 });
    this.renderBrushBar();
  }

  private paintAtClient(clientX: number, clientY: number): void {
    const hit = this.renderer.hitTest(clientX, clientY, this.hexes);
    if (!hit || hit.id === this.lastPaintedHexId) return;
    this.lastPaintedHexId = hit.id;

    if (hit.district === this.paintModeDistrict) return;
    hit.district = this.paintModeDistrict;
    this.thinIdleTimer = 0;

    if (this.paintModeDistrict === 0) {
      this.sound.play('erase');
    } else {
      this.sound.play('paint', { rate: 0.92 + this.paintModeDistrict * 0.07 });
    }

    this.recomputeMetrics();
    this.checkDistrictAudioFeedback();
    this.updateHud();
  }

  private recomputeMetrics(): void {
    this.metrics = evaluateMap(
      this.hexes,
      this.scenario.numDistricts,
      this.scenario.popTolerance,
      this.scenario.minCompactness,
      this.scenario.maxEfficiencyGap
    );
  }

  private checkDistrictAudioFeedback(): void {
    const nowValid = new Set<number>();
    for (const d of this.metrics.districts) {
      if (d.popValid && d.contiguous && !d.tooThin) {
        nowValid.add(d.district);
        if (!this.lastValidDistricts.has(d.district)) {
          this.sound.play('district_valid');
          const dc = DISTRICT_COLORS[d.district];
          this.renderer.spawnBurst(d.centroidQ, d.centroidR, dc?.stroke ?? '#34D399', 14);
        }
      }
    }
    this.lastValidDistricts = nowValid;

    const warnNow = this.metrics.thinDistricts.length > 0 || this.metrics.splitDistricts.length > 0;
    if (warnNow && !this.lastWarnState) {
      this.sound.play('warning');
    }
    this.lastWarnState = warnNow;
  }

  public runAutoStraighten(fromFailedCheck: boolean): StraightenResult {
    const res = autoStraightenOneBorder(
      this.hexes,
      this.scenario.numDistricts,
      this.scenario.popTolerance,
      this.scenario.minCompactness,
      this.scenario.maxEfficiencyGap
    );
    if (res.applied) {
      this.autoStraightenCount++;
      this.sound.play('straighten');
      this.renderer.spawnBurst(res.q, res.r, '#FBBF24', 16);
      this.recomputeMetrics();
      this.updateHud();
      const prefix = fromFailedCheck ? 'Check Failed → ' : '';
      this.showToast(`${prefix}${res.message}`, 'gold', 4.5);
    } else {
      this.showToast(res.message, 'warn', 3.5);
    }
    return res;
  }

  public triggerNextWave(): boolean {
    if (this.wavesTriggered >= this.scenario.waves.length) return false;
    const wave = this.scenario.waves[this.wavesTriggered];
    this.wavesTriggered++;

    for (const ch of wave.changes) {
      const target = this.hexes.find((h) => h.q === ch.q && h.r === ch.r);
      if (target) {
        target.pop = Math.max(4, target.pop + ch.popDelta);
        target.blueShare = Math.max(0.18, Math.min(0.86, target.blueShare + ch.blueDelta));
        target.growthPulse = 3.2;
        target.lastGrowthDelta = ch.popDelta;
        this.renderer.spawnBurst(target.q, target.r, '#34D399', 10);
      }
    }

    this.sound.play('boom');
    this.recomputeMetrics();
    this.updateHud();
    this.showToast(`${wave.title}: ${wave.description}`, 'growth', 5.2);
    return true;
  }

  public attemptCertify(): boolean {
    this.recomputeMetrics();
    if (this.metrics.canCertify) {
      const bonus = Math.round(
        1000 + this.metrics.avgCompactness * 5 - this.metrics.efficiencyGap * 800
      );
      if (!this.certifiedScenarios.has(this.scenario.id)) {
        this.certifiedScenarios.add(this.scenario.id);
        this.score += Math.max(500, bonus);
      }
      this.sound.play('victory');
      for (const d of this.metrics.districts) {
        const dc = DISTRICT_COLORS[d.district];
        this.renderer.spawnBurst(d.centroidQ, d.centroidR, dc?.stroke ?? '#38BDF8', 18);
      }
      this.renderScenarioTabs();
      this.updateHud();

      this.certBodyEl.innerHTML = `
        <p class="cert-lead"><strong>${this.scenario.name}</strong> passed all Nonpartisan Commission standards!</p>
        <div class="cert-stats">
          <div><span>Geometry Rating</span><strong>${this.metrics.geometryGrade} (${this.metrics.avgCompactness}%)</strong></div>
          <div><span>Efficiency Gap</span><strong>${(this.metrics.efficiencyGap * 100).toFixed(1)}%</strong></div>
          <div><span>Projected Seats</span><strong>${this.metrics.blueSeats} Blue · ${this.metrics.coralSeats} Coral</strong></div>
          <div><span>Commission Score</span><strong>+${Math.max(500, bonus)}</strong></div>
        </div>
      `;
      this.certModal.classList.remove('hidden');
      return true;
    }

    // Failed fairness/compactness check -> automatically straighten one messy border!
    const reason = this.metrics.failReasons[0] ?? 'Fairness check failed.';
    if (
      this.metrics.thinDistricts.length > 0 ||
      this.metrics.splitDistricts.length > 0 ||
      this.metrics.avgCompactness < this.scenario.minCompactness ||
      this.metrics.efficiencyGap > this.scenario.maxEfficiencyGap
    ) {
      const straightened = this.runAutoStraighten(true);
      if (!straightened.applied) {
        this.sound.play('warning');
        this.showToast(`Certification blocked: ${reason}`, 'warn', 4.5);
      }
    } else {
      this.sound.play('warning');
      this.showToast(`Certification blocked: ${reason}`, 'warn', 4.5);
    }
    return false;
  }

  public step(dt: number): void {
    this.renderer.update(dt, this.hexes);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.remove('visible');
      }
    }

    if (this.screen !== 'playing' || this.mode !== 'redistrict') return;

    this.elapsedSec += dt;

    // Check scheduled mid-game suburban growth waves
    if (this.wavesTriggered < this.scenario.waves.length) {
      const nextWave = this.scenario.waves[this.wavesTriggered];
      if (this.elapsedSec >= nextWave.triggerAtSec) {
        this.triggerNextWave();
      }
    }

    // Automatic border-straighten assist if a district has a severely thin gerrymander arm
    if (
      !this.isPainting &&
      this.metrics.assignedHexes >= Math.floor(this.hexes.length * 0.65) &&
      (this.metrics.minCompactness > 0 && this.metrics.minCompactness < 54)
    ) {
      this.thinIdleTimer += dt;
      if (this.thinIdleTimer >= 3.2) {
        this.thinIdleTimer = 0;
        this.runAutoStraighten(true);
      }
    } else {
      this.thinIdleTimer = 0;
    }
  }

  private renderScenarioTabs(): void {
    this.scenarioTabsEl.innerHTML = SCENARIOS.map((s) => {
      const active = s.id === this.scenario.id;
      const done = this.certifiedScenarios.has(s.id);
      return `
        <button type="button" class="scenario-tab ${active ? 'active' : ''} ${done ? 'done' : ''}" data-scenario="${s.id}">
          <span class="st-title">${done ? '✓ ' : ''}${s.name}</span>
          <span class="st-sub">${s.subtitle}</span>
        </button>
      `;
    }).join('');

    this.scenarioTabsEl.querySelectorAll<HTMLButtonElement>('[data-scenario]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.unlockAndStartBgm();
        this.sound.play('tab');
        this.loadScenarioById(btn.dataset.scenario!, true);
      });
    });
  }

  private renderBrushBar(): void {
    const items: string[] = [];
    for (let d = 1; d <= this.scenario.numDistricts; d++) {
      const dc = DISTRICT_COLORS[d];
      const active = this.selectedDistrict === d;
      items.push(`
        <button type="button" class="brush-btn ${active ? 'active' : ''}" data-brush="${d}" style="--b-color:${dc.stroke}">
          <span class="brush-dot" style="background:${dc.stroke}"></span>
          <span>D${d}</span>
        </button>
      `);
    }
    items.push(`
      <button type="button" class="brush-btn erase ${this.selectedDistrict === 0 ? 'active' : ''}" data-brush="0" style="--b-color:#94A3B8">
        <span>Erase</span>
      </button>
    `);

    this.brushBarEl.innerHTML = items.join('');
    this.brushBarEl.querySelectorAll<HTMLButtonElement>('[data-brush]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.unlockAndStartBgm();
        this.selectDistrict(Number(btn.dataset.brush));
      });
    });
  }

  private updateHud(): void {
    const m = this.metrics;
    this.scoreEl.textContent = `Score ${this.score}`;
    this.briefingEl.textContent = this.scenario.briefing;

    // Popular vote bar
    const stateBluePct = m.stateBlueShare * 100;
    const stateCoralPct = 100 - stateBluePct;
    this.popVoteBarBlue.style.width = `${stateBluePct.toFixed(1)}%`;
    this.popVoteText.textContent = `Blue ${stateBluePct.toFixed(1)}% · Coral ${stateCoralPct.toFixed(1)}%`;

    // Projected seats bar
    const totalDecided = Math.max(1, m.blueSeats + m.coralSeats);
    const seatBluePct = (m.blueSeats / totalDecided) * 100;
    this.seatBarBlue.style.width = `${m.blueSeats + m.coralSeats === 0 ? 50 : seatBluePct.toFixed(1)}%`;
    this.seatBarText.textContent = `${m.blueSeats} Blue · ${m.coralSeats} Coral${m.tieSeats > 0 ? ` · ${m.tieSeats} Tie` : ''}`;

    // Distortion / Efficiency gap callout
    const gapPct = (m.efficiencyGap * 100).toFixed(1);
    const gapBad = m.allAssigned && m.efficiencyGap > this.scenario.maxEfficiencyGap;
    this.distortionNoteEl.textContent = `${m.distortionNote} (Gap: ${gapPct}%)`;
    this.distortionNoteEl.className = `metric-note ${gapBad ? 'warn' : m.allAssigned ? 'ok' : ''}`;

    // Compactness gauge
    this.compactScoreEl.textContent = `${m.avgCompactness}%`;
    this.compactGradeEl.textContent = m.geometryGrade;
    this.compactGradeEl.className = `grade-badge grade-${m.geometryGrade.toLowerCase()}`;
    this.compactFillEl.style.width = `${m.avgCompactness}%`;
    this.compactFillEl.className = `gauge-fill ${
      m.avgCompactness >= 74 ? 'good' : m.avgCompactness >= 62 ? 'mid' : 'bad'
    }`;

    if (m.splitDistricts.length > 0) {
      this.geometryWarnEl.textContent = `Split Island: ${m.splitDistricts.map((d) => `D${d}`).join(', ')} must be contiguous!`;
      this.geometryWarnEl.className = 'geo-warn alert';
    } else if (m.thinDistricts.length > 0) {
      this.geometryWarnEl.textContent = `Too Thin: ${m.thinDistricts.map((d) => `D${d}`).join(', ')} stretched like a gerrymander!`;
      this.geometryWarnEl.className = 'geo-warn alert';
    } else if (m.allAssigned) {
      this.geometryWarnEl.textContent = 'Geometry compact & contiguous.';
      this.geometryWarnEl.className = 'geo-warn ok';
    } else {
      this.geometryWarnEl.textContent = `Assign ${m.totalHexes - m.assignedHexes} more precincts · Ideal ${Math.round(m.idealPop)}k (±5%)`;
      this.geometryWarnEl.className = 'geo-warn';
    }

    // District roster
    const ideal = Math.round(m.idealPop);
    this.districtListEl.innerHTML = m.districts
      .map((d) => {
        const dc = DISTRICT_COLORS[d.district];
        const diffPct = Math.round(d.popDiffPct * 100);
        const diffSign = diffPct > 0 ? `+${diffPct}%` : `${diffPct}%`;
        const statusCls = !d.contiguous || d.tooThin ? 'err' : d.popValid ? 'ok' : 'mid';
        const winBadge =
          d.hexCount === 0
            ? 'Empty'
            : d.winner === 'blue'
            ? `Blue ${Math.round(d.blueShare * 100)}%`
            : d.winner === 'coral'
            ? `Coral ${Math.round((1 - d.blueShare) * 100)}%`
            : 'Tie 50%';
        const winCls = d.hexCount === 0 ? '' : d.winner;
        const active = this.selectedDistrict === d.district;

        return `
          <button type="button" class="dist-row ${active ? 'selected' : ''}" data-pick-dist="${d.district}">
            <span class="dist-chip" style="border-color:${dc.stroke};color:${dc.stroke}">D${d.district}</span>
            <span class="dist-pop ${statusCls}">${d.pop}k <small>(${diffSign})</small></span>
            <span class="dist-win ${winCls}">${winBadge}</span>
            <span class="dist-comp ${d.tooThin ? 'err' : ''}">${d.compactness}%</span>
          </button>
        `;
      })
      .join('');

    this.districtListEl.querySelectorAll<HTMLButtonElement>('[data-pick-dist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectDistrict(Number(btn.dataset.pickDist));
      });
    });

    // Wave button state
    const remainingWaves = this.scenario.waves.length - this.wavesTriggered;
    this.waveBtn.textContent =
      remainingWaves > 0 ? `Census Wave (${remainingWaves})` : 'Census Complete';
    this.waveBtn.disabled = remainingWaves <= 0;

    // Certify CTA state
    this.certifyBtn.classList.toggle('ready', m.canCertify);
    this.certifyBtn.textContent = m.canCertify
      ? 'Certify Fair Map ✓'
      : `Certify (${ideal}k target)`;
  }

  private showToast(msg: string, tone: 'info' | 'warn' | 'gold' | 'growth', sec = 3.8): void {
    this.toastEl.textContent = msg;
    this.toastEl.className = `editorial-toast visible ${tone}`;
    this.toastTimer = sec;
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return {
          screen: self.screen,
          mode: self.mode,
          scenarioId: self.scenario.id,
          score: self.score,
          certifiedCount: self.certifiedScenarios.size,
          selectedDistrict: self.selectedDistrict,
          assignedHexes: self.metrics.assignedHexes,
          totalHexes: self.metrics.totalHexes,
          avgCompactness: self.metrics.avgCompactness,
          efficiencyGap: Number(self.metrics.efficiencyGap.toFixed(3)),
          canCertify: self.metrics.canCertify,
          wavesTriggered: self.wavesTriggered,
          autoStraightenCount: self.autoStraightenCount,
          player: { x: self.selectedDistrict, y: self.metrics.assignedHexes },
          lives: 3,
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 30)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
        self.renderer.render(self.hexes, self.metrics, self.selectedDistrict);
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      setMode(mode: ViewMode) {
        self.setMode(mode);
      },
      loadScenario(id: string) {
        self.loadScenarioById(id, false);
      },
      triggerStraighten() {
        return self.runAutoStraighten(false);
      },
      triggerNextWave() {
        return self.triggerNextWave();
      },
      certify() {
        return self.attemptCertify();
      },
    };
  }
}

const app = new BallotBordersApp();
app.init();
