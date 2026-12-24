import { councilAudio } from './audio';
import { DiplomacySimulation } from './simulation';
import { AccordId, ComplianceTier, GameStateSnapshot } from './types';

export class CouncilUI {
  private sim: DiplomacySimulation;
  private toastTimer: number | null = null;

  private hudTrustVal = document.getElementById('hud-trust-val')!;
  private hudTrustBar = document.getElementById('hud-trust-bar')!;
  private hudGaVal = document.getElementById('hud-ga-val')!;
  private hudGaBar = document.getElementById('hud-ga-bar')!;
  private hudTurn = document.getElementById('hud-turn')!;
  private hudDc = document.getElementById('hud-dc')!;
  private hudVeto = document.getElementById('hud-veto')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private crisisBanner = document.getElementById('crisis-banner')!;
  private crisisTitle = document.getElementById('crisis-title')!;
  private crisisDesc = document.getElementById('crisis-desc')!;
  private crisisActions = document.getElementById('crisis-actions')!;
  private statusToast = document.getElementById('status-toast')!;

  private consoleAccordTitle = document.getElementById('console-accord-title')!;
  private consoleAccordStatus = document.getElementById('console-accord-status')!;
  private btnSafeguard = document.getElementById('btn-safeguard') as HTMLButtonElement;
  private safeguardHint = document.getElementById('safeguard-hint')!;
  private targetHint = document.getElementById('target-hint')!;

  private btnLobby = document.getElementById('btn-lobby') as HTMLButtonElement;
  private btnAirlift = document.getElementById('btn-airlift') as HTMLButtonElement;
  private btnVote = document.getElementById('btn-vote') as HTMLButtonElement;
  private btnEndTurn = document.getElementById('btn-end-turn') as HTMLButtonElement;

  private titleModal = document.getElementById('title-modal')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private gameoverModal = document.getElementById('gameover-modal')!;
  private gameoverEmblem = document.getElementById('gameover-emblem')!;
  private gameoverTitle = document.getElementById('gameover-title')!;
  private gameoverDesc = document.getElementById('gameover-desc')!;
  private statRatified = document.getElementById('stat-ratified')!;
  private statTrust = document.getElementById('stat-trust')!;
  private statScore = document.getElementById('stat-score')!;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  constructor(sim: DiplomacySimulation) {
    this.sim = sim;
    this.bindControls();
    this.bindSimEvents();
    this.render(this.sim.getSnapshot());
  }

  private bindControls(): void {
    this.btnStart.addEventListener('click', () => {
      councilAudio.unlockAndStartBgm();
      councilAudio.playSfx('gavel_ratify');
      this.sim.startSession();
    });

    this.btnRestart.addEventListener('click', () => {
      councilAudio.unlockAndStartBgm();
      councilAudio.playSfx('paper_click');
      this.sim.restartSession();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = councilAudio.toggleMute();
      this.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
    });

    document.querySelectorAll<HTMLButtonElement>('#accord-pills .accord-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.accord as AccordId;
        councilAudio.playSfx('paper_click');
        this.sim.selectAccord(id);
      });
    });

    document.querySelectorAll<HTMLButtonElement>('#clause-grid .clause-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tier = btn.dataset.tier as ComplianceTier;
        if (this.sim.draftTier(tier)) {
          councilAudio.playSfx('paper_click');
        }
      });
    });

    this.btnSafeguard.addEventListener('click', () => {
      if (this.sim.toggleSovereignSafeguard()) {
        councilAudio.playSfx('paper_click');
      }
    });

    this.btnLobby.addEventListener('click', () => {
      councilAudio.playSfx('paper_click');
      this.sim.setTargetMode('lobby');
    });

    this.btnAirlift.addEventListener('click', () => {
      const snap = this.sim.getSnapshot();
      if (snap.targetMode === 'airlift') {
        // Clicking Airlift a second time dispatches immediately to highest-priority region
        this.sim.dispatchAirlift();
      } else {
        councilAudio.playSfx('paper_click');
        this.sim.setTargetMode('airlift');
      }
    });

    this.btnVote.addEventListener('click', () => {
      this.sim.callCouncilVote();
    });

    this.btnEndTurn.addEventListener('click', () => {
      councilAudio.playSfx('paper_click', 0.9);
      this.sim.endTurn();
    });
  }

  private bindSimEvents(): void {
    this.sim.on('stateChanged', (snap) => this.render(snap));
    this.sim.on('toast', (msg) => this.showToast(msg));
    this.sim.on('airlift', () => councilAudio.playSfx('airlift_chime'));
    this.sim.on('blocPulse', () => councilAudio.playSfx('lobby_pulse'));
    this.sim.on('optOutTriggered', () => councilAudio.playSfx('opt_out'));
    this.sim.on('crisisTriggered', () => councilAudio.playSfx('crisis_alert'));
    this.sim.on('voteResult', (res) => {
      if (res.outcome === 'vetoed') {
        councilAudio.playSfx('gavel_veto');
      } else if (res.outcome === 'ratified') {
        councilAudio.playSfx('gavel_ratify');
      } else {
        councilAudio.playSfx('paper_click');
      }
    });
  }

  private showToast(msg: string): void {
    this.statusToast.textContent = msg;
    this.statusToast.classList.add('show');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.statusToast.classList.remove('show');
    }, 4200);
  }

  private render(snap: GameStateSnapshot): void {
    // Modals & gameplay HUD visibility
    const uiLayer = document.getElementById('ui-layer');
    uiLayer?.classList.toggle('hidden', snap.screen !== 'playing');
    this.titleModal.classList.toggle('hidden', snap.screen !== 'title');
    this.gameoverModal.classList.toggle('hidden', snap.screen !== 'gameover');

    if (snap.screen === 'gameover') {
      this.gameoverEmblem.textContent = snap.won ? 'MULTILATERAL TRIUMPH' : 'SESSION SUSPENDED';
      this.gameoverTitle.textContent = snap.won
        ? 'Global Accords Ratified'
        : 'Diplomatic Impasse';
      this.gameoverDesc.textContent = snap.endReason;
      this.statRatified.textContent = `${snap.ratifiedCount} / 3`;
      this.statTrust.textContent = `${snap.globalTrust}%`;
      this.statScore.textContent = String(snap.score);
    }

    // Top HUD meters
    this.hudTrustVal.textContent = `${snap.globalTrust}%`;
    this.hudTrustBar.style.width = `${snap.globalTrust}%`;
    this.hudTrustBar.style.background =
      snap.globalTrust <= 25 ? '#C93B34' : snap.globalTrust <= 50 ? '#D9822B' : '#009EDB';

    this.hudGaVal.textContent = `${snap.gaConsensus}%`;
    this.hudGaBar.style.width = `${snap.gaConsensus}%`;
    this.hudGaBar.style.background = snap.gaConsensus >= 65 ? '#238B5F' : '#D9822B';

    this.hudTurn.textContent = `SESSION ${Math.min(snap.turn, snap.maxTurns)} / ${snap.maxTurns}`;
    this.hudDc.textContent = `DC: ${snap.diplomaticCapital}`;

    this.hudVeto.textContent =
      snap.vetoRiskCount > 0 ? `VETO RISK: ${snap.vetoRiskCount}` : 'NO VETO RISK';
    this.hudVeto.classList.toggle('veto-danger', snap.vetoRiskCount > 0);
    this.hudVeto.classList.toggle('veto-safe', snap.vetoRiskCount === 0);

    // Accord selector pills
    document.querySelectorAll<HTMLButtonElement>('#accord-pills .accord-pill').forEach((btn) => {
      const id = btn.dataset.accord as AccordId;
      const acc = snap.accords[id];
      btn.classList.toggle('active', id === snap.activeAccordId && !acc.ratified);
      btn.classList.toggle('ratified', acc.ratified);
      btn.textContent = acc.ratified ? `✓ ${acc.shortName}` : acc.shortName;
    });

    // Crisis Banner
    if (snap.activeCrisis && !snap.activeCrisis.resolved) {
      this.crisisBanner.classList.add('visible');
      this.crisisTitle.textContent = `${snap.activeCrisis.title} (${snap.activeCrisis.turnsRemaining} TURN${snap.activeCrisis.turnsRemaining === 1 ? '' : 'S'} LEFT)`;
      this.crisisDesc.textContent = snap.activeCrisis.description;
      this.crisisActions.innerHTML = '';

      if (snap.activeCrisis.type === 'pandemic') {
        const btn = document.createElement('button');
        btn.className = 'crisis-btn';
        btn.textContent = 'Emergency Protocol (2 DC)';
        btn.disabled = snap.diplomaticCapital < 2;
        btn.onclick = () => {
          if (this.sim.resolveCrisisAction('emergency_protocol')) {
            councilAudio.playSfx('gavel_ratify');
          }
        };
        this.crisisActions.appendChild(btn);
      } else {
        const btnAudit = document.createElement('button');
        btnAudit.className = 'crisis-btn';
        btnAudit.textContent = 'Independent Audit (1 DC)';
        btnAudit.disabled = snap.diplomaticCapital < 1;
        btnAudit.onclick = () => {
          if (this.sim.resolveCrisisAction('audit')) {
            councilAudio.playSfx('paper_click');
          }
        };

        const btnBack = document.createElement('button');
        btnBack.className = 'crisis-btn';
        btnBack.textContent = 'Quiet Backchannel (1 DC)';
        btnBack.disabled = snap.diplomaticCapital < 1;
        btnBack.onclick = () => {
          if (this.sim.resolveCrisisAction('backchannel')) {
            councilAudio.playSfx('paper_click');
          }
        };

        this.crisisActions.appendChild(btnAudit);
        this.crisisActions.appendChild(btnBack);
      }
    } else {
      this.crisisBanner.classList.remove('visible');
    }

    // Bottom Diplomatic Console
    const activeAccord = snap.accords[snap.activeAccordId];
    this.consoleAccordTitle.textContent = `${activeAccord.name} — Treaty Clauses`;
    this.consoleAccordStatus.textContent = activeAccord.ratified
      ? 'RATIFIED'
      : `Vetoes: ${activeAccord.vetoCount}`;

    document.querySelectorAll<HTMLButtonElement>('#clause-grid .clause-card').forEach((btn) => {
      const tier = btn.dataset.tier as ComplianceTier;
      btn.classList.toggle('selected', activeAccord.tier === tier);
      btn.disabled = activeAccord.ratified || (snap.diplomaticCapital < 1 && activeAccord.tier !== tier);
    });

    this.btnSafeguard.classList.toggle('on', activeAccord.sovereignSafeguard);
    this.btnSafeguard.classList.toggle('off', !activeAccord.sovereignSafeguard);
    this.btnSafeguard.textContent = activeAccord.sovereignSafeguard
      ? 'SAFEGUARD: ON (1 DC)'
      : 'SAFEGUARD: OFF (1 DC)';
    this.btnSafeguard.disabled = activeAccord.ratified || snap.diplomaticCapital < 1;
    this.safeguardHint.textContent = activeAccord.sovereignSafeguard
      ? 'Voluntary inspection active — prevents sovereign opt-outs'
      : 'WARNING: Sovereign powers will opt out without safeguards!';

    this.btnLobby.classList.toggle('mode-active', snap.targetMode === 'lobby');
    this.btnLobby.disabled = snap.diplomaticCapital < 1;

    this.btnAirlift.classList.toggle('mode-active', snap.targetMode === 'airlift');
    this.btnAirlift.disabled = snap.diplomaticCapital < 1 || snap.airliftsThisTurn >= 2;

    this.btnVote.disabled = activeAccord.ratified || snap.diplomaticCapital < 1;

    if (snap.targetMode === 'lobby') {
      this.targetHint.textContent = 'TAP A BLOC SEAT OR MAP PIN TO LOBBY';
    } else if (snap.targetMode === 'airlift') {
      this.targetHint.textContent = 'TAP A REGION ON MAP (OR CLICK AIRLIFT AGAIN)';
    } else {
      this.targetHint.textContent = 'Tap any regional bloc on the map to lobby';
    }

    this.btnMute.textContent = councilAudio.isMuted() ? 'SFX OFF' : 'SFX ON';
  }
}
