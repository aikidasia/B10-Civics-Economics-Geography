import type { GameController, ToastEvent } from '../game/GameController';
import type { SoundManager } from '../audio/soundManager';
import {
  ORDERED_ZONES,
  formatDayIndex,
  formatHour,
  formatLongitude,
  formatUtcOffset,
} from '../data/worldData';

export class HudOverlay {
  private controller: GameController;
  private sound: SoundManager;

  private uiRoot = document.getElementById('ui-root')!;
  private hazardVignette = document.getElementById('hazard-vignette')!;
  private toastEl = document.getElementById('toast-banner')!;

  private hudShift = document.getElementById('hud-shift')!;
  private hudUtc = document.getElementById('hud-utc')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudStreak = document.getElementById('hud-streak')!;
  private hudRepVal = document.getElementById('hud-rep-val')!;
  private hudRepFill = document.getElementById('hud-rep-fill')!;

  private btnGuide = document.getElementById('btn-guide') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private clocksStrip = document.getElementById('world-clocks-strip')!;
  private clockCells: Array<{ offset: number; el: HTMLDivElement; timeEl: HTMLSpanElement }> = [];

  private queueCount = document.getElementById('queue-count')!;
  private flightQueueEl = document.getElementById('flight-queue')!;

  private consoleFlightId = document.getElementById('console-flight-id')!;
  private consoleBadges = document.getElementById('console-badges')!;
  private dispOrigName = document.getElementById('disp-orig-name')!;
  private dispOrigMeta = document.getElementById('disp-orig-meta')!;
  private dispDestName = document.getElementById('disp-dest-name')!;
  private dispDestMeta = document.getElementById('disp-dest-meta')!;
  private dispDuration = document.getElementById('disp-duration')!;
  private dispDepTime = document.getElementById('disp-dep-time')!;
  private dispDepDate = document.getElementById('disp-dep-date')!;
  private mathGuideBox = document.getElementById('math-guide-box')!;
  private dispArrTime = document.getElementById('disp-arr-time')!;

  private btnDayM1 = document.getElementById('btn-day-m1') as HTMLButtonElement;
  private btnDay0 = document.getElementById('btn-day-0') as HTMLButtonElement;
  private btnDayP1 = document.getElementById('btn-day-p1') as HTMLButtonElement;
  private lblDayM1 = document.getElementById('lbl-day-m1')!;
  private lblDay0 = document.getElementById('lbl-day-0')!;
  private lblDayP1 = document.getElementById('lbl-day-p1')!;
  private btnDispatch = document.getElementById('btn-dispatch') as HTMLButtonElement;

  private titleModal = document.getElementById('title-modal')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private endModal = document.getElementById('end-modal')!;
  private endKicker = document.getElementById('end-kicker')!;
  private endTitle = document.getElementById('end-title')!;
  private endSubtitle = document.getElementById('end-subtitle')!;
  private endScore = document.getElementById('end-score')!;
  private endAccuracy = document.getElementById('end-accuracy')!;
  private endIdl = document.getElementById('end-idl')!;
  private btnEndCta = document.getElementById('btn-end-cta') as HTMLButtonElement;

  private guideOpen = false;
  private toastTimeout: number | null = null;
  private lastClockMinuteKey = '';

  constructor(controller: GameController, sound: SoundManager) {
    this.controller = controller;
    this.sound = sound;

    this.buildWorldClocks();
    this.bindControls();

    this.controller.on('stateChanged', () => this.renderAll());
    this.controller.on('clockTick', () => this.renderLiveTimersAndClocks());
    this.controller.on('toast', (evt: ToastEvent) => this.showToast(evt));
  }

  markSceneReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'START SHIFT';
    this.renderAll();
  }

  private buildWorldClocks(): void {
    this.clocksStrip.innerHTML = '';
    this.clockCells = [];

    for (const offset of ORDERED_ZONES) {
      const cell = document.createElement('div');
      cell.className = 'clock-cell';
      if (offset === 12) cell.classList.add('idl-edge');

      const z = document.createElement('span');
      z.className = 'clock-zone';
      z.textContent = offset === 0 ? '±0' : offset > 0 ? `+${offset}` : `${offset}`;

      const t = document.createElement('span');
      t.className = 'clock-time';
      t.textContent = '12';

      cell.appendChild(z);
      cell.appendChild(t);

      cell.addEventListener('pointerenter', () => this.controller.setHighlightedZone(offset));
      cell.addEventListener('pointerleave', () => this.controller.setHighlightedZone(null));
      cell.addEventListener('click', () => {
        const next = this.controller.highlightedZoneOffset === offset ? null : offset;
        this.controller.setHighlightedZone(next);
        this.sound.play('tick', 0.45);
      });

      this.clocksStrip.appendChild(cell);
      this.clockCells.push({ offset, el: cell, timeEl: t });
    }
  }

  private bindControls(): void {
    this.btnStart.addEventListener('click', () => {
      if (this.btnStart.disabled) return;
      this.controller.startNewGame();
    });

    this.btnEndCta.addEventListener('click', () => {
      if (this.controller.screen === 'shift_complete') {
        this.controller.startShift(this.controller.shiftNumber + 1);
      } else {
        this.controller.startNewGame();
      }
    });

    this.btnGuide.addEventListener('click', () => {
      this.guideOpen = !this.guideOpen;
      this.btnGuide.classList.toggle('active', this.guideOpen);
      this.mathGuideBox.classList.toggle('open', this.guideOpen);
      this.sound.play('tick', 0.5);
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.sound.toggleMute();
      this.btnMute.textContent = muted ? 'MUTED' : 'AUDIO ON';
    });

    document.getElementById('btn-hr-m6')!.addEventListener('click', () => this.controller.adjustInputHour(-6));
    document.getElementById('btn-hr-m1')!.addEventListener('click', () => this.controller.adjustInputHour(-1));
    document.getElementById('btn-hr-p1')!.addEventListener('click', () => this.controller.adjustInputHour(1));
    document.getElementById('btn-hr-p6')!.addEventListener('click', () => this.controller.adjustInputHour(6));

    const bindDay = (btn: HTMLButtonElement, delta: -1 | 0 | 1) => {
      btn.addEventListener('click', () => this.controller.setInputDayDelta(delta));
    };
    bindDay(this.btnDayM1, -1);
    bindDay(this.btnDay0, 0);
    bindDay(this.btnDayP1, 1);

    this.btnDispatch.addEventListener('click', () => {
      this.controller.submitDispatch();
    });

    // Keyboard shortcuts for snappy desktop play
    window.addEventListener('keydown', (e) => {
      if (this.controller.screen === 'title') {
        if ((e.key === 'Enter' || e.key === ' ') && !this.btnStart.disabled) {
          e.preventDefault();
          this.controller.startNewGame();
        }
        return;
      }
      if (this.controller.screen !== 'playing') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.btnEndCta.click();
        }
        return;
      }

      if (e.key === 'ArrowRight' || e.key === '+' || e.key === '=') {
        e.preventDefault();
        this.controller.adjustInputHour(1);
      } else if (e.key === 'ArrowLeft' || e.key === '-') {
        e.preventDefault();
        this.controller.adjustInputHour(-1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.controller.adjustInputHour(6);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.controller.adjustInputHour(-6);
      } else if (e.key === '1') {
        this.controller.setInputDayDelta(-1);
      } else if (e.key === '2') {
        this.controller.setInputDayDelta(0);
      } else if (e.key === '3') {
        this.controller.setInputDayDelta(1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this.controller.submitDispatch();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        this.controller.cycleSelectedFlight();
      } else if (e.key.toLowerCase() === 'm') {
        const muted = this.sound.toggleMute();
        this.btnMute.textContent = muted ? 'MUTED' : 'AUDIO ON';
      }
    });
  }

  private showToast(evt: ToastEvent): void {
    this.toastEl.textContent = evt.text;
    this.toastEl.className = `visible ${evt.tone}`;
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
    }, 3400);
  }

  renderAll(): void {
    const c = this.controller;

    // Screen mode visibility
    this.uiRoot.classList.toggle('title-mode', c.screen === 'title');
    this.titleModal.classList.toggle('hidden', c.screen !== 'title');
    this.endModal.classList.toggle('hidden', c.screen !== 'shift_complete' && c.screen !== 'gameover');

    if (c.screen === 'shift_complete') {
      this.endKicker.textContent = `SHIFT ${c.shiftNumber} COMPLETE · ${c.shiftConfig.name.toUpperCase()}`;
      this.endTitle.textContent = 'TOWER CLEARED';
      this.endSubtitle.textContent = `High Score: ${c.highScore.toLocaleString()} · Ready for heavier global traffic?`;
      this.btnEndCta.textContent = `START SHIFT ${c.shiftNumber + 1}`;
      this.renderEndStats();
    } else if (c.screen === 'gameover') {
      this.endKicker.textContent = 'REPUTATION DEPLETED · RIVAL POACHING';
      this.endTitle.textContent = 'OPERATIONS SUSPENDED';
      this.endSubtitle.textContent = `High Score: ${c.highScore.toLocaleString()} · Re-sync the meridians and try again.`;
      this.btnEndCta.textContent = 'NEW SHIFT';
      this.renderEndStats();
    }

    // Top stats
    this.hudShift.textContent = `SHIFT ${c.shiftNumber} · ${c.completedInShift}/${c.shiftConfig.targetFlights}`;
    this.hudScore.textContent = c.score.toLocaleString();
    this.hudStreak.textContent = `${c.streak}×`;
    this.hudRepVal.textContent = `${Math.round(c.reputation)}%`;
    this.hudRepFill.style.width = `${Math.max(0, Math.min(100, c.reputation))}%`;
    this.hudRepFill.className = `rep-fill ${c.reputation <= 30 ? 'crit' : c.reputation <= 60 ? 'warn' : ''}`;

    // Soft red pulsing hazard vignette when rebooking alerts active or reputation critical
    const hazardActive = c.screen === 'playing' && (c.rebookAlerts.length > 0 || c.reputation <= 30);
    this.hazardVignette.classList.toggle('active', hazardActive);

    this.renderQueue();
    this.renderDispatchConsole();
    this.renderLiveTimersAndClocks();
  }

  private renderEndStats(): void {
    const c = this.controller;
    const total = c.stats.perfect + c.stats.missed;
    const acc = total > 0 ? Math.round((c.stats.perfect / total) * 100) : 100;
    this.endScore.textContent = c.score.toLocaleString();
    this.endAccuracy.textContent = `${acc}%`;
    this.endIdl.textContent = String(c.stats.idlCrossed);
  }

  private renderQueue(): void {
    const c = this.controller;
    const totalItems = c.queue.length + c.rebookAlerts.length;
    this.queueCount.textContent = `${totalItems} ACTIVE`;
    this.flightQueueEl.innerHTML = '';

    // Urgent Rebooking Alerts always pin to the top of the queue!
    for (const alert of c.rebookAlerts) {
      const card = document.createElement('div');
      card.className = 'rebook-card';

      const title = document.createElement('div');
      title.className = 'rebook-title';
      title.innerHTML = `<span>⚠ REBOOK ${alert.callsign} (${alert.origin.code}→${alert.dest.code})</span><span data-rb-timer="${alert.id}">${Math.ceil(alert.timeLeft)}s</span>`;

      const choices = document.createElement('div');
      choices.className = 'rebook-choices';
      alert.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rebook-btn';
        btn.textContent = opt.label;
        btn.addEventListener('click', () => this.controller.resolveRebook(alert.id, idx));
        choices.appendChild(btn);
      });

      card.appendChild(title);
      card.appendChild(choices);
      this.flightQueueEl.appendChild(card);
    }

    if (c.queue.length === 0 && c.rebookAlerts.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'queue-empty';
      empty.textContent = 'Scanning radar for next departure...';
      this.flightQueueEl.appendChild(empty);
      return;
    }

    for (const flight of c.queue) {
      const card = document.createElement('div');
      card.className = `flight-card${flight.id === c.selectedFlightId ? ' selected' : ''}${flight.isVip ? ' vip' : ''}`;
      card.addEventListener('click', () => this.controller.selectFlight(flight.id));

      const top = document.createElement('div');
      top.className = 'flight-card-top';

      const left = document.createElement('div');
      left.innerHTML = `<span class="flight-code">${flight.callsign}</span> <span class="flight-route">${flight.origin.code} → ${flight.dest.code}</span>`;

      const badges = document.createElement('div');
      badges.style.display = 'flex';
      badges.style.gap = '4px';
      if (flight.isVip) {
        badges.innerHTML += `<span class="badge vip">VIP</span>`;
      }
      if (flight.idlCrossing !== 'none') {
        badges.innerHTML += `<span class="badge idl">180° IDL</span>`;
      }

      top.appendChild(left);
      top.appendChild(badges);

      const bar = document.createElement('div');
      bar.className = 'timer-bar';
      const fill = document.createElement('div');
      fill.className = 'timer-fill';
      fill.dataset.flightTimer = flight.id;
      const pct = Math.max(0, Math.min(100, (flight.timeLeft / flight.maxTime) * 100));
      fill.style.width = `${pct}%`;
      if (pct < 25) fill.classList.add('crit');
      else if (pct < 50) fill.classList.add('warn');
      bar.appendChild(fill);

      card.appendChild(top);
      card.appendChild(bar);
      this.flightQueueEl.appendChild(card);
    }
  }

  private renderDispatchConsole(): void {
    const c = this.controller;
    const f = c.getSelectedFlight();

    // Update clock strip origin/dest highlights
    for (const cell of this.clockCells) {
      cell.el.classList.toggle('highlight-orig', f !== null && cell.offset === f.origin.utcOffset);
      cell.el.classList.toggle('highlight-dest', f !== null && cell.offset === f.dest.utcOffset);
    }

    if (!f) {
      this.consoleFlightId.textContent = 'AWAITING FLIGHT SELECTION';
      this.consoleBadges.innerHTML = '';
      this.dispOrigName.textContent = '—';
      this.dispOrigMeta.textContent = '—';
      this.dispDestName.textContent = '—';
      this.dispDestMeta.textContent = '—';
      this.dispDuration.textContent = '0h';
      this.dispDepTime.textContent = '--:00';
      this.dispDepDate.textContent = '---';
      this.btnDispatch.disabled = true;
      return;
    }

    this.consoleFlightId.textContent = `FLIGHT ${f.callsign} · SET LOCAL ARRIVAL`;
    let badgeHtml = '';
    if (f.isVip) badgeHtml += `<span class="badge vip">VIP 2× BONUS</span> `;
    if (f.idlCrossing === 'east') {
      badgeHtml += `<span class="badge idl">IDL EASTBOUND (-1 DAY)</span>`;
    } else if (f.idlCrossing === 'west') {
      badgeHtml += `<span class="badge idl">IDL WESTBOUND (+1 DAY)</span>`;
    }
    this.consoleBadges.innerHTML = badgeHtml;

    this.dispOrigName.textContent = `${f.origin.city} (${f.origin.code})`;
    this.dispOrigMeta.textContent = `${formatLongitude(f.origin.zoneLon)} · ${formatUtcOffset(f.origin.utcOffset)}`;
    this.dispDestName.textContent = `${f.dest.city} (${f.dest.code})`;
    this.dispDestMeta.textContent = `${formatLongitude(f.dest.zoneLon)} · ${formatUtcOffset(f.dest.utcOffset)}`;
    this.dispDuration.textContent = `✈ ${f.durationHours}h`;
    this.dispDepTime.textContent = formatHour(f.depHour);
    this.dispDepDate.textContent = formatDayIndex(f.depDayIndex);

    this.dispArrTime.textContent = formatHour(c.inputHour);
    this.lblDayM1.textContent = formatDayIndex(f.depDayIndex - 1);
    this.lblDay0.textContent = formatDayIndex(f.depDayIndex);
    this.lblDayP1.textContent = formatDayIndex(f.depDayIndex + 1);

    this.btnDayM1.classList.toggle('selected', c.inputDayDelta === -1);
    this.btnDay0.classList.toggle('selected', c.inputDayDelta === 0);
    this.btnDayP1.classList.toggle('selected', c.inputDayDelta === 1);

    this.btnDispatch.disabled = false;

    // 15° Math Guide (teaches the formula step-by-step without spoiling the final answer)
    const offsetDiff = f.dest.utcOffset - f.origin.utcOffset;
    const diffSign = offsetDiff >= 0 ? `+${offsetDiff}h` : `${offsetDiff}h`;
    const idlHint = f.idlCrossing === 'east'
      ? ' · Pacific IDL Eastbound: subtract 1 calendar day!'
      : f.idlCrossing === 'west'
        ? ' · Pacific IDL Westbound: add 1 calendar day!'
        : '';
    this.mathGuideBox.textContent =
      `15° RULE: ${formatUtcOffset(f.dest.utcOffset)} − (${formatUtcOffset(f.origin.utcOffset)}) = ${diffSign} zone shift → Start at ${formatHour(f.depHour)}, apply ${diffSign}, then add +${f.durationHours}h flight time.${idlHint}`;
  }

  private renderLiveTimersAndClocks(): void {
    const c = this.controller;

    // Update UTC Master clock & 24 glowing world clocks (throttled to minute changes)
    const h = Math.floor(c.utcHours);
    const m = Math.floor((c.utcHours - h) * 60);
    const minuteKey = `${h}:${m}`;
    if (minuteKey !== this.lastClockMinuteKey) {
      this.lastClockMinuteKey = minuteKey;
      this.hudUtc.textContent = `${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m} UTC`;

      for (const cell of this.clockCells) {
        const localH = ((h + cell.offset) % 24 + 24) % 24;
        cell.timeEl.textContent = `${localH < 10 ? '0' : ''}${localH}`;
        const isDay = localH >= 6 && localH < 18;
        cell.el.classList.toggle('day', isDay);
        cell.el.classList.toggle('night', !isDay);
      }
    }

    // Update flight queue progress bars smoothly without rebuilding DOM
    for (const flight of c.queue) {
      const fill = this.flightQueueEl.querySelector<HTMLElement>(`[data-flight-timer="${flight.id}"]`);
      if (fill) {
        const pct = Math.max(0, Math.min(100, (flight.timeLeft / flight.maxTime) * 100));
        fill.style.width = `${pct}%`;
        fill.className = `timer-fill${pct < 25 ? ' crit' : pct < 50 ? ' warn' : ''}`;
      }
    }

    // Update rebooking countdown text
    for (const alert of c.rebookAlerts) {
      const el = this.flightQueueEl.querySelector<HTMLElement>(`[data-rb-timer="${alert.id}"]`);
      if (el) {
        el.textContent = `${Math.max(0, Math.ceil(alert.timeLeft))}s`;
      }
    }
  }
}
