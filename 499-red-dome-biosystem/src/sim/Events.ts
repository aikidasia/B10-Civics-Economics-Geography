import { CrisisEvent, HabitatState } from '../types';

export function buildCrisisDeck(): Record<string, CrisisEvent> {
  return {
    storm_prep_vote: {
      id: 'storm_prep_vote',
      kind: 'charter',
      title: 'Sol 7 Charter Vote: Dust Storm Protocol',
      description:
        'Orbital telemetry confirms a 14-sol global dust storm arrives on Sol 10. Solar output will plunge by up to 78%. The crew assembly demands a vote on pre-storm rationing and shift schedules.',
      choices: [
        {
          id: 'compromise',
          label: 'Charter Compromise: Voluntary 15% Ration Trim',
          tag: 'CHARTER VOTE',
          effectsText: '+60 L H₂O saved, +35 rations, +5% Charter Trust, -4% Morale',
          apply: (s: HabitatState) => {
            s.waterL = Math.min(600, s.waterL + 60);
            s.foodRations += 35;
            s.charterTrust = Math.min(100, s.charterTrust + 5);
            s.morale = Math.max(0, s.morale - 4);
            s.rationFactor = 0.88;
            return 'Crew ratified the Storm Compromise. Water and food reserves bolstered.';
          },
        },
        {
          id: 'decree',
          label: 'Authoritarian Decree: Mandatory Double Shifts',
          tag: 'OVERRIDE VOTE',
          effectsText: '+40 kWh Battery charge & +80 L H₂O, -18% Morale, -16% Trust',
          apply: (s: HabitatState) => {
            s.batteryKwh = Math.min(s.batteryMaxKwh, s.batteryKwh + 40);
            s.waterL = Math.min(600, s.waterL + 80);
            s.morale = Math.max(0, s.morale - 18);
            s.charterTrust = Math.max(0, s.charterTrust - 16);
            return 'Commander bypassed the Charter. Reserves topped up, but crew resentment spiked.';
          },
        },
        {
          id: 'power_surge',
          label: 'Power Surge: Pre-cut Dorm Lighting for Capacitors',
          tag: 'DORM DARKNESS',
          effectsText: 'Enables Dorm Reroute (-5.5 kW), +30 kWh charge, -10% Morale',
          apply: (s: HabitatState) => {
            s.controls.dormReroute = true;
            s.batteryKwh = Math.min(s.batteryMaxKwh, s.batteryKwh + 30);
            s.morale = Math.max(0, s.morale - 10);
            return 'Living quarters plunged into low-power mode to bank emergency kWh.';
          },
        },
      ],
    },

    sabotage_stash: {
      id: 'sabotage_stash',
      kind: 'sabotage',
      title: 'Sabotage Roulette: Hidden Resource Stash',
      description:
        'Mass-balance telemetry shows an unexplained leak! Someone among the 12 astronauts is secretly siphoning water and O₂ canisters into a hidden locker stash out of dust-storm panic.',
      choices: [
        {
          id: 'charter_audit',
          label: 'Charter Audit: Transparent Peer Locker Check',
          tag: 'FAIR PROCESS',
          effectsText: 'Stops leak, recovers +55 L H₂O & +25 rations, +7% Morale, +8% Trust',
          apply: (s: HabitatState) => {
            s.sabotageActive = false;
            s.waterL = Math.min(600, s.waterL + 55);
            s.foodRations += 25;
            s.morale = Math.min(100, s.morale + 7);
            s.charterTrust = Math.min(100, s.charterTrust + 8);
            return 'Peer audit uncovered the hidden stash peacefully. Crew solidarity strengthened.';
          },
        },
        {
          id: 'lockdown_raid',
          label: 'Authoritarian Lockdown: Immediate Bunk Sweep',
          tag: 'DECREE',
          effectsText: 'Stops leak, recovers +75 L H₂O & +1.2% O₂, -17% Morale, -14% Trust',
          apply: (s: HabitatState) => {
            s.sabotageActive = false;
            s.waterL = Math.min(600, s.waterL + 75);
            s.o2Pct = Math.min(24, s.o2Pct + 1.2);
            s.morale = Math.max(0, s.morale - 17);
            s.charterTrust = Math.max(0, s.charterTrust - 14);
            return 'Lockdown sweep confiscated the stash immediately, fracturing crew trust.';
          },
        },
        {
          id: 'amnesty_rations',
          label: 'No-Questions Amnesty & Comfort Rations',
          tag: 'CONCILIATION',
          effectsText: 'Stops leak, costs 25 rations, +12% Morale, +5% Trust',
          apply: (s: HabitatState) => {
            s.sabotageActive = false;
            s.foodRations = Math.max(0, s.foodRations - 25);
            s.morale = Math.min(100, s.morale + 12);
            s.charterTrust = Math.min(100, s.charterTrust + 5);
            return 'Anonymous return bin recovered the gear; crew morale lifted by empathy.';
          },
        },
      ],
    },

    mid_storm_vote: {
      id: 'mid_storm_vote',
      kind: 'charter',
      title: 'Sol 16 Crisis Vote: Mid-Storm Power Allocation',
      description:
        'Six sols into the dust storm, solar panels are coated in crimson grit. Engineers want to cut greenhouse grow-lights; Botanists warn crops will die without power.',
      choices: [
        {
          id: 'hybrid_compromise',
          label: 'Charter Compromise: Alternating Bio-Shift Cycle',
          tag: 'CHARTER VOTE',
          effectsText: '+28 kWh Battery, +10% Crop Health, +6% Charter Trust',
          apply: (s: HabitatState) => {
            s.batteryKwh = Math.min(s.batteryMaxKwh, s.batteryKwh + 28);
            s.cropHealth = Math.min(100, s.cropHealth + 10);
            s.charterTrust = Math.min(100, s.charterTrust + 6);
            s.morale = Math.min(100, s.morale + 3);
            return 'Engineers and Botanists agreed on pulsed grow-lights, stabilizing both grids.';
          },
        },
        {
          id: 'dorm_blackout',
          label: 'Power Surge: Cut Dorm Heating & Lights',
          tag: 'POWER SURGE',
          effectsText: 'Dorm Reroute ON, +45 kWh Battery, -14% Morale',
          apply: (s: HabitatState) => {
            s.controls.dormReroute = true;
            s.batteryKwh = Math.min(s.batteryMaxKwh, s.batteryKwh + 45);
            s.morale = Math.max(0, s.morale - 14);
            return 'Dorms went dark to keep Sabatier and Hydroponics online through the storm.';
          },
        },
        {
          id: 'override_boost',
          label: 'Authoritarian Decree: Overclock Sabatier & Scrubbers',
          tag: 'OVERRIDE VOTE',
          effectsText: '-450 ppm CO₂, +1.5% O₂, +45 L H₂O, -20% Morale, -15% Trust',
          apply: (s: HabitatState) => {
            s.co2Ppm = Math.max(350, s.co2Ppm - 450);
            s.o2Pct = Math.min(24, s.o2Pct + 1.5);
            s.waterL = Math.min(600, s.waterL + 45);
            s.morale = Math.max(0, s.morale - 20);
            s.charterTrust = Math.max(0, s.charterTrust - 15);
            return 'Emergency override purged CO₂ and recycled water, sparking angry protests.';
          },
        },
      ],
    },

    final_charter_accord: {
      id: 'final_charter_accord',
      kind: 'charter',
      title: 'Sol 25 Accord: Post-Storm Recovery Charter',
      description:
        'The dust storm has finally cleared and solar arrays are surging back to life! The crew proposes a permanent Colony Charter amendment to restore full rations and celebrate.',
      choices: [
        {
          id: 'ratify_accord',
          label: 'Ratify Full-Ration Recovery Charter',
          tag: 'CHARTER VOTE',
          effectsText: 'Restores full rations, +15% Morale, +10% Trust, Dorm Reroute OFF',
          apply: (s: HabitatState) => {
            s.rationFactor = 1.0;
            s.controls.dormReroute = false;
            s.morale = Math.min(100, s.morale + 15);
            s.charterTrust = Math.min(100, s.charterTrust + 10);
            return 'Full rations and warm dorm lighting restored! Crew celebrates clearing skies.';
          },
        },
        {
          id: 'cautious_reserve',
          label: 'Cautious Charter: Bank Surplus Before Celebrating',
          tag: 'PRUDENT',
          effectsText: '+50 L H₂O, +35 kWh Battery, +5% Morale, +4% Trust',
          apply: (s: HabitatState) => {
            s.waterL = Math.min(600, s.waterL + 50);
            s.batteryKwh = Math.min(s.batteryMaxKwh, s.batteryKwh + 35);
            s.morale = Math.min(100, s.morale + 5);
            s.charterTrust = Math.min(100, s.charterTrust + 4);
            return 'Crew voted to top off reserves first for a rock-solid final stretch.';
          },
        },
      ],
    },
  };
}
