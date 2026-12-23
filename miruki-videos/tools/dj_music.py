"""Eigener House-Loop für die Folge "DJ-Nacht": 120 BPM, 5 Takte = exakt 10 s, nahtlos, lizenzfrei.
Takt 1 gefilterter Aufbau (Auge), Takt 2-5 Drop (Looks, Case, DJ-Pult)."""
import sys, wave
import numpy as np

SR = 48000; B = 60 / 120; BAR = 4 * B; T = 5 * BAR; N = int(T * SR)
rng = np.random.default_rng(3)
def bus(): return np.zeros((2, N))
def f(m): return 440 * 2 ** ((m - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR
def put(b, x, t, g=1., pan=0.):
    i = np.arange(len(x)) + int(round(t * SR)); i %= N   # läuft über das Ende in den Anfang: nahtlos
    np.add.at(b[0], i, x * g * np.sqrt(.5 * (1 - pan))); np.add.at(b[1], i, x * g * np.sqrt(.5 * (1 + pan)))
def filt(x, lo=None, hi=None, o=2):
    X = np.fft.rfft(x); q = np.fft.rfftfreq(x.shape[-1], 1 / SR)
    if hi: X = X / np.sqrt(1 + (q / hi) ** (2 * o))
    if lo: X = X * (q / lo) ** o / np.sqrt(1 + (q / lo) ** (2 * o))
    return np.fft.irfft(X, x.shape[-1])
def saw(fr, t, h=None):
    x = np.zeros_like(t); k = 1
    while k * fr < 14000 and k < (h or 60):
        x += np.sin(2 * np.pi * fr * k * t + k * .7) / k; k += 1
    return x * .6

drums, bass, keys, lead, fx = bus(), bus(), bus(), bus(), bus()
# --- Schlagzeug
t = tt(.36); kick = np.tanh(2.2 * np.sin(2 * np.pi * (47 * t + 150 / 34 * (1 - np.exp(-34 * t)))) * np.exp(-t * 8.5)) + .25 * filt(rng.standard_normal(len(t)), 2500) * np.exp(-t * 260)
t = tt(.3); nz = rng.standard_normal(len(t))
clap = filt(nz, 900, 7500) * (np.exp(-t * 20) * (t > .024) + .8 * np.exp(-t * 240) + .8 * np.exp(-np.abs(t - .012) * 300)) * .8
t = tt(.2); oh = filt(rng.standard_normal(len(t)), 7500) * np.exp(-t * 17) * np.minimum(1, t / .002)
t = tt(.05); ch = filt(rng.standard_normal(len(t)), 8500) * np.exp(-t * 95)
for b in range(4, 20):
    put(drums, kick, b * B, .86)
    if b % 4 in (1, 3): put(drums, clap, b * B, .5)
    put(drums, oh, (b + .5) * B, .32, .15)
    for s in range(4): put(drums, ch, (b + s / 4 + (.02 if s % 2 else 0)) * B, .16 if s % 2 == 0 else .1, -.3 if s % 2 else .3)
# Aufbau: Herzschlag-Kicks und Snare-Wirbel
for b in (0, 1, 2): put(drums, filt(kick, None, 240), b * B, .6)
for i, q in enumerate(np.concatenate([np.arange(2, 3, .5), np.arange(3, 3.75, .25)])): put(drums, clap, q * B, .12 + .05 * i)
for q in (18.5, 19.25, 19.5, 19.75): put(drums, clap, q * B, .3)
# --- Akkorde: F#m9  Dmaj9  A  E  (Takt 1 = E als Auftakt)
CH = [[52, 59, 64, 68, 71], [54, 61, 64, 69, 76], [50, 61, 66, 69, 76], [57, 61, 64, 69, 73], [52, 59, 64, 68, 71]]
RT = [40, 42, 38, 45, 40]
stab = [0, .75, 1.5, 2.5, 3.25]
def chord(ns, d, dec):
    t = tt(d); L = sum(saw(f(n) * (1 + k), t, 26) for n in ns for k in (-.0035, .0012)); e = np.minimum(1, t / .004) * np.exp(-t * dec)
    br = filt(L, 180, 4200) * np.exp(-t * dec * 1.8) + filt(L, 180, 1300)
    pn = sum(np.sin(2 * np.pi * f(n) * t) + .5 * np.sin(4 * np.pi * f(n) * t) * np.exp(-t * 9) for n in ns)
    return (br * .5 + pn * .35) * e / len(ns)
for b in range(5):
    for s in stab:
        x = chord(CH[b][1:], .62, 6.5)
        if b == 0: x = filt(x, None, 380 + s * 520)
        put(keys, x, b * BAR + s * B, .95 if b else .55, -.12)
    # Streicherfläche, im Aufbau öffnet sich der Filter
    t = tt(BAR + .25); e = np.minimum(1, t / .12) * np.minimum(1, (t[-1] - t) / .25)
    p = sum(saw(f(n + 12) * (1 + k), t, 18) for n in CH[b][2:] for k in (-.005, .004)) / 6
    dull, bright = filt(p, 250, 700), filt(p, 250, 4800)
    k = np.clip(t / BAR, 0, 1) ** 2 if b == 0 else .45
    put(keys, (dull * (1 - k) + bright * k) * e, b * BAR, .34 if b == 0 else .2, .25)
# --- Oktav-Bass
for b in range(1, 5):
    for i, (s, o, d) in enumerate([(.5, 0, .2), (.75, 12, .11), (1.5, 0, .2), (1.75, 12, .11), (2.5, 0, .2), (3., 7, .11), (3.5, 0, .2), (3.75, 12, .11)]):
        t = tt(d + .04); q = f(RT[b] + o); x = saw(q, t, 14)
        x = (filt(x, None, 900) + .9 * np.sin(2 * np.pi * q * t)) * np.minimum(1, t / .004) * np.minimum(1, (t[-1] - t) / .035)
        put(bass, np.tanh(x * 1.3), b * BAR + s * B, .42)
# --- Glocken-Hook
hook = [(0, 81), (.5, 80), (.75, 76), (1.5, 73), (2, 76), (2.75, 78), (3.25, 76)]
hook2 = [(0, 81), (.5, 80), (.75, 81), (1.5, 85), (2, 83), (2.75, 80), (3.25, 76)]
def bell(m, d=.7):
    t = tt(d); q = f(m); return (np.sin(2 * np.pi * q * t + 1.6 * np.exp(-t * 9) * np.sin(2 * np.pi * 3 * q * t)) + .35 * saw(q * 1.003, t, 8) * np.exp(-t * 7)) * np.exp(-t * 5.5) * np.minimum(1, t / .003)
for b in range(1, 5):
    for s, m in (hook if b % 2 else hook2):
        for e, g in ((0, 1), (.75, .34), (1.5, .14)): put(lead, bell(m), b * BAR + (s + e) * B, .2 * g, (-.45, .45)[int(e / .75) % 2] if e else 0)
# --- Effekte auf den Bildschnitt
def noise_sweep(d, up=True):
    t = tt(d); n0 = rng.standard_normal(len(t)); a, b_ = filt(n0, 500, 1800), filt(n0, 4500); k = t / d if up else 1 - t / d
    return (a * (1 - k) + b_ * k) * k ** 2
def chime(t0, base=88, g=.1):
    for i, m in enumerate([0, 3, 7, 10, 12, 15, 19]): put(fx, bell(base + m, .9), t0 + i * .035, g, (i - 3) * .22)
put(fx, noise_sweep(1.6), .4, .22)
put(fx, noise_sweep(.75), 9.25, .2); put(fx, noise_sweep(.8, False), 0, .2)          # Zoom ins Auge und wieder heraus
t = tt(1.4); put(fx, np.sin(2 * np.pi * (38 * t + 6 * (1 - np.exp(-6 * t)))) * np.exp(-t * 3), 0, .5)
t = tt(1.6); crash = filt(rng.standard_normal(len(t)), 4200) * np.exp(-t * 3)
put(fx, crash, 2, .24, -.2); put(fx, crash, 6.5, .2, .2)
for x in (2, 3, 4): chime(x, 88, .05)                                              # Outfit-Wechsel
chime(5.5, 90, .075)                                                               # Case klappt auf
t = tt(.09); put(fx, np.sin(2 * np.pi * (500 * t + 9000 * t ** 2)) * np.exp(-t * 26), 5.42, .3)
def scratch(d, up):
    t = tt(d); k = np.sin(np.pi * t / d); ph = np.cumsum(180 + 900 * (k if up else k ** 2)) / SR
    return filt(np.sign(np.sin(2 * np.pi * ph)) * .4 + rng.standard_normal(len(t)) * .5 * k, 400, 5200) * k
for q in (13, 13.25, 13.5, 14.5, 14.75): put(fx, scratch(.11, int(q * 4) % 2), q * B, .22, -.45)

# --- Mix: Sidechain, Hall, Sättigung
pump = np.ones(N); t = tt(B)
for b in range(4, 20): pump[int(b * B * SR):int(b * B * SR) + len(t)] = 1 - .62 * np.exp(-t * 9)
for x in (bass, keys, lead): x *= pump
t = tt(1.7); ir = np.stack([filt(rng.standard_normal(len(t)), 350, 6500) * np.exp(-t * 4.2) for _ in range(2)])
ir = np.pad(ir, ((0, 0), (0, N - ir.shape[1]))); ir /= np.sqrt((ir ** 2).sum(1, keepdims=True))
send = keys * .16 + lead * .4 + fx * .3 + drums * .025
wet = np.fft.irfft(np.fft.rfft(send) * np.fft.rfft(ir), N)
m = drums + bass + keys * .95 + lead + fx + wet
m = np.tanh(m * .95); m = m / np.abs(m).max() * .8
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((m.T * 32767).astype('<i2').tobytes())
