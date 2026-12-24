import type {
  LevelConfig,
  LevelResult,
  RouteSummary,
  SaveData,
  ViewMode,
  WeatherMode,
} from './types';
import { LEVELS } from './levels';
import type { HoverPreview } from './trail';

export interface UIHandlers {
  onStart: () => void;
  onSelectLevel: (id: number) => void;
  onUndo: () => void;
  onClear: () => void;
  onToggleView: () => void;
  onTestRoute: () => void;
  onCycleWeather: () => void;
  onToggleMute: () => void;
  onEditAfterResult: () => void;
  onNextLevel: () => void;
}

export class TrailUI {
  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private uiRoot = document.getElementById('ui-root')!;
  private sectorTitle = document.getElementById('sector-title')!;
  private levelTabs = document.getElementById('level-tabs')!;
  private sectorMeta = document.getElementById('sector-meta')!;
  private btnWeather = document.getElementById('btn-weather') as HTMLButtonElement;
  private btnLegend = document.getElementById('btn-legend') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private statusBanner = document.getElementById('status-banner')!;
  private legendPanel = document.getElementById('legend-panel')!;
  private legendHint = document.getElementById('legend-hint')!;
  private statLength = document.getElementById('stat-length')!;
  private statGrade = document.getElementById('stat-grade')!;
  private statElev = document.getElementById('stat-elev')!;
  private btnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
  private btnClear = document.getElementById('btn-clear') as HTMLButtonElement;
  private btnToggleView = document.getElementById('btn-toggle-view') as HTMLButtonElement;
  private btnTest = document.getElementById('btn-test') as HTMLButtonElement;
  private cursorTooltip = document.getElementById('cursor-tooltip')!;
  private resultModal = document.getElementById('result-modal')!;
  private resultCard = document.getElementById('result-card')!;
  private resultStars = document.getElementById('result-stars')!;
  private resultTitle = document.getElementById('result-title')!;
  private resultReason = document.getElementById('result-reason')!;
  private resultTip = document.getElementById('result-tip')!;
  private resLen = document.getElementById('res-len')!;
  private resGrade = document.getElementById('res-grade')!;
  private resScore = document.getElementById('res-score')!;
  private btnEditRoute = document.getElementById('btn-edit-route') as HTMLButtonElement;
  private btnNextLevel = document.getElementById('btn-next-level') as HTMLButtonElement;

  private handlers: UIHandlers;
  private statusTimeout: number | null = null;
  private activeLevelId = 1;

  constructor(handlers: UIHandlers) {
    this.handlers = handlers;

    this.btnStart.addEventListener('click', () => {
      if (this.btnStart.dataset.gate === 'loading') return;
      this.handlers.onStart();
    });
    this.btnUndo.addEventListener('click', () => this.handlers.onUndo());
    this.btnClear.addEventListener('click', () => this.handlers.onClear());
    this.btnToggleView.addEventListener('click', () => this.handlers.onToggleView());
    this.btnTest.addEventListener('click', () => this.handlers.onTestRoute());
    this.btnWeather.addEventListener('click', () => this.handlers.onCycleWeather());
    this.btnMute.addEventListener('click', () => this.handlers.onToggleMute());
    this.btnLegend.addEventListener('click', () => this.toggleLegend());
    this.btnEditRoute.addEventListener('click', () => this.handlers.onEditAfterResult());
    this.btnNextLevel.addEventListener('click', () => this.handlers.onNextLevel());
  }

  setReady(): void {
    this.btnStart.dataset.gate = 'ready';
    this.btnStart.textContent = 'Start Survey';
  }

  showGameplay(): void {
    this.titleOverlay.classList.add('hidden');
    this.uiRoot.classList.remove('hidden');
  }

  setLevel(level: LevelConfig, save: SaveData): void {
    this.activeLevelId = level.id;
    this.sectorTitle.textContent = level.name;
    this.sectorMeta.innerHTML = `<span>${level.subtitle}</span><span>Max Grade: <strong>${level.maxGrade}%</strong></span><span>Contour: ${level.contourInterval}m</span>`;
    this.legendHint.textContent = level.hint;

    this.levelTabs.innerHTML = '';
    for (const lv of LEVELS) {
      const btn = document.createElement('button');
      btn.className = 'level-tab' + (lv.id === level.id ? ' active' : '');
      const stars = save.starsByLevel[lv.id] ?? 0;
      btn.textContent = stars > 0 ? `${lv.id}★${stars}` : `${lv.id}`;
      btn.title = lv.name;
      btn.addEventListener('click', () => this.handlers.onSelectLevel(lv.id));
      this.levelTabs.appendChild(btn);
    }

    this.hideResult();
  }

  updateTelemetry(level: LevelConfig, summary: RouteSummary, currentElev: number): void {
    const len = Math.round(summary.totalLengthMeters);
    this.statLength.textContent = `${len} / ${level.budgetMeters}m`;
    this.statLength.className =
      'stat-val ' + (len > level.budgetMeters ? 'warn' : len > 0 ? 'ok' : '');

    this.statGrade.textContent = `${summary.maxGrade.toFixed(0)}% / ${level.maxGrade}%`;
    this.statGrade.className =
      'stat-val ' +
      (summary.hasCliffFailure
        ? 'bad'
        : summary.maxGrade > level.maxGrade * 0.74
          ? 'warn'
          : 'ok');

    this.statElev.textContent = `${Math.round(currentElev)}m`;

    this.btnTest.classList.toggle('ready', summary.reachesHelipad && !summary.hasCliffFailure);
  }

  setViewMode(mode: ViewMode, testing: boolean): void {
    if (testing) {
      this.btnToggleView.textContent = '2D Map';
      this.btnToggleView.classList.remove('active');
      this.btnTest.textContent = 'Stop Test';
      this.btnTest.classList.add('stop');
      this.btnTest.classList.remove('ready');
    } else if (mode === '3d') {
      this.btnToggleView.textContent = 'Edit 2D Map';
      this.btnToggleView.classList.add('active');
      this.btnTest.textContent = 'Test Route (3D)';
      this.btnTest.classList.remove('stop');
    } else {
      this.btnToggleView.textContent = '3D View';
      this.btnToggleView.classList.remove('active');
      this.btnTest.textContent = 'Test Route (3D)';
      this.btnTest.classList.remove('stop');
    }
  }

  setWeather(weather: WeatherMode): void {
    this.btnWeather.classList.remove('weather-rain', 'weather-fog');
    if (weather === 'rain') {
      this.btnWeather.textContent = '🌧 Rain';
      this.btnWeather.classList.add('weather-rain');
    } else if (weather === 'fog') {
      this.btnWeather.textContent = '🌫 Fog';
      this.btnWeather.classList.add('weather-fog');
    } else {
      this.btnWeather.textContent = '☀ Clear';
    }
  }

  setMuted(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  toggleLegend(force?: boolean): void {
    const show = force !== undefined ? force : this.legendPanel.classList.contains('hidden');
    this.legendPanel.classList.toggle('hidden', !show);
    this.btnLegend.classList.toggle('active', show);
  }

  showStatus(text: string, tone: 'info' | 'warn' | 'good' = 'info', durationMs = 4200): void {
    this.statusBanner.textContent = text;
    this.statusBanner.className =
      tone === 'warn' ? 'tone-warn' : tone === 'good' ? 'tone-good' : '';
    if (this.statusTimeout !== null) {
      window.clearTimeout(this.statusTimeout);
    }
    if (durationMs > 0) {
      this.statusTimeout = window.setTimeout(() => {
        this.statusBanner.classList.add('hidden');
        this.statusTimeout = null;
      }, durationMs);
    }
  }

  updateCursorTooltip(preview: HoverPreview | null, clientX: number, clientY: number): void {
    if (!preview) {
      this.cursorTooltip.classList.add('hidden');
      return;
    }
    this.cursorTooltip.className = `status-${preview.status}`;
    this.cursorTooltip.textContent = `${preview.label} • ${Math.round(preview.elevation)}m`;
    const clampedX = Math.min(window.innerWidth - 260, Math.max(12, clientX));
    const clampedY = Math.max(54, Math.min(window.innerHeight - 24, clientY));
    this.cursorTooltip.style.left = `${clampedX}px`;
    this.cursorTooltip.style.top = `${clampedY}px`;
  }

  showResult(result: LevelResult): void {
    this.resultCard.classList.toggle('failed', !result.success);
    this.resultStars.textContent = result.success
      ? '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars)
      : '⚠';
    this.resultTitle.textContent = result.title;
    this.resultReason.textContent = result.reason;
    this.resultTip.textContent = result.tip;
    this.resLen.textContent = `${result.lengthMeters}m`;
    this.resGrade.textContent = `${result.maxGrade}%`;
    this.resScore.textContent = `${result.score}`;

    const hasNext = this.activeLevelId < LEVELS.length;
    this.btnNextLevel.classList.toggle('hidden', !result.success);
    this.btnNextLevel.textContent = hasNext ? 'Next Sector →' : 'Replay Sector 1';
    this.resultModal.classList.remove('hidden');
  }

  hideResult(): void {
    this.resultModal.classList.add('hidden');
  }
}
