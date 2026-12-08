"""Trilha original do vídeo de lançamento (composta por código, sem amostras de terceiros).
120 bpm, piano + synth, tom corporativo e inspirador; 65 s. Gera também os efeitos sonoros.
Uso: python3 tools/trilha.py public/audio
"""
import numpy as np, sys, wave, os
SR = 48000; BPM = 120; BEAT = 60 / BPM; DUR = 65.0
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(7)
N = int(SR * DUR)
def t_(d): return np.arange(int(SR * d)) / SR
def note(f): return 440.0 * 2 ** ((f - 69) / 12)
def env(n, a=0.005, d=0.3, s=0.0, r=0.2, total=None):
    t = np.arange(n) / SR; e = np.ones(n)
    ai = t < a; e[ai] = t[ai] / a
    di = (t >= a); e[di] = s + (1 - s) * np.exp(-(t[di] - a) / max(d, 1e-3))
    return e
def lowpass(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x))
def highpass(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (cutoff / np.maximum(f, 1)) ** 4); return np.fft.irfft(X, len(x))
def add(buf, sig, at):
    i = int(at * SR); j = min(len(buf), i + len(sig))
    if i < len(buf): buf[i:j] += sig[: j - i]
def piano(m, dur, vel=0.5):
    n = int(SR * dur); t = np.arange(n) / SR; f = note(m)
    s = sum((0.6 / k ** 1.3) * np.sin(2 * np.pi * f * k * t * (1 + 0.0004 * k * k)) * np.exp(-t * (1.2 + 0.9 * k)) for k in range(1, 8))
    return vel * s * env(n, 0.003, 1.4) 
def pad(ms, dur, vel=0.12):
    n = int(SR * dur); t = np.arange(n) / SR; s = np.zeros(n)
    for m in ms:
        for det in (-0.12, 0.0, 0.11):
            f = note(m + det); ph = rng.uniform(0, 6.28)
            s += np.sign(np.sin(2 * np.pi * f * t + ph)) * 0.35 + np.sin(2 * np.pi * f * t + ph)
    a = np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 0.5).clip(0)
    return vel * lowpass(s, 1800) * a / len(ms)
def kick():
    t = t_(0.35); f = 50 + 90 * np.exp(-t * 30)
    return 0.9 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
def hat(v=0.12):
    t = t_(0.08); return v * highpass(rng.standard_normal(len(t)), 7000) * np.exp(-t * 60)
def clap(v=0.18):
    t = t_(0.2); return v * highpass(lowpass(rng.standard_normal(len(t)), 5000), 900) * np.exp(-t * 22)
def bass(m, dur, v=0.35):
    n = int(SR * dur); t = np.arange(n) / SR; f = note(m)
    return v * lowpass(np.sin(2 * np.pi * f * t) + 0.3 * np.sign(np.sin(2 * np.pi * f * t)), 600) * env(n, 0.01, dur * 0.8, 0.4)

# C - G - Am - F (I V vi IV), um acorde por compasso (4 tempos = 2 s)
CH = [[60, 64, 67], [55, 59, 62, 67], [57, 60, 64], [53, 57, 60, 65]]
ROOT = [36, 31, 33, 29]
L = np.zeros(N); R = np.zeros(N)
bars = int(DUR / (4 * BEAT))
for b in range(bars):
    t0 = b * 4 * BEAT; c = CH[b % 4]
    sec = t0
    # pad o tempo todo (entra suave)
    p = pad([m + 12 for m in c], 4 * BEAT + 0.4, 0.10 if sec < 15 else 0.13)
    add(L, p, t0); add(R, p * 0.95, t0)
    # piano: arpejo em colcheias, mais rico a partir de 15 s
    patt = [0, 1, 2, 1, 0, 2, 1, 2] if sec >= 5 else [0, 2, 1, 2]
    step = 4 * BEAT / len(patt)
    for i, k in enumerate(patt):
        m = c[k % len(c)] + 12; v = 0.32 if i % 2 == 0 else 0.22
        pn = piano(m, 1.6, v); pan = 0.5 + 0.25 * np.sin(i)
        add(L, pn * (1 - pan + 0.5), t0 + i * step); add(R, pn * (pan + 0.5), t0 + i * step)
    if 5 <= sec < 63:
        add(L, bass(ROOT[b % 4], 4 * BEAT), t0); add(R, bass(ROOT[b % 4], 4 * BEAT), t0)
    # bateria a partir de 15 s (seção de recursos), pausa no depoimento suave
    if 15 <= sec < 60:
        for q in range(4):
            if not (45 <= sec < 55 and q % 2): add(L, kick() * 0.8, t0 + q * BEAT); add(R, kick() * 0.8, t0 + q * BEAT)
            if q in (1, 3) and not (45 <= sec < 55): add(L, clap(), t0 + q * BEAT); add(R, clap() * 0.9, t0 + q * BEAT)
        for e in range(8):
            hh = hat(0.035 if e % 2 else 0.02); add(L, hh * 0.8, t0 + e * BEAT / 2); add(R, hh, t0 + e * BEAT / 2)
# acorde final sustentado (rise & shine) em 60 s
for m in [48, 60, 64, 67, 72, 76]:
    pn = piano(m, 5.0, 0.28); add(L, pn, 60.0); add(R, pn, 60.0)
fin = pad([72, 76, 79, 84], 5.0, 0.16); add(L, fin, 60.0); add(R, fin, 60.0)
mix = np.stack([L, R], 1)
# fade in/out e normalização
fi = int(SR * 1.5); mix[:fi] *= np.linspace(0, 1, fi)[:, None]
fo = int(SR * 2.5); mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
mix = np.tanh(mix / (np.abs(mix).max() * 0.9) * 1.2) * 0.85
def save(name, x):
    x = np.atleast_2d(x.T).T if x.ndim == 1 else x
    if x.ndim == 1: x = np.stack([x, x], 1)
    y = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(os.path.join(out, name), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())
save("trilha.wav", mix)
# efeitos sonoros
def st(x): return np.stack([x, x], 1)
t = t_(0.7); nz = rng.standard_normal(len(t))
sweep = np.zeros(len(t)); seg = 64
for i in range(seg):
    a = i * len(t) // seg; b = (i + 1) * len(t) // seg
    sweep[a:b] = lowpass(nz[a:b], 300 + 6000 * np.sin(np.pi * i / seg) ** 2)
wh = sweep * np.sin(np.pi * t / t[-1]) ** 2; save("whoosh.wav", st(0.7 * wh / np.abs(wh).max()))
t = t_(0.06); ck = (np.sin(2 * np.pi * 2400 * t) * 0.6 + highpass(rng.standard_normal(len(t)), 3000) * 0.3) * np.exp(-t * 120)
save("click.wav", st(0.5 * ck / np.abs(ck).max()))
t = t_(5.0); f = 300 + 900 * (t / 5) ** 2
rise = 0.25 * np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / 5) ** 1.5 + 0.2 * highpass(rng.standard_normal(len(t)), 4000) * (t / 5) ** 3
shine = np.zeros(len(t)); tt = t_(1.2)
for k, fr in enumerate([2093, 2637, 3136, 4186]):
    s = 0.2 * np.sin(2 * np.pi * fr * tt) * np.exp(-tt * 4); i = int(SR * (3.6 + k * 0.08)); shine[i:i + len(s)] += s[: len(shine) - i]
x = rise + shine; x *= np.minimum(1, (5 - t) / 1.0); save("rise-shine.wav", st(0.8 * x / np.abs(x).max()))
print("ok", N / SR, "s")
