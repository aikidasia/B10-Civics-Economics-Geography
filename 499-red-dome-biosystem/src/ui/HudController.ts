import { AudioManager } from '@pillowfort/web-kit/audio';
import { HabitatSim } from '../sim/HabitatSim';
import { CrisisEvent } from '../types';

export class HudController {
  private sim: HabitatSim;
  private audio: AudioManager;
  private onStartCallback: () => void;
  private onRestartCallback: () => void;

  // DOM refs
  private titleOverlay = document.getElementById('title-overlay')!;
  private topBar = document.getElementById('top-bar')!;
  private controlDeck = document.getElementById('control-deck')!;
  private briefingBanner = document.getElementById('briefing-banner')!;
  private alertRibbon = document.getElementById('alert-ribbon')!;
  private eventModal = document.getElementById('event-modal')!;
  private endModal = document.getElementById('end-modal')!;

  private solDisplay = document.getElementById('sol-display')!;
  private weatherPill = document.getElementById('weather-pill')!;

  private gaugeO2 = document.getElementById('gauge-o2')!;
  private valO2 = document.getElementById('val-o2')!;
  private deltaO2 = document.getElementById('delta-o2')!;
  private barO2 = document.getElementById('bar-o2')!;

  private gaugeCo2 = document.getElementById('gauge-co2')!;
  private valCo2 = document.getElementById('val-co2')!;
  private deltaCo2 = document.getElementById('delta-co2')!;
  private barCo2 = document.getElementById('bar-co2')!;

  private gaugeH2o = document.getElementById('gauge-h2o')!;
  private valH2o = document.getElementById('val-h2o')!;
  private deltaH2o = document.getElementById('delta-h2o')!;
  private barH2o = document.getElementById('bar-h2o')!;

  private gaugePwr = document.getElementById('gauge-pwr')!;
  private valPwr = document.getElementById('val-pwr')!;
  private deltaPwr = document.getElementById('delta-pwr')!;
  private barPwr = document.getElementById('bar-pwr')!;

  private gaugeMorale = document.getElementById('gauge-morale')!;
  private valMorale = document.getElementById('val-morale')!;
  private valCrew = document.getElementById('val-crew')!;
  private barMorale = document.getElementById('bar-morale')!;

  private slElectrolysis = document.getElementById('sl-electrolysis') as HTMLInputElement;
  private lblElectrolysis = document.getElementById('lbl-electrolysis')!;
  private slSabatier = document.getElementById('sl-sabatier') as HTMLInputElement;
  private lblSabatier = document.getElementById('lbl-sabatier')!;
  private valH2Status = document.getElementById('val-h2-status')!;

  private slHydroponics = document.getElementById('sl-hydroponics') as HTMLInputElement;
  private lblHydroponics = document.getElementById('lbl-hydroponics')!;
  private valCropHealth = document.getElementById('val-crop-health')!;
  private valFood = document.getElementById('val-food')!;

  private valSolarKw = document.getElementById('val-solar-kw')!;
  private valLoadKw = document.getElementById('val-load-kw')!;
  private btnExpandBatt = document.getElementById('btn-expand-batt') as HTMLButtonElement;
  private btnDormReroute = document.getElementById('btn-dorm-reroute') as HTMLButtonElement;

  private valCharter = document.getElementById('val-charter')!;
  private valCrewSpeed = document.getElementById('val-crew-speed')!;
  private missionLog = document.getElementById('mission-log')!;

  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private btn1x = document.getElementById('btn-1x') as HTMLButtonElement;
  private btn2x = document.getElementById('btn-2x') as HTMLButtonElement;
  private btnHelp = document.getElementById('btn-help') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private renderedEventId: string | null = null;
  private briefingDismissed = false;

  constructor(
    sim: HabitatSim,
    audio: AudioManager,
    onStart: () => void,
    onRestart: () => void
  ) {
    this.sim = sim;
    this.audio = audio;
    this.onStartCallback = onStart;
    this.onRestartCallback = onRestart;
    this.bindEvents();
    this.syncControlsFromSim();
  }

  private bindEvents(): void {
    document.getElementById('btn-start-mission')!.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playSfx('click');
      this.onStartCallback();
    });

    document.getElementById('btn-restart-mission')!.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playSfx('click');
      this.briefingDismissed = true;
      this.renderedEventId = null;
      this.onRestartCallback();
    });

    document.getElementById('btn-dismiss-briefing')!.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.briefingDismissed = true;
      this.briefingBanner.classList.add('hud-hidden');
    });

    this.slElectrolysis.addEventListener('input', () => {
      const v = Number(this.slElectrolysis.value);
      this.sim.setControl('electrolysis', v);
      this.lblElectrolysis.textContent = `${v}%`;
      this.audio.playSfx('tick', { minGapMs: 70 });
    });

    this.slSabatier.addEventListener('input', () => {
      const v = Number(this.slSabatier.value);
      this.sim.setControl('sabatier', v);
      this.lblSabatier.textContent = `${v}%`;
      this.audio.playSfx('tick', { minGapMs: 70 });
    });

    this.slHydroponics.addEventListener('input', () => {
      const v = Number(this.slHydroponics.value);
      this.sim.setControl('hydroponics', v);
      this.lblHydroponics.textContent = `${v}%`;
      this.audio.playSfx('tick', { minGapMs: 70 });
    });

    this.btnExpandBatt.addEventListener('click', () => {
      const ok = this.sim.expandBattery();
      this.audio.playSfx(ok ? 'upgrade' : 'alert');
    });

    this.btnDormReroute.addEventListener('click', () => {
      const next = !this.sim.state.controls.dormReroute;
      this.sim.setControl('dormReroute', next);
      this.audio.playSfx('power');
    });

    this.btnPause.addEventListener('click', () => this.setSpeed(0));
    this.btn1x.addEventListener('click', () => this.setSpeed(1));
    this.btn2x.addEventListener('click', () => this.setSpeed(2));

    this.btnHelp.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.briefingDismissed = !this.briefingDismissed;
      this.briefingBanner.classList.toggle('hud-hidden', this.briefingDismissed);
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'MUTE' : 'SFX';
      this.btnMute.classList.toggle('active', !muted);
    });

    // Keyboard shortcuts: Space pause/resume, 1/2 speed
    window.addEventListener('keydown', (e) => {
      if (this.sim.state.screen !== 'playing' || this.sim.state.pendingEvent) return;
      if (e.code === 'Space') {
        e.preventDefault();
        this.setSpeed(this.sim.state.controls.speed === 0 ? 1 : 0);
      } else if (e.key === '1') {
        this.setSpeed(1);
      } else if (e.key === '2') {
        this.setSpeed(2);
      }
    });
  }

  private setSpeed(speed: 0 | 1 | 2): void {
    this.sim.setControl('speed', speed);
    this.audio.playSfx('click');
    this.updateSpeedButtons();
  }

  private updateSpeedButtons(): void {
    const sp = this.sim.state.controls.speed;
    this.btnPause.classList.toggle('active', sp === 0);
    this.btn1x.classList.toggle('active', sp === 1);
    this.btn2x.classList.toggle('active', sp === 2);
  }

  public syncControlsFromSim(): void {
    const c = this.sim.state.controls;
    this.slElectrolysis.value = String(c.electrolysis);
    this.lblElectrolysis.textContent = `${c.electrolysis}%`;
    this.slSabatier.value = String(c.sabatier);
    this.lblSabatier.textContent = `${c.sabatier}%`;
    this.slHydroponics.value = String(c.hydroponics);
    this.lblHydroponics.textContent = `${c.hydroponics}%`;
    this.updateSpeedButtons();
  }

  public showEventModal(ev: CrisisEvent): void {
    this.renderedEventId = ev.id;
    const tagEl = document.getElementById('event-tag')!;
    tagEl.textContent = ev.kind === 'sabotage' ? 'SABOTAGE ROULETTE' : 'COLONY CHARTER VOTE';
    tagEl.classList.toggle('sabotage', ev.kind === 'sabotage');

    document.getElementById('event-title')!.textContent = ev.title;
    document.getElementById('event-desc')!.textContent = ev.description;

    const container = document.getElementById('event-choices')!;
    container.innerHTML = '';
    for (const ch of ev.choices) {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.innerHTML = `
        <div class="choice-head"><span>${ch.label}</span><span class="choice-tag">${ch.tag}</span></div>
        <div class="choice-fx">${ch.effectsText}</div>
      `;
      btn.addEventListener('click', () => {
        this.audio.playSfx('click');
        this.sim.resolveEvent(ch.id);
        this.renderedEventId = null;
        this.eventModal.classList.add('hud-hidden');
      });
      container.appendChild(btn);
    }

    this.eventModal.classList.remove('hud-hidden');
  }

  public showEndModal(victory: boolean, reason: string): void {
    const s = this.sim.state;
    document.getElementById('end-kicker')!.textContent = victory
      ? 'MISSION ACCOMPLISHED'
      : 'LIFE SUPPORT FAILURE';
    const titleEl = document.getElementById('end-title')!;
    titleEl.textContent = victory ? 'COLONY SUSTAINED' : 'MISSION LOST';
    titleEl.style.color = victory ? '#34d399' : '#f87171';
    document.getElementById('end-desc')!.textContent = reason;
    document.getElementById('end-sols')!.textContent = `${Math.floor(s.sol)} / ${s.targetSols}`;
    document.getElementById('end-morale')!.textContent = `${Math.round(s.morale)}%`;
    document.getElementById('end-trust')!.textContent = `${Math.round(s.charterTrust)}%`;
    document.getElementById('end-score')!.textContent = `${s.score}`;
    this.endModal.classList.remove('hud-hidden');
  }

  public render(): void {
    const s = this.sim.state;
    const isPlaying = s.screen === 'playing';
    const isTitle = s.screen === 'title';

    this.titleOverlay.classList.toggle('hud-hidden', !isTitle);
    this.topBar.classList.toggle('hud-hidden', isTitle);
    this.controlDeck.classList.toggle('hud-hidden', isTitle);

    if (isTitle) {
      this.briefingBanner.classList.add('hud-hidden');
      this.alertRibbon.classList.add('hud-hidden');
      this.eventModal.classList.add('hud-hidden');
      this.endModal.classList.add('hud-hidden');
      return;
    }

    if (isPlaying) {
      this.endModal.classList.add('hud-hidden');
      if (!this.briefingDismissed && s.sol < 4.0) {
        this.briefingBanner.classList.remove('hud-hidden');
      }
    }

    // Show pending event modal if triggered
    if (s.pendingEvent && this.renderedEventId !== s.pendingEvent.id) {
      this.showEventModal(s.pendingEvent);
    } else if (!s.pendingEvent && !this.eventModal.classList.contains('hud-hidden')) {
      this.eventModal.classList.add('hud-hidden');
    }

    // Top bar telemetry
    const solNum = String(Math.min(s.targetSols, Math.floor(s.sol))).padStart(2, '0');
    this.solDisplay.textContent = `SOL ${solNum}/${s.targetSols}`;

    this.weatherPill.className = 'weather-pill';
    if (s.weather === 'storm') {
      this.weatherPill.classList.add('storm');
      const drop = Math.round(s.stormIntensity * 88);
      this.weatherPill.textContent = `DUST STORM -${drop}% SOLAR`;
    } else if (s.weather === 'warning') {
      this.weatherPill.classList.add('warning');
      this.weatherPill.textContent = 'STORM APPROACHING (SOL 10)';
    } else {
      this.weatherPill.textContent = s.solProgress > 0.15 && s.solProgress < 0.85 ? 'CLEAR DAY' : 'MARTIAN NIGHT';
    }

    // O2 Gauge
    this.valO2.textContent = `${s.o2Pct.toFixed(1)}%`;
    this.deltaO2.textContent = `${s.deltaO2 >= 0 ? '+' : ''}${s.deltaO2.toFixed(1)}`;
    this.barO2.style.width = `${Math.max(0, Math.min(100, ((s.o2Pct - 12) / 13) * 100))}%`;
    this.barO2.style.background = s.o2Pct < 18.5 ? '#f87171' : '#38bdf8';
    this.setGaugeAlert(this.gaugeO2, s.o2Pct < 16.5 ? 'crit' : s.o2Pct < 18.5 ? 'warn' : 'ok');

    // CO2 Gauge
    this.valCo2.textContent = `${Math.round(s.co2Ppm)}ppm`;
    this.deltaCo2.textContent = `${s.deltaCo2 >= 0 ? '+' : ''}${Math.round(s.deltaCo2)}`;
    this.barCo2.style.width = `${Math.max(4, Math.min(100, (s.co2Ppm / 4000) * 100))}%`;
    this.barCo2.style.background = s.co2Ppm > 1800 ? '#f87171' : s.co2Ppm > 1200 ? '#fbbf24' : '#34d399';
    this.setGaugeAlert(this.gaugeCo2, s.co2Ppm > 2500 ? 'crit' : s.co2Ppm > 1500 ? 'warn' : 'ok');

    // Water Gauge
    this.valH2o.textContent = `${Math.round(s.waterL)} L`;
    this.deltaH2o.textContent = `${s.deltaWater >= 0 ? '+' : ''}${Math.round(s.deltaWater)}L`;
    this.barH2o.style.width = `${Math.max(0, Math.min(100, (s.waterL / 600) * 100))}%`;
    this.barH2o.style.background = s.waterL < 140 ? '#f87171' : '#60a5fa';
    this.setGaugeAlert(this.gaugeH2o, s.waterL < 80 ? 'crit' : s.waterL < 150 ? 'warn' : 'ok');

    // Battery & Net Power Gauge
    this.valPwr.textContent = `${Math.round(s.batteryKwh)}/${s.batteryMaxKwh}`;
    this.deltaPwr.textContent = `${s.netPowerKw >= 0 ? '+' : ''}${s.netPowerKw.toFixed(1)}kW`;
    const battPct = (s.batteryKwh / Math.max(1, s.batteryMaxKwh)) * 100;
    this.barPwr.style.width = `${Math.max(0, Math.min(100, battPct))}%`;
    this.barPwr.style.background = s.brownout ? '#f87171' : battPct < 25 ? '#fbbf24' : '#34d399';
    this.setGaugeAlert(this.gaugePwr, s.brownout ? 'crit' : battPct < 22 ? 'warn' : 'ok');

    // Morale Gauge
    this.valMorale.textContent = `${Math.round(s.morale)}%`;
    this.valCrew.textContent = `${s.crewAlive}/12`;
    this.barMorale.style.width = `${Math.max(0, Math.min(100, s.morale))}%`;
    this.barMorale.style.background = s.morale < 30 ? '#f87171' : s.morale < 55 ? '#fbbf24' : '#a78bfa';
    this.setGaugeAlert(this.gaugeMorale, s.morale < 25 ? 'crit' : s.morale < 45 ? 'warn' : 'ok');

    // Warning Ribbon
    if (s.activeWarnings.length > 0 && isPlaying) {
      this.alertRibbon.textContent = `ALERT: ${s.activeWarnings.slice(0, 2).join('  •  ')}`;
      this.alertRibbon.classList.remove('hud-hidden');
    } else {
      this.alertRibbon.classList.add('hud-hidden');
    }

    // Bottom Deck Live Readouts
    this.valH2Status.textContent =
      s.h2Buffer < 12 ? 'LOW H₂ (BOOST ELEC)' : s.h2Buffer > 85 ? 'SURPLUS H₂' : 'BALANCED';
    this.valH2Status.style.color = s.h2Buffer < 12 ? '#fbbf24' : '#38bdf8';

    this.valCropHealth.textContent =
      s.cropHealth > 70
        ? `${Math.round(s.cropHealth)}% THRIVING`
        : s.cropHealth > 40
        ? `${Math.round(s.cropHealth)}% STRESSED`
        : `${Math.round(s.cropHealth)}% WILTING`;
    this.valCropHealth.style.color = s.cropHealth > 70 ? '#34d399' : '#fbbf24';
    this.valFood.textContent = `${Math.round(s.foodRations)} rations`;

    this.valSolarKw.textContent = `${s.solarOutputKw.toFixed(1)} kW IN`;
    this.valLoadKw.textContent = `${s.powerDemandKw.toFixed(1)} kW`;

    if (s.batteryUpgrades >= 3) {
      this.btnExpandBatt.textContent = `BATTERY MAX (${s.batteryMaxKwh} kWh)`;
      this.btnExpandBatt.disabled = true;
    } else {
      this.btnExpandBatt.textContent = `EXPAND BATTERY (+40 kWh • 25 kWh)`;
      this.btnExpandBatt.disabled = s.batteryKwh < 30;
    }

    this.btnDormReroute.classList.toggle('active', s.controls.dormReroute);
    this.btnDormReroute.textContent = s.controls.dormReroute
      ? 'DORM REROUTE: ON (DARK)'
      : 'DORM REROUTE: OFF (-5.5 kW)';

    this.valCharter.textContent = `TRUST ${Math.round(s.charterTrust)}%`;
    this.valCrewSpeed.textContent =
      s.crewSpeedFactor < 0.92
        ? `${Math.round(s.crewSpeedFactor * 100)}% HYPOXIA FATIGUE`
        : '100% NOMINAL';
    this.valCrewSpeed.style.color = s.crewSpeedFactor < 0.92 ? '#f87171' : '#34d399';

    this.missionLog.textContent = s.lastLog;
  }

  private setGaugeAlert(el: HTMLElement, level: 'ok' | 'warn' | 'crit'): void {
    el.classList.toggle('warn', level === 'warn');
    el.classList.toggle('crit', level === 'crit');
  }
}
