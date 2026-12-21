# Original Y2K-Bubblegum-Pop-Loop, 10 s, 96 BPM, 4 Takte, nahtlos loopbar.
import numpy as np, wave, sys
SR = 44100; BPM = 96; BEAT = 60 / BPM; BAR = 4 * BEAT; L = int(SR * 4 * BAR)  # 10 s
out = np.zeros((L + SR * 2, 2))
def note(m): return 440 * 2 ** ((m - 69) / 12)
def add(sig, t, pan=0.0, gain=1.0):
    i = int(t * SR); n = len(sig)
    out[i:i+n, 0] += sig * gain * (1 - pan) ; out[i:i+n, 1] += sig * gain * (1 + pan)
def env(n, a=0.005, d=0.2, s=0.0, sus=0.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / a) * (s + (1 - s) * np.exp(-t / d))
    return e
def lowpass(x, a):  # einfacher 1-Pol-Tiefpass
    y = np.zeros_like(x); acc = 0.0
    for i in range(len(x)): acc += a * (x[i] - acc); y[i] = acc
    return y
rng = np.random.default_rng(7)
# Akkorde F - C - Dm - Bb (I V vi IV in F)
chords = [[53, 57, 60, 65], [48, 55, 60, 64], [50, 57, 62, 65], [46, 53, 58, 62]]
bass = [41, 36, 38, 34]
for b in range(4):
    t0 = b * BAR
    # Pad: verstimmte Saw-Fläche, weich
    n = int(BAR * SR); tt = np.arange(n) / SR
    pad = np.zeros(n)
    for m in chords[b][1:]:
        for det in (-0.08, 0, 0.08):
            f = note(m + 12 + det); pad += 2 * ((tt * f) % 1) - 1
    pad = lowpass(pad, 0.06) * env(n, a=0.08, d=3, s=0.6) * 0.035
    add(pad, t0, 0, 1)
    # Bass: Achtel, pumpend
    for k in range(8):
        n = int(BEAT / 2 * SR); tt = np.arange(n) / SR
        f = note(bass[b] + (12 if k % 4 == 3 else 0))
        s = np.sign(np.sin(2 * np.pi * f * tt)) * 0.5 + np.sin(2 * np.pi * f * tt)
        add(lowpass(s, 0.12) * env(n, d=0.12, s=0.3) * 0.22, t0 + k * BEAT / 2)
    # Arp: Sechzehntel, glockiger Pluck (Square + Sinus-Oberton)
    seq = [0, 1, 2, 3, 2, 1, 3, 2]
    for k in range(16):
        m = chords[b][seq[k % 8]] + 24
        n = int(0.25 * SR); tt = np.arange(n) / SR; f = note(m)
        s = 0.6 * np.sign(np.sin(2 * np.pi * f * tt)) + 0.5 * np.sin(2 * np.pi * 2 * f * tt)
        add(lowpass(s, 0.25) * env(n, d=0.07) * 0.07, t0 + k * BEAT / 4, pan=0.35 if k % 2 else -0.35)
    # Drums
    for k in range(4):
        tb = t0 + k * BEAT
        n = int(0.3 * SR); tt = np.arange(n) / SR
        kick = np.sin(2 * np.pi * (50 * tt + 90 * (1 - np.exp(-tt * 30)) / 30)) * env(n, a=0.001, d=0.12)
        add(kick * 0.55, tb)
        if k % 2 == 1:
            n = int(0.25 * SR); nz = rng.standard_normal(n)
            sn = (nz - lowpass(nz, 0.1)) * env(n, a=0.001, d=0.07) * 0.18 + np.sin(2*np.pi*190*np.arange(n)/SR) * env(n, a=0.001, d=0.05) * 0.15
            add(sn, tb)
        # Claps-artige Hi-Hats auf Achteln + Sechzehntel
        for h in range(4):
            n = int(0.06 * SR); nz = rng.standard_normal(n)
            hh = (nz - lowpass(nz, 0.5)) * env(n, a=0.0005, d=0.015 if h % 2 else 0.03) * (0.09 if h % 2 == 0 else 0.05)
            add(hh, tb + h * BEAT / 4, pan=0.2)
# Glitzer-Glockenspiel an den Verwandlungs-Blitzen (Takt 3 Anfang = 5 s und Loop-Ende)
def sparkle(t):
    for j, m in enumerate([89, 93, 96, 101, 105]):
        n = int(1.2 * SR); tt = np.arange(n) / SR; f = note(m)
        s = np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2.76 * tt)
        add(s * env(n, a=0.002, d=0.35) * 0.05, t + j * 0.045, pan=(j - 2) * 0.2)
# Riser in den Blitz hinein
def riser(t_end, dur=1.2):
    n = int(dur * SR); nz = rng.standard_normal(n); r = (nz - lowpass(nz, 0.2)) * (np.linspace(0, 1, n) ** 2) * 0.06
    add(r, t_end - dur)
riser(5.0); sparkle(5.0); riser(10.0); sparkle(0.0)
# Überhang an den Anfang falten => nahtloser Loop
mix = out[:L].copy(); mix[:len(out) - L] += out[L:]
# Sanfte Sättigung + Normalisierung
mix = np.tanh(mix * 1.4); mix /= np.abs(mix).max() / 0.89
pcm = (mix * 32767).astype('<i2')
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('ok', L / SR, 's')
