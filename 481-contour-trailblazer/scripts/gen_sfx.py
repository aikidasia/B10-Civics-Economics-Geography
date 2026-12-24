import os
import wave
import numpy as np

SR = 44100
OUT_DIR = "/workspace/assets/audio"
os.makedirs(OUT_DIR, exist_ok=True)


def save_wav(name: str, samples: np.ndarray):
    samples = np.clip(samples, -1.0, 1.0)
    pcm = (samples * 32767.0).astype(np.int16)
    path = os.path.join(OUT_DIR, name)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Wrote {path} ({len(samples)/SR:.2f}s)")


def make_click():
    dur = 0.09
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    # Crisp wooden/compass pin click
    tone = np.sin(2 * np.pi * (880 * np.exp(-t * 28)) * t) * np.exp(-t * 45)
    knock = np.sin(2 * np.pi * 320 * t) * np.exp(-t * 60)
    rng = np.random.default_rng(1)
    noise = rng.normal(0, 0.25, len(t)) * np.exp(-t * 95)
    sig = 0.55 * tone + 0.35 * knock + 0.2 * noise
    save_wav("sfx_click.wav", sig * 0.85)


def make_undo():
    dur = 0.14
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = 480 - 200 * (t / dur)
    tone = np.sin(2 * np.pi * freq * t) * np.exp(-t * 22)
    rng = np.random.default_rng(2)
    brush = np.convolve(rng.normal(0, 0.2, len(t)), np.ones(8) / 8, mode="same") * np.exp(-t * 18)
    save_wav("sfx_undo.wav", (0.45 * tone + 0.35 * brush) * 0.8)


def make_grade_warn():
    dur = 0.28
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    # Two-tone low survey warning buzz
    env = np.exp(-t * 7.5) * (1.0 - np.exp(-t * 120))
    f1 = np.where(t < 0.13, 210.0, 165.0)
    wave1 = np.sin(2 * np.pi * f1 * t) + 0.35 * np.sin(2 * np.pi * f1 * 2 * t)
    save_wav("sfx_grade_warn.wav", wave1 * env * 0.65)


def make_morph_3d():
    dur = 0.85
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(4)
    white = rng.normal(0, 1.0, len(t))
    # Rising filtered wind whoosh + warm wooden marimba arpeggio
    win = np.hanning(len(t))
    smooth = np.convolve(white, np.ones(24) / 24, mode="same") * win * 0.35
    notes = [(0.0, 293.66), (0.14, 369.99), (0.28, 440.0), (0.44, 587.33)]
    chime = np.zeros_like(t)
    for start, freq in notes:
        mask = t >= start
        dt = t[mask] - start
        chime[mask] += (
            (np.sin(2 * np.pi * freq * dt) + 0.25 * np.sin(2 * np.pi * freq * 2 * dt))
            * np.exp(-dt * 6.0)
            * 0.28
        )
    save_wav("sfx_morph_3d.wav", (smooth + chime) * 0.85)


def make_morph_2d():
    dur = 0.5
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(5)
    paper = np.convolve(rng.normal(0, 0.5, len(t)), np.ones(14) / 14, mode="same")
    env = np.sin(np.pi * t / dur)
    chime = (
        np.sin(2 * np.pi * (440 - 150 * t / dur) * t) * np.exp(-t * 7.0) * 0.3
    )
    save_wav("sfx_morph_2d.wav", (paper * env * 0.4 + chime) * 0.85)


def make_footstep():
    dur = 0.11
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(6)
    gravel = rng.normal(0, 0.5, len(t))
    gravel = np.convolve(gravel, np.ones(6) / 6, mode="same")
    thud = np.sin(2 * np.pi * 110 * t) * np.exp(-t * 45) * 0.45
    env = np.exp(-t * 32)
    save_wav("sfx_footstep.wav", (gravel * env * 0.45 + thud) * 0.75)


def make_stumble():
    dur = 0.45
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(7)
    scree = np.convolve(rng.normal(0, 0.7, len(t)), np.ones(10) / 10, mode="same")
    scree *= np.exp(-t * 5.0)
    slide = np.sin(2 * np.pi * (240 * np.exp(-t * 4.5)) * t) * np.exp(-t * 6.0) * 0.5
    save_wav("sfx_stumble.wav", (scree * 0.55 + slide) * 0.85)


def make_boulder():
    dur = 0.65
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(8)
    rumble = np.convolve(rng.normal(0, 1.0, len(t)), np.ones(45) / 45, mode="same")
    sub = np.sin(2 * np.pi * (68 + 14 * np.sin(2 * np.pi * 9 * t)) * t) * 0.55
    env = np.sin(np.pi * t / dur) ** 0.7
    save_wav("sfx_boulder.wav", (rumble * 0.7 + sub) * env * 0.85)


def make_celebrate():
    dur = 1.15
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    # Bright outdoorsy major triad fanfare (D major: D4, F#4, A4, D5)
    chord = [(0.0, 293.66), (0.12, 369.99), (0.24, 440.0), (0.36, 587.33)]
    sig = np.zeros_like(t)
    for start, freq in chord:
        mask = t >= start
        dt = t[mask] - start
        env = (1.0 - np.exp(-dt * 40)) * np.exp(-dt * 3.2)
        tone = (
            np.sin(2 * np.pi * freq * dt)
            + 0.4 * np.sin(2 * np.pi * freq * 2 * dt)
            + 0.15 * np.sin(2 * np.pi * freq * 3 * dt)
        )
        sig[mask] += tone * env * 0.25
    save_wav("sfx_celebrate.wav", sig * 0.9)


def make_rain_loop():
    dur = 3.0
    n = int(SR * dur)
    rng = np.random.default_rng(9)
    noise = rng.normal(0, 0.35, n)
    # Soft pink-ish rain texture with crossfade loop
    kernel = np.exp(-np.linspace(0, 3, 28))
    kernel /= kernel.sum()
    rain = np.convolve(noise, kernel, mode="same")
    # Seamless loop crossfade over last 0.2s
    fade = int(SR * 0.2)
    alpha = np.linspace(0, 1, fade)
    rain[:fade] = rain[:fade] * alpha + rain[-fade:] * (1 - alpha)
    rain = rain[:-fade]
    save_wav("sfx_rain.wav", rain * 0.65)


if __name__ == "__main__":
    make_click()
    make_undo()
    make_grade_warn()
    make_morph_3d()
    make_morph_2d()
    make_footstep()
    make_stumble()
    make_boulder()
    make_celebrate()
    make_rain_loop()
