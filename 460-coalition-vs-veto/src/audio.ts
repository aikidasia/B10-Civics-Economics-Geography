import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName =
  | 'click'
  | 'gavel'
  | 'veto'
  | 'override'
  | 'warning'
  | 'election'
  | 'shock'
  | 'advance';

export class CivicAudio {
  private mgr: AudioManager;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmRunning = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.55,
      muteStorageKey: 'coalition_vs_veto_muted',
    });
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmRunning) {
      this.startProceduralBgm();
    }
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public toggleMute(): boolean {
    this.mgr.unlock();
    const muted = this.mgr.toggleMute();
    if (!muted && !this.bgmRunning) {
      this.startProceduralBgm();
    }
    return muted;
  }

  private startProceduralBgm(): void {
    const ctx = this.mgr.context;
    const bgmGain = this.mgr.bgmGain;
    if (!ctx || !bgmGain) return;
    this.bgmRunning = true;

    // Subtle, cerebral civic-strategy ambient pulse (D Dorian / D minor9 progressions)
    const bassNotes = [73.42, 73.42, 65.41, 82.41]; // D2, D2, C2, E2
    const arpNotes = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 293.66];

    const playStep = () => {
      if (!this.bgmRunning) return;
      const c = this.mgr.context;
      const g = this.mgr.bgmGain;
      if (!c || !g || c.state !== 'running') return;

      const now = c.currentTime;
      const step = this.bgmStep++;

      // Soft warm pulse on every 4th step
      if (step % 4 === 0) {
        const bassFreq = bassNotes[Math.floor(step / 4) % bassNotes.length];
        const osc = c.createOscillator();
        const filter = c.createBiquadFilter();
        const env = c.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(bassFreq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(240, now);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.26, now + 0.08);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

        osc.connect(filter);
        filter.connect(env);
        env.connect(g);
        osc.start(now);
        osc.stop(now + 1.6);
      }

      // Delicate civic ticker / strategy arpeggio
      const arpFreq = arpNotes[step % arpNotes.length];
      const osc2 = c.createOscillator();
      const env2 = c.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(arpFreq, now);

      env2.gain.setValueAtTime(0.0001, now);
      env2.gain.exponentialRampToValueAtTime(0.075, now + 0.02);
      env2.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

      osc2.connect(env2);
      env2.connect(g);
      osc2.start(now);
      osc2.stop(now + 0.38);
    };

    playStep();
    this.bgmTimer = window.setInterval(playStep, 440);
  }

  public playSfx(name: SfxName): void {
    this.mgr.unlock();
    const c = this.mgr.context;
    const g = this.mgr.sfxGain;
    if (!c || !g || this.mgr.isMuted()) return;

    const now = c.currentTime;

    switch (name) {
      case 'click': {
        const osc = c.createOscillator();
        const env = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.045);
        env.gain.setValueAtTime(0.22, now);
        env.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        osc.connect(env);
        env.connect(g);
        osc.start(now);
        osc.stop(now + 0.06);
        break;
      }

      case 'gavel': {
        // Crisp wooden gavel knock + bright major chime
        const knock = c.createOscillator();
        const kEnv = c.createGain();
        knock.type = 'sine';
        knock.frequency.setValueAtTime(190, now);
        knock.frequency.exponentialRampToValueAtTime(68, now + 0.09);
        kEnv.gain.setValueAtTime(0.45, now);
        kEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        knock.connect(kEnv);
        kEnv.connect(g);
        knock.start(now);
        knock.stop(now + 0.12);

        [523.25, 659.25, 783.99].forEach((freq, idx) => {
          const o = c.createOscillator();
          const e = c.createGain();
          o.type = 'triangle';
          o.frequency.setValueAtTime(freq, now + 0.04 + idx * 0.055);
          e.gain.setValueAtTime(0.001, now + 0.04 + idx * 0.055);
          e.gain.exponentialRampToValueAtTime(0.2, now + 0.06 + idx * 0.055);
          e.gain.exponentialRampToValueAtTime(0.001, now + 0.36 + idx * 0.055);
          o.connect(e);
          e.connect(g);
          o.start(now + 0.04 + idx * 0.055);
          o.stop(now + 0.4 + idx * 0.055);
        });
        break;
      }

      case 'veto': {
        // Heavy authoritative stamp thud + descending dissonant tone
        const sub = c.createOscillator();
        const sEnv = c.createGain();
        sub.type = 'sawtooth';
        sub.frequency.setValueAtTime(145, now);
        sub.frequency.exponentialRampToValueAtTime(42, now + 0.22);
        const filt = c.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(340, now);
        sEnv.gain.setValueAtTime(0.42, now);
        sEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        sub.connect(filt);
        filt.connect(sEnv);
        sEnv.connect(g);
        sub.start(now);
        sub.stop(now + 0.3);
        break;
      }

      case 'override': {
        // Triumphant brassy 4-note fanfare
        [440, 554.37, 659.25, 880].forEach((freq, idx) => {
          const o = c.createOscillator();
          const e = c.createGain();
          o.type = 'sawtooth';
          const filt = c.createBiquadFilter();
          filt.type = 'lowpass';
          filt.frequency.setValueAtTime(1400, now);
          const t = now + idx * 0.065;
          o.frequency.setValueAtTime(freq, t);
          e.gain.setValueAtTime(0.001, t);
          e.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
          e.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
          o.connect(filt);
          filt.connect(e);
          e.connect(g);
          o.start(t);
          o.stop(t + 0.36);
        });
        break;
      }

      case 'warning': {
        // Double confidence warning pulse
        [0, 0.14].forEach((offset) => {
          const o = c.createOscillator();
          const e = c.createGain();
          o.type = 'square';
          o.frequency.setValueAtTime(310, now + offset);
          e.gain.setValueAtTime(0.12, now + offset);
          e.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.1);
          o.connect(e);
          e.connect(g);
          o.start(now + offset);
          o.stop(now + offset + 0.11);
        });
        break;
      }

      case 'election': {
        // Dramatic snap election sweeping chord
        [220, 261.63, 329.63, 392, 523.25].forEach((freq, idx) => {
          const o = c.createOscillator();
          const e = c.createGain();
          o.type = 'triangle';
          const t = now + idx * 0.07;
          o.frequency.setValueAtTime(freq, t);
          e.gain.setValueAtTime(0.001, t);
          e.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
          e.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
          o.connect(e);
          e.connect(g);
          o.start(t);
          o.stop(t + 0.6);
        });
        break;
      }

      case 'shock': {
        const o = c.createOscillator();
        const e = c.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(420, now);
        o.frequency.exponentialRampToValueAtTime(160, now + 0.35);
        const filt = c.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(900, now);
        e.gain.setValueAtTime(0.22, now);
        e.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        o.connect(filt);
        filt.connect(e);
        e.connect(g);
        o.start(now);
        o.stop(now + 0.4);
        break;
      }

      case 'advance': {
        const o = c.createOscillator();
        const e = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(392, now);
        o.frequency.exponentialRampToValueAtTime(587.33, now + 0.12);
        e.gain.setValueAtTime(0.18, now);
        e.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        o.connect(e);
        e.connect(g);
        o.start(now);
        o.stop(now + 0.18);
        break;
      }
    }
  }

  public dispose(): void {
    this.bgmRunning = false;
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.mgr.dispose();
  }
}
