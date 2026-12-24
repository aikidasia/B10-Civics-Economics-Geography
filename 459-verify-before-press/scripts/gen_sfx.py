"""Generate tactile modern-newsroom WAV sound effects into assets/audio/."""
import os
import wave
import numpy as np

SR = 44100
OUT_DIR = "assets/audio"
os.makedirs(OUT_DIR, exist_ok=True)


def save_wav(name: str, samples: np.ndarray) -> None:
    peak = np.max(np.abs(samples))
    if peak > 0.95:
        samples = samples / peak * 0.92
    pcm = np.clip(samples * 32767.0, -32767, 32767).astype(np.int16)
    path = os.path.join(OUT_DIR, name)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def env_exp(t: np.ndarray, attack: float, decay: float) -> np.ndarray:
    a = np.clip(t / max(attack, 1e-5), 0.0, 1.0)
    d = np.exp(-np.maximum(0.0, t - attack) / max(decay, 1e-5))
    return a * d


def make_click_tab() -> None:
    dur = 0.085
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(11)
    tone = np.sin(2 * np.pi * (1450 - 650 * (t / dur)) * t) * env_exp(t, 0.002, 0.018)
    ping = np.sin(2 * np.pi * 2400 * t) * env_exp(t, 0.001, 0.012) * 0.35
    noise = rng.normal(0, 1, len(t)) * env_exp(t, 0.001, 0.008) * 0.25
    save_wav("click_tab.wav", (tone * 0.55 + ping + noise) * 0.65)


def make_redline_scan() -> None:
    dur = 0.34
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = 420 + 980 * (t / dur) ** 1.3
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sweep = np.sin(phase) * 0.45 + 0.2 * np.sin(2 * phase)
    shimmer = np.sin(2 * np.pi * 1760 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 26 * t)) * 0.18
    env = np.clip(t / 0.025, 0, 1) * np.clip((dur - t) / 0.06, 0, 1)
    save_wav("redline_scan.wav", (sweep + shimmer) * env * 0.6)


def make_stamp_verified() -> None:
    dur = 0.46
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(22)
    # Tactile mechanical stamp thud
    thud_f = 135 * np.exp(-t * 28) + 48
    thud = np.sin(2 * np.pi * np.cumsum(thud_f) / SR) * env_exp(t, 0.003, 0.045) * 0.85
    snap = rng.normal(0, 1, len(t)) * env_exp(t, 0.001, 0.012) * 0.35
    # Crisp ascending two-note confirmation chime
    c1 = np.sin(2 * np.pi * 587.33 * t) * env_exp(np.maximum(0, t - 0.03), 0.005, 0.14) * (t >= 0.03)
    c2 = np.sin(2 * np.pi * 880.0 * t) * env_exp(np.maximum(0, t - 0.10), 0.006, 0.20) * (t >= 0.10)
    c2h = np.sin(2 * np.pi * 1760.0 * t) * env_exp(np.maximum(0, t - 0.10), 0.004, 0.11) * (t >= 0.10) * 0.25
    save_wav("stamp_verified.wav", (thud + snap + (c1 + c2 + c2h) * 0.42) * 0.8)


def make_stamp_wrong() -> None:
    dur = 0.42
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    thud = np.sin(2 * np.pi * 92 * t) * env_exp(t, 0.004, 0.07) * 0.7
    b1 = (np.sin(2 * np.pi * 240 * t) + 0.35 * np.sin(2 * np.pi * 480 * t)) * env_exp(t, 0.008, 0.12) * (t < 0.18)
    b2_t = np.maximum(0, t - 0.15)
    b2 = (np.sin(2 * np.pi * 175 * t) + 0.35 * np.sin(2 * np.pi * 350 * t)) * env_exp(b2_t, 0.008, 0.18) * (t >= 0.15)
    save_wav("stamp_wrong.wav", (thud + (b1 + b2) * 0.45) * 0.78)


def make_lockdown_alarm() -> None:
    dur = 0.65
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    p1 = (t < 0.24).astype(float)
    p2 = ((t >= 0.30) & (t < 0.58)).astype(float)
    env1 = p1 * np.clip(t / 0.015, 0, 1) * np.clip((0.24 - t) / 0.04, 0, 1)
    env2 = p2 * np.clip((t - 0.30) / 0.015, 0, 1) * np.clip((0.58 - t) / 0.05, 0, 1)
    sig1 = (np.sin(2 * np.pi * 440 * t) + 0.3 * np.sin(2 * np.pi * 660 * t)) * env1
    sig2 = (np.sin(2 * np.pi * 330 * t) + 0.3 * np.sin(2 * np.pi * 495 * t)) * env2
    save_wav("lockdown_alarm.wav", (sig1 + sig2) * 0.55)


def make_case_incoming() -> None:
    dur = 0.28
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    n1 = np.sin(2 * np.pi * 659.25 * t) * env_exp(t, 0.004, 0.08)
    n2 = np.sin(2 * np.pi * 987.77 * t) * env_exp(np.maximum(0, t - 0.075), 0.004, 0.12) * (t >= 0.075)
    save_wav("case_incoming.wav", (n1 * 0.45 + n2 * 0.42) * 0.68)


def make_shift_complete() -> None:
    dur = 0.85
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    notes = [(0.00, 523.25), (0.10, 659.25), (0.20, 783.99), (0.32, 1046.50)]
    out = np.zeros_like(t)
    for start, freq in notes:
        dt = np.maximum(0, t - start)
        mask = (t >= start).astype(float)
        out += (np.sin(2 * np.pi * freq * t) + 0.22 * np.sin(2 * np.pi * 2 * freq * t)) * env_exp(dt, 0.006, 0.28) * mask
    save_wav("shift_complete.wav", out * 0.36)


if __name__ == "__main__":
    make_click_tab()
    make_redline_scan()
    make_stamp_verified()
    make_stamp_wrong()
    make_lockdown_alarm()
    make_case_incoming()
    make_shift_complete()
    print("Generated 7 SFX files in", OUT_DIR)
