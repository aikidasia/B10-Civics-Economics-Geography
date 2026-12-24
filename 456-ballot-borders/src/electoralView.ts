import { createInitialECStates, EC_PRESETS } from './scenarios';
import type { ECAllocationRule, ECState } from './types';

export interface ECSummary {
  blueEV: number;
  coralEV: number;
  totalEV: number;
  bluePopMillions: number;
  coralPopMillions: number;
  totalPopMillions: number;
  bluePopPct: number;
  coralPopPct: number;
  ecWinner: 'blue' | 'coral' | 'tie';
  popWinner: 'blue' | 'coral' | 'tie';
  diverged: boolean;
}

export function computeECSummary(states: ECState[], rule: ECAllocationRule): ECSummary {
  let blueEV = 0;
  let coralEV = 0;
  let bluePop = 0;
  let coralPop = 0;

  for (const st of states) {
    const bPop = st.popMillions * st.blueShare;
    const cPop = st.popMillions * (1 - st.blueShare);
    bluePop += bPop;
    coralPop += cPop;

    if (rule === 'winner-take-all') {
      if (st.blueShare >= 0.5) {
        blueEV += st.ev;
      } else {
        coralEV += st.ev;
      }
    } else if (rule === 'proportional') {
      const bEv = Math.round(st.ev * st.blueShare);
      blueEV += bEv;
      coralEV += st.ev - bEv;
    } else {
      // Congressional District method: 2 Senate EVs to statewide winner + House seats proportional with slight winner bonus
      const senateBlue = st.blueShare >= 0.5 ? 2 : 0;
      const senateCoral = 2 - senateBlue;
      // Cube-law-lite seat curve for single-member districts
      const tilt = Math.max(0, Math.min(1, 0.5 + (st.blueShare - 0.5) * 1.45));
      const houseBlue = Math.round(st.houseSeats * tilt);
      const houseCoral = st.houseSeats - houseBlue;
      blueEV += senateBlue + houseBlue;
      coralEV += senateCoral + houseCoral;
    }
  }

  const totalEV = blueEV + coralEV;
  const totalPop = bluePop + coralPop;
  const bluePopPct = totalPop > 0 ? (bluePop / totalPop) * 100 : 50;
  const coralPopPct = 100 - bluePopPct;

  const ecWinner = blueEV > coralEV ? 'blue' : coralEV > blueEV ? 'coral' : 'tie';
  const popWinner = bluePop > coralPop + 0.001 ? 'blue' : coralPop > bluePop + 0.001 ? 'coral' : 'tie';

  return {
    blueEV,
    coralEV,
    totalEV,
    bluePopMillions: bluePop,
    coralPopMillions: coralPop,
    totalPopMillions: totalPop,
    bluePopPct,
    coralPopPct,
    ecWinner,
    popWinner,
    diverged: ecWinner !== 'tie' && popWinner !== 'tie' && ecWinner !== popWinner,
  };
}

export class ElectoralCollegeController {
  private container: HTMLElement;
  private states: ECState[];
  private rule: ECAllocationRule = 'winner-take-all';
  private selectedStateId: string;
  private onInteract: () => void;

  constructor(container: HTMLElement, onInteract: () => void) {
    this.container = container;
    this.states = createInitialECStates();
    this.selectedStateId = this.states[2].id; // Rustbelt swing state
    this.onInteract = onInteract;
    this.render();
  }

  public applyPreset(presetKey: 'split' | 'battleground' | 'proportional'): void {
    const preset = EC_PRESETS[presetKey];
    for (const st of this.states) {
      if (preset.shares[st.id] !== undefined) {
        st.blueShare = preset.shares[st.id];
      }
    }
    this.onInteract();
    this.render();
  }

  public setRule(rule: ECAllocationRule): void {
    this.rule = rule;
    this.onInteract();
    this.render();
  }

  public render(): void {
    const summary = computeECSummary(this.states, this.rule);
    const selected = this.states.find((s) => s.id === this.selectedStateId) ?? this.states[0];
    const ecBluePct = (summary.blueEV / summary.totalEV) * 100;

    const ruleLabel =
      this.rule === 'winner-take-all'
        ? 'Winner-Take-All (48 states)'
        : this.rule === 'district'
        ? 'Congressional District Method'
        : 'Proportional EV Split';

    const insightHtml = summary.diverged
      ? `<div class="ec-callout alert">
           <strong>EC / Popular Vote Split!</strong>
           ${summary.popWinner === 'blue' ? 'Blue' : 'Coral'} wins the National Popular Vote
           (${(summary.popWinner === 'blue' ? summary.bluePopPct : summary.coralPopPct).toFixed(1)}%),
           but ${summary.ecWinner === 'blue' ? 'Blue' : 'Coral'} wins the Electoral College
           (${summary.ecWinner === 'blue' ? summary.blueEV : summary.coralEV}–${summary.ecWinner === 'blue' ? summary.coralEV : summary.blueEV})
           under <em>${ruleLabel}</em>!
         </div>`
      : `<div class="ec-callout ok">
           <strong>Aligned Outcome:</strong>
           ${summary.ecWinner === 'tie' ? 'Exact 269–269 Tie' : `${summary.ecWinner === 'blue' ? 'Blue' : 'Coral'} wins both`}
           Electoral College (${summary.blueEV}–${summary.coralEV}) and Popular Vote (${summary.bluePopPct.toFixed(1)}%–${summary.coralPopPct.toFixed(1)}%).
           Try shifting a swing state or switching to <em>Winner-Take-All</em>!
         </div>`;

    const stateCards = this.states
      .map((st) => {
        const isBlue = st.blueShare >= 0.5;
        const pctBlue = Math.round(st.blueShare * 100);
        const pctCoral = 100 - pctBlue;
        const margin = Math.abs(pctBlue - 50) * 2;
        const leanClass =
          margin <= 4 ? 'swing' : isBlue ? 'blue' : 'coral';
        const isSelected = st.id === selected.id;
        return `
          <button class="ec-state-tile ${leanClass} ${isSelected ? 'selected' : ''}" data-state-id="${st.id}" type="button">
            <div class="ec-tile-top">
              <span class="ec-abbr">${st.abbr}</span>
              <span class="ec-ev">${st.ev} EV</span>
            </div>
            <div class="ec-tile-name">${st.name}</div>
            <div class="ec-tile-bar">
              <div class="ec-tile-blue" style="width:${pctBlue}%"></div>
            </div>
            <div class="ec-tile-meta">${isBlue ? `B ${pctBlue}%` : `C ${pctCoral}%`} · ${st.popMillions.toFixed(1)}M</div>
          </button>
        `;
      })
      .join('');

    this.container.innerHTML = `
      <div class="ec-layout">
        <div class="ec-header-row">
          <div>
            <h2 class="ec-title">Electoral College vs. National Popular Vote</h2>
            <p class="ec-sub">Click any state tile to adjust its voter lean or flip it, and compare allocation rules across 538 Electoral Votes (270 to win).</p>
          </div>
          <div class="ec-controls-row">
            <div class="ec-pill-group" role="group" aria-label="Allocation rule">
              <button type="button" class="ec-pill ${this.rule === 'winner-take-all' ? 'active' : ''}" data-rule="winner-take-all">Winner-Take-All</button>
              <button type="button" class="ec-pill ${this.rule === 'district' ? 'active' : ''}" data-rule="district">District Method</button>
              <button type="button" class="ec-pill ${this.rule === 'proportional' ? 'active' : ''}" data-rule="proportional">Proportional EV</button>
            </div>
            <div class="ec-pill-group" role="group" aria-label="Presets">
              <button type="button" class="ec-preset-btn" data-preset="split">Split Demo</button>
              <button type="button" class="ec-preset-btn" data-preset="battleground">Swing Map</button>
              <button type="button" class="ec-preset-btn" data-preset="proportional">Close Race</button>
            </div>
          </div>
        </div>

        <div class="ec-bars-panel">
          <div class="ec-bar-block">
            <div class="ec-bar-labels">
              <span class="blue-text">Blue: <strong>${summary.blueEV} EV</strong></span>
              <span class="ec-bar-mid">ELECTORAL COLLEGE (270 TO WIN)</span>
              <span class="coral-text"><strong>${summary.coralEV} EV</strong> :Coral</span>
            </div>
            <div class="ec-meter">
              <div class="ec-meter-blue" style="width:${ecBluePct.toFixed(2)}%"></div>
              <div class="ec-meter-midline" title="270 EV Majority"></div>
            </div>
          </div>
          <div class="ec-bar-block">
            <div class="ec-bar-labels">
              <span class="blue-text">Blue: <strong>${summary.bluePopPct.toFixed(1)}%</strong> (${summary.bluePopMillions.toFixed(1)}M)</span>
              <span class="ec-bar-mid">NATIONAL POPULAR VOTE</span>
              <span class="coral-text">(${summary.coralPopMillions.toFixed(1)}M) <strong>${summary.coralPopPct.toFixed(1)}%</strong> :Coral</span>
            </div>
            <div class="ec-meter">
              <div class="ec-meter-blue" style="width:${summary.bluePopPct.toFixed(2)}%"></div>
              <div class="ec-meter-midline" title="50% Popular Vote"></div>
            </div>
          </div>
          ${insightHtml}
        </div>

        <div class="ec-body-grid">
          <div class="ec-cartogram">
            ${stateCards}
          </div>
          <div class="ec-inspector">
            <div class="ec-insp-head">
              <span class="ec-insp-abbr">${selected.abbr}</span>
              <div>
                <h3>${selected.name}</h3>
                <div class="ec-insp-sub">${selected.ev} Electoral Votes (2 Senate + ${selected.houseSeats} House) · ${selected.popMillions.toFixed(1)}M Voters</div>
              </div>
            </div>
            <div class="ec-slider-wrap">
              <div class="ec-slider-labels">
                <span class="blue-text">Blue ${Math.round(selected.blueShare * 100)}%</span>
                <span class="coral-text">Coral ${Math.round((1 - selected.blueShare) * 100)}%</span>
              </div>
              <input
                type="range"
                class="ec-slider"
                min="25"
                max="75"
                step="1"
                value="${Math.round(selected.blueShare * 100)}"
                aria-label="${selected.name} Blue vote share"
              />
              <div class="ec-quick-btns">
                <button type="button" class="ec-quick" data-delta="-0.06">Shift Coral +6%</button>
                <button type="button" class="ec-quick" data-flip="1">Flip State</button>
                <button type="button" class="ec-quick" data-delta="0.06">Shift Blue +6%</button>
              </div>
            </div>
            <div class="ec-apportion-note">
              <strong>Apportionment Weight:</strong>
              ${(selected.ev / selected.popMillions).toFixed(2)} EV per million voters.
              Smaller states gain extra weight from the fixed +2 Senate electors, while Winner-Take-All discards all losing-party votes in each state.
            </div>
          </div>
        </div>
      </div>
    `;

    // Bind events
    this.container.querySelectorAll<HTMLButtonElement>('[data-state-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.stateId!;
        if (this.selectedStateId === id) {
          // Clicking already-selected state flips it slightly across 50%
          const st = this.states.find((s) => s.id === id);
          if (st) {
            st.blueShare = st.blueShare >= 0.5 ? 0.48 : 0.52;
          }
        } else {
          this.selectedStateId = id;
        }
        this.onInteract();
        this.render();
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-rule]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setRule(btn.dataset.rule as ECAllocationRule);
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.applyPreset(btn.dataset.preset as 'split' | 'battleground' | 'proportional');
      });
    });

    const slider = this.container.querySelector<HTMLInputElement>('.ec-slider');
    if (slider) {
      slider.addEventListener('input', () => {
        selected.blueShare = Number(slider.value) / 100;
        this.render();
      });
      slider.addEventListener('change', () => {
        this.onInteract();
      });
    }

    this.container.querySelectorAll<HTMLButtonElement>('[data-delta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.dataset.delta);
        selected.blueShare = Math.max(0.25, Math.min(0.75, selected.blueShare + delta));
        this.onInteract();
        this.render();
      });
    });

    const flipBtn = this.container.querySelector<HTMLButtonElement>('[data-flip]');
    if (flipBtn) {
      flipBtn.addEventListener('click', () => {
        selected.blueShare = Math.max(0.25, Math.min(0.75, 1 - selected.blueShare));
        this.onInteract();
        this.render();
      });
    }
  }
}
