import { BUILDING_ORDER, BUILDINGS, ERAS } from './data';
import { ValleyAudio } from './audio';
import { ValleySimulation } from './simulation';
import { EraId, ToolId } from './types';

export class ValleyUI {
  private sim: ValleySimulation;
  private audio: ValleyAudio;
  private onStart: () => void;
  private onNewValley: () => void;
  private onSaveCheckpoint: () => void;

  private titleOverlay = document.getElementById('title-overlay')!;
  private uiLayer = document.getElementById('ui-layer')!;
  private startBtn = document.getElementById('start-btn') as HTMLButtonElement;

  private eraNumEl = document.getElementById('hud-era-num')!;
  private eraTitleEl = document.getElementById('hud-era-title')!;
  private eraGoalEl = document.getElementById('hud-era-goal')!;
  private verifyBtn = document.getElementById('verify-btn') as HTMLButtonElement;

  private resCoins = document.getElementById('res-coins')!;
  private resRice = document.getElementById('res-rice')!;
  private resPop = document.getElementById('res-pop')!;
  private resWater = document.getElementById('res-water')!;
  private resSmog = document.getElementById('res-smog')!;
  private resHealth = document.getElementById('res-health')!;
  private resGrid = document.getElementById('res-grid')!;

  private chipWater = document.getElementById('chip-water')!;
  private chipSmog = document.getElementById('chip-smog')!;
  private chipHealth = document.getElementById('chip-health')!;
  private chipGrid = document.getElementById('chip-grid')!;

  private btnBadges = document.getElementById('btn-badges') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;

  private toastBanner = document.getElementById('toast-banner')!;
  private toolbarEl = document.getElementById('build-toolbar')!;
  private toolHintEl = document.getElementById('tool-hint')!;

  private masteryModal = document.getElementById('mastery-modal')!;
  private masteryDomain = document.getElementById('mastery-domain')!;
  private masteryTitle = document.getElementById('mastery-title')!;
  private masteryQuestion = document.getElementById('mastery-question')!;
  private masteryChoices = document.getElementById('mastery-choices')!;
  private masteryFeedback = document.getElementById('mastery-feedback')!;
  private masteryAdvance = document.getElementById('mastery-advance') as HTMLButtonElement;
  private masteryClose = document.getElementById('mastery-close') as HTMLButtonElement;

  private badgesModal = document.getElementById('badges-modal')!;
  private badgesSummary = document.getElementById('badges-summary')!;
  private badgeGrid = document.getElementById('badge-grid')!;
  private badgesClose = document.getElementById('badges-close') as HTMLButtonElement;
  private btnExportCard = document.getElementById('btn-export-card') as HTMLButtonElement;
  private btnNewValley = document.getElementById('btn-new-valley') as HTMLButtonElement;

  private toastTimeout: number | null = null;
  private lastBuiltEra: EraId | 0 = 0;

  constructor(
    sim: ValleySimulation,
    audio: ValleyAudio,
    callbacks: {
      onStart: () => void;
      onNewValley: () => void;
      onSaveCheckpoint: () => void;
    }
  ) {
    this.sim = sim;
    this.audio = audio;
    this.onStart = callbacks.onStart;
    this.onNewValley = callbacks.onNewValley;
    this.onSaveCheckpoint = callbacks.onSaveCheckpoint;

    this.bindEvents();
    this.rebuildToolbar();
    this.refreshHud();
  }

  private bindEvents(): void {
    this.startBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('click');
      this.dismissTitle();
      this.onStart();
    });

    this.verifyBtn.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.openMasteryModal();
    });

    this.masteryClose.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.masteryModal.classList.add('hidden');
      this.sim.paused = false;
    });

    this.masteryAdvance.addEventListener('click', () => {
      this.audio.playSfx('era_unlock');
      const unlockedNext = this.sim.completeCurrentEraMastery();
      this.masteryModal.classList.add('hidden');
      this.sim.paused = false;
      this.rebuildToolbar();
      this.refreshHud();
      this.onSaveCheckpoint();
      if (!unlockedNext) {
        this.openBadgesModal();
      }
    });

    this.btnBadges.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.openBadgesModal();
    });

    this.badgesClose.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.badgesModal.classList.add('hidden');
    });

    this.btnExportCard.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.exportBadgeCardPng();
    });

    this.btnNewValley.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.badgesModal.classList.add('hidden');
      this.onNewValley();
      this.rebuildToolbar();
      this.refreshHud();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'Muted' : 'Sound';
    });

    this.btnPause.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.sim.paused = !this.sim.paused;
      this.btnPause.textContent = this.sim.paused ? 'Resume' : 'Pause';
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.titleOverlay.classList.contains('hidden') === false) {
        if (e.key === 'Enter' || e.key === ' ') {
          this.startBtn.click();
        }
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        this.btnMute.click();
      } else if (e.key === 'b' || e.key === 'B') {
        this.openBadgesModal();
      } else if (e.key === ' ') {
        e.preventDefault();
        this.btnPause.click();
      } else if (e.key >= '1' && e.key <= '9') {
        const idx = parseInt(e.key, 10) - 1;
        const bId = BUILDING_ORDER[idx];
        if (bId && BUILDINGS[bId].era <= this.sim.era) {
          this.selectTool(bId);
        }
      }
    });
  }

  dismissTitle(): void {
    this.titleOverlay.classList.add('hidden');
    this.uiLayer.classList.remove('hidden');
  }

  showToast(text: string, alert = false): void {
    this.toastBanner.textContent = text;
    this.toastBanner.classList.remove('hidden');
    this.toastBanner.classList.toggle('alert', alert);
    if (this.toastTimeout !== null) window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => {
      this.toastBanner.classList.add('hidden');
    }, 3400);
  }

  selectTool(tool: ToolId): void {
    if (tool === 'launch_raft') {
      this.sim.launchBambooRaft(false);
      return;
    }
    this.sim.selectedTool = tool;
    this.audio.playSfx('click', { volume: 0.45 });
    this.updateToolbarActiveState();
  }

  rebuildToolbar(): void {
    this.lastBuiltEra = this.sim.era;
    this.toolbarEl.innerHTML = '';

    for (const id of BUILDING_ORDER) {
      const def = BUILDINGS[id];
      const locked = def.era > this.sim.era;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tool-btn${locked ? ' locked' : ''}${this.sim.selectedTool === id ? ' active' : ''}`;
      btn.dataset.tool = id;
      btn.title = `${def.name} (${def.cost} Coins) — ${def.description}`;
      btn.innerHTML = `
        <span class="tool-era-tag">E${def.era}</span>
        <img src="assets/sprites/${def.spriteKey}.png" alt="${def.shortName}" />
        <span class="tool-name">${def.shortName}</span>
        <span class="tool-cost">${locked ? `Era ${def.era}` : `${def.cost}c`}</span>
      `;
      btn.addEventListener('click', () => {
        if (locked) {
          this.showToast(`Complete Era ${def.era - 1} Mastery to unlock ${def.name}!`, true);
          return;
        }
        this.selectTool(id);
      });
      this.toolbarEl.appendChild(btn);
    }

    // Launch Raft action button (Era 2+)
    const raftLocked = this.sim.era < 2;
    const raftBtn = document.createElement('button');
    raftBtn.type = 'button';
    raftBtn.className = `tool-btn${raftLocked ? ' locked' : ''}`;
    raftBtn.dataset.tool = 'launch_raft';
    raftBtn.title = 'Launch a Bamboo Trade Raft along the river current (Era 2+)';
    raftBtn.innerHTML = `
      <span class="tool-era-tag">E2</span>
      <img src="assets/sprites/raft.png" alt="Raft" />
      <span class="tool-name">Send Raft</span>
      <span class="tool-cost">${raftLocked ? 'Era 2' : 'Trade'}</span>
    `;
    raftBtn.addEventListener('click', () => {
      if (raftLocked) {
        this.showToast('Unlock Era 2 (Maritime Trade) to launch bamboo rafts!', true);
        return;
      }
      this.sim.launchBambooRaft(false);
    });
    this.toolbarEl.appendChild(raftBtn);

    // Demolish tool
    const demoBtn = document.createElement('button');
    demoBtn.type = 'button';
    demoBtn.className = `tool-btn${this.sim.selectedTool === 'demolish' ? ' active' : ''}`;
    demoBtn.dataset.tool = 'demolish';
    demoBtn.title = 'Clear a structure and refund 50% Coins';
    demoBtn.innerHTML = `
      <div class="tool-icon-glyph">✕</div>
      <span class="tool-name">Clear</span>
      <span class="tool-cost">50%</span>
    `;
    demoBtn.addEventListener('click', () => this.selectTool('demolish'));
    this.toolbarEl.appendChild(demoBtn);

    this.updateToolbarActiveState();
  }

  private updateToolbarActiveState(): void {
    const buttons = this.toolbarEl.querySelectorAll<HTMLButtonElement>('.tool-btn');
    buttons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === this.sim.selectedTool);
    });

    if (this.sim.selectedTool === 'demolish') {
      this.toolHintEl.textContent = 'Clear Tool: Tap any built structure to remove it and recover 50% Coins.';
      this.toolHintEl.classList.remove('hidden');
    } else if (this.sim.selectedTool !== 'launch_raft') {
      const def = BUILDINGS[this.sim.selectedTool];
      this.toolHintEl.textContent = `${def.name} (${def.cost} Coins) — ${def.description}`;
      this.toolHintEl.classList.remove('hidden');
    } else {
      this.toolHintEl.classList.add('hidden');
    }
  }

  refreshHud(): void {
    if (this.lastBuiltEra !== this.sim.era) {
      this.rebuildToolbar();
    }

    const eraDef = ERAS[this.sim.era];
    const goal = this.sim.getEngineeringGoalStatus();

    this.eraNumEl.textContent = String(this.sim.era);
    this.eraTitleEl.textContent = `Era ${this.sim.era}: ${eraDef.name}`;
    this.eraGoalEl.textContent = goal.progressText;
    this.verifyBtn.classList.toggle('hidden', !goal.met);

    this.resCoins.textContent = String(Math.floor(this.sim.coins));
    this.resRice.textContent = String(Math.floor(this.sim.rice));
    this.resPop.textContent = String(Math.floor(this.sim.population));
    this.resWater.textContent = `${Math.round(this.sim.waterLevel)}%`;
    this.resSmog.textContent = `${Math.round(this.sim.smogLevel)}%`;
    this.resHealth.textContent = `${Math.round(this.sim.healthIndex)}%`;
    this.resGrid.textContent = `${Math.round(this.sim.cleanGridPct)}%`;

    this.chipWater.classList.toggle('warn', this.sim.waterLevel > 72);
    this.chipSmog.classList.toggle('warn', this.sim.smogLevel > 25);
    this.chipSmog.classList.toggle('good', this.sim.era >= 3 && this.sim.smogLevel <= 15);
    this.chipHealth.classList.toggle('warn', this.sim.healthIndex < 65);
    this.chipHealth.classList.toggle('good', this.sim.healthIndex >= 85);
    this.chipGrid.classList.toggle('good', this.sim.cleanGridPct >= 100);

    const earnedCount = this.sim.badges.filter((b) => b.earned).length;
    this.btnBadges.textContent = `Badges (${earnedCount}/5)`;
    this.btnMute.textContent = this.audio.isMuted() ? 'Muted' : 'Sound';
    this.btnPause.textContent = this.sim.paused ? 'Resume' : 'Pause';
  }

  openMasteryModal(): void {
    const eraDef = ERAS[this.sim.era];
    const ch = eraDef.challenge;
    this.sim.paused = true;

    this.masteryDomain.textContent = ch.domain;
    this.masteryTitle.textContent = `Era ${this.sim.era} Mastery: ${ch.badgeTitle}`;
    this.masteryQuestion.textContent = ch.question;
    this.masteryChoices.innerHTML = '';
    this.masteryFeedback.classList.add('hidden');
    this.masteryAdvance.classList.add('hidden');
    this.masteryAdvance.textContent =
      this.sim.era < 5 ? `Unlock Era ${this.sim.era + 1}` : 'Claim Grand Steward Card';

    ch.choices.forEach((choiceText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.textContent = choiceText;
      btn.addEventListener('click', () => {
        if (idx === ch.correctIndex) {
          this.audio.playSfx('coin');
          btn.classList.add('correct');
          this.masteryFeedback.textContent = ch.successNote;
          this.masteryFeedback.className = 'modal-feedback success';
          this.masteryAdvance.classList.remove('hidden');
          // Disable all choices once answered correctly
          this.masteryChoices
            .querySelectorAll<HTMLButtonElement>('.choice-btn')
            .forEach((b) => (b.disabled = true));
        } else {
          this.audio.playSfx('demolish', { volume: 0.45 });
          btn.classList.add('wrong');
          this.masteryFeedback.textContent = `Hint: ${ch.hint}`;
          this.masteryFeedback.className = 'modal-feedback hint';
        }
      });
      this.masteryChoices.appendChild(btn);
    });

    this.masteryModal.classList.remove('hidden');
  }

  openBadgesModal(): void {
    const earnedCount = this.sim.badges.filter((b) => b.earned).length;
    this.badgesSummary.textContent =
      earnedCount === 5
        ? `Grand Valley Steward! All 5 cross-disciplinary eras mastered — Valley Score: ${Math.round(this.sim.score)} • Population: ${this.sim.population} • Clean Grid: ${this.sim.cleanGridPct}%.`
        : `Progress: ${earnedCount}/5 Era Badges Earned • Current Valley Score: ${Math.round(this.sim.score)}. Export your personalized mastery card anytime!`;

    this.badgeGrid.innerHTML = '';
    for (const rec of this.sim.badges) {
      const eraDef = ERAS[rec.era];
      const tile = document.createElement('div');
      tile.className = `badge-tile${rec.earned ? ' earned' : ''}`;
      tile.innerHTML = `
        <div class="badge-tile-head">
          <span>Era ${rec.era}</span>
          <span>${rec.earned ? '★ Mastered' : 'In Progress'}</span>
        </div>
        <div class="badge-tile-name">${eraDef.challenge.badgeTitle}</div>
        <div class="badge-tile-skill">${eraDef.challenge.badgeSkill}</div>
      `;
      this.badgeGrid.appendChild(tile);
    }

    this.badgesModal.classList.remove('hidden');
  }

  private exportBadgeCardPng(): void {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 700;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Luminous teak-and-emerald certificate backdrop
    const grad = ctx.createLinearGradient(0, 0, 1200, 700);
    grad.addColorStop(0, '#142620');
    grad.addColorStop(0.5, '#1d362d');
    grad.addColorStop(1, '#11201b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 700);

    // Ornate golden double border
    ctx.strokeStyle = '#f2c45a';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, 1152, 652);
    ctx.strokeStyle = 'rgba(242, 196, 90, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(38, 38, 1124, 624);

    // Header typography
    ctx.fillStyle = '#49c5d3';
    ctx.font = 'bold 20px VarelaRound, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SURYA-MEKHA RIVER VALLEY • CROSS-DISCIPLINARY CAPSTONE', 600, 90);

    ctx.fillStyle = '#f4cd74';
    ctx.font = 'bold 48px Spectral, serif';
    ctx.fillText('River Valley Steward Mastery Card', 600, 148);

    const earnedCount = this.sim.badges.filter((b) => b.earned).length;
    ctx.fillStyle = '#e8f1e4';
    ctx.font = '22px VarelaRound, sans-serif';
    ctx.fillText(
      `Badges Earned: ${earnedCount} / 5   •   Valley Score: ${Math.round(this.sim.score)}   •   Population: ${this.sim.population}   •   Clean Grid: ${this.sim.cleanGridPct}%`,
      600,
      195
    );

    // Five Era Badge Cards
    const cardW = 204;
    const cardH = 310;
    const gap = 20;
    const startX = (1200 - (5 * cardW + 4 * gap)) / 2;
    const startY = 245;

    this.sim.badges.forEach((rec, i) => {
      const x = startX + i * (cardW + gap);
      const y = startY;
      const eraDef = ERAS[rec.era];

      ctx.fillStyle = rec.earned ? 'rgba(72, 201, 138, 0.2)' : 'rgba(255, 255, 255, 0.05)';
      ctx.strokeStyle = rec.earned ? '#f2c45a' : 'rgba(229, 187, 108, 0.25)';
      ctx.lineWidth = rec.earned ? 3 : 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 16);
      ctx.fill();
      ctx.stroke();

      // Star / Emblem circle
      ctx.fillStyle = rec.earned ? '#f2c45a' : '#354840';
      ctx.beginPath();
      ctx.arc(x + cardW / 2, y + 72, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = rec.earned ? '#18241e' : '#96a69c';
      ctx.font = 'bold 28px Spectral, serif';
      ctx.fillText(rec.earned ? '★' : String(rec.era), x + cardW / 2, y + 82);

      ctx.fillStyle = '#49c5d3';
      ctx.font = 'bold 14px VarelaRound, sans-serif';
      ctx.fillText(`ERA ${rec.era}`, x + cardW / 2, y + 132);

      ctx.fillStyle = '#f4cd74';
      ctx.font = 'bold 18px Spectral, serif';
      ctx.fillText(eraDef.challenge.badgeTitle, x + cardW / 2, y + 165, cardW - 20);

      ctx.fillStyle = '#d3dfd1';
      ctx.font = '14px VarelaRound, sans-serif';
      ctx.fillText(eraDef.challenge.badgeSkill, x + cardW / 2, y + 202, cardW - 22);

      ctx.fillStyle = rec.earned ? '#9cf5c7' : '#8d9b92';
      ctx.font = 'bold 15px VarelaRound, sans-serif';
      ctx.fillText(rec.earned ? 'VERIFIED' : 'LOCKED', x + cardW / 2, y + 265);
    });

    ctx.fillStyle = '#9bb0a4';
    ctx.font = '16px VarelaRound, sans-serif';
    ctx.fillText('Awarded for cross-disciplinary mastery in Science, Mathematics, History, Civics & Clean-Grid Economics', 600, 622);

    const link = document.createElement('a');
    link.download = 'river-valley-steward-mastery-card.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    this.showToast('Personalized Mastery Badge Card exported as PNG!');
  }
}
