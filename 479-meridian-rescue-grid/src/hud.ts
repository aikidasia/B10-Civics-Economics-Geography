import { formatCoords } from './geo.js';
import type { LatLon, Mission, ScreenState } from './types.js';

export class HudController {
  private readonly hudLayer = document.getElementById('hud-layer')!;
  private readonly titleOverlay = document.getElementById('title-overlay')!;
  private readonly gameoverOverlay = document.getElementById('gameover-overlay')!;
  private readonly btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private readonly btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
  private readonly btnDispatch = document.getElementById('btn-dispatch') as HTMLButtonElement;
  private readonly btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private readonly hudCall = document.getElementById('hud-call')!;
  private readonly hudRescues = document.getElementById('hud-rescues')!;
  private readonly hudScore = document.getElementById('hud-score')!;
  private readonly hudStreak = document.getElementById('hud-streak')!;
  private readonly hudFuelText = document.getElementById('hud-fuel-text')!;
  private readonly hudFuelBar = document.getElementById('hud-fuel-bar')!;

  private readonly sosCard = document.getElementById('sos-card')!;
  private readonly sosCallsign = document.getElementById('sos-callsign')!;
  private readonly sosVessel = document.getElementById('sos-vessel')!;
  private readonly sosCoords = document.getElementById('sos-coords')!;
  private readonly sosTags = document.getElementById('sos-tags')!;
  private readonly rescueStamp = document.getElementById('rescue-stamp')!;

  private readonly readoutMode = document.getElementById('readout-mode')!;
  private readonly readoutCoords = document.getElementById('readout-coords')!;
  private readonly controlHint = document.getElementById('control-hint')!;
  private readonly feedbackBanner = document.getElementById('feedback-banner')!;

  private readonly sumRescues = document.getElementById('sum-rescues')!;
  private readonly sumAccuracy = document.getElementById('sum-accuracy')!;
  private readonly sumScore = document.getElementById('sum-score')!;
  private readonly sumHighscore = document.getElementById('sum-highscore')!;

  private feedbackTimer = 0;

  constructor(callbacks: {
    onStart: () => void;
    onRestart: () => void;
    onDispatch: () => void;
    onToggleMute: () => void;
  }) {
    this.btnStart.addEventListener('click', callbacks.onStart);
    this.btnRestart.addEventListener('click', callbacks.onRestart);
    this.btnDispatch.addEventListener('click', callbacks.onDispatch);
    this.btnMute.addEventListener('click', callbacks.onToggleMute);

    // Coarse-pointer (phone/tablet) copy adaptation
    if (window.matchMedia('(pointer: coarse)').matches) {
      this.controlHint.textContent = 'Drag globe to spin • Tap globe to pin • Tap Dispatch';
    }
  }

  markReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.dataset.gate = 'ready';
    this.btnStart.textContent = 'START SHIFT';
  }

  setScreen(screen: ScreenState): void {
    this.titleOverlay.classList.toggle('hidden', screen !== 'title');
    this.gameoverOverlay.classList.toggle('hidden', screen !== 'gameover');
    this.hudLayer.classList.toggle('active', screen === 'playing');
  }

  setMuted(muted: boolean): void {
    this.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
  }

  updateStats(params: {
    callNumber: number;
    rescues: number;
    score: number;
    streak: number;
    fuel: number;
  }): void {
    this.hudCall.textContent = `#${params.callNumber}`;
    this.hudRescues.textContent = String(params.rescues);
    this.hudScore.textContent = String(params.score);
    this.hudStreak.textContent = `${params.streak}x`;

    const pct = Math.max(0, Math.min(100, Math.round(params.fuel)));
    this.hudFuelText.textContent = `${pct}%`;
    this.hudFuelBar.style.width = `${pct}%`;
    this.hudFuelBar.classList.toggle('low', pct <= 50 && pct > 25);
    this.hudFuelBar.classList.toggle('critical', pct <= 25);
  }

  updateMission(mission: Mission, drifting = false): void {
    this.sosCallsign.textContent = `CALLSIGN ${mission.callsign}`;
    this.sosVessel.textContent = mission.vessel;

    const la = Math.round(Math.abs(mission.lat));
    const lo = Math.round(Math.abs(mission.lon));
    const ns = mission.lat >= 0 ? 'N' : 'S';
    const ew = mission.lon >= 0 ? 'E' : 'W';
    this.sosCoords.innerHTML = `<span class="lat-part">${la}° ${ns}</span>, <span class="lon-part">${lo}° ${ew}</span>`;

    const tags: string[] = [];
    if (mission.tutorialHint) {
      tags.push(`<span class="env-tag hint">${mission.tutorialHint}</span>`);
    }
    if (mission.hasFog) {
      tags.push('<span class="env-tag fog">DENSE FOG — SCAN REGION</span>');
    }
    if (mission.hasCurrent) {
      tags.push(
        drifting
          ? '<span class="env-tag current">OCEAN CURRENT — DRIFTING!</span>'
          : '<span class="env-tag current">OCEAN CURRENT ACTIVE</span>'
      );
    }
    this.sosTags.innerHTML = tags.join('');
  }

  setStamped(stamped: boolean): void {
    this.rescueStamp.classList.toggle('stamped', stamped);
    this.sosCard.classList.toggle('rescued', stamped);
  }

  updateReadout(coord: LatLon | null, isPinned: boolean, canDispatch: boolean): void {
    if (!coord) {
      this.readoutMode.textContent = 'Aim Cursor';
      this.readoutCoords.textContent = '--° N, --° E';
      this.readoutCoords.classList.remove('pinned');
    } else {
      this.readoutMode.textContent = isPinned ? 'Pinned Target' : 'Aim Cursor';
      this.readoutCoords.textContent = formatCoords(coord.lat, coord.lon);
      this.readoutCoords.classList.toggle('pinned', isPinned);
    }
    this.btnDispatch.disabled = !canDispatch;
  }

  showFeedback(message: string, kind: 'success' | 'error' | 'info', durationSec = 3.2): void {
    this.feedbackBanner.textContent = message;
    this.feedbackBanner.className = `visible ${kind}`;
    this.feedbackTimer = durationSec;
  }

  clearFeedback(): void {
    this.feedbackBanner.className = '';
    this.feedbackTimer = 0;
  }

  showSummary(params: {
    rescues: number;
    attempts: number;
    score: number;
    highScore: number;
  }): void {
    const acc = params.attempts > 0 ? Math.round((params.rescues / params.attempts) * 100) : 0;
    this.sumRescues.textContent = String(params.rescues);
    this.sumAccuracy.textContent = `${acc}%`;
    this.sumScore.textContent = String(params.score);
    this.sumHighscore.textContent = String(params.highScore);
  }

  tick(dt: number): void {
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer === 0) {
        this.feedbackBanner.classList.remove('visible');
      }
    }
  }
}
