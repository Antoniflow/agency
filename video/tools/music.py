"""Writes the background music of the Agency video: a slow pad and a soft bell, synthesized here.

No sample and no third-party recording is used, so the music has no licence other than this
repository's. Run: python3 tools/music.py 116 public/music.wav  (seconds, output). Needs numpy.
"""
import sys
import wave

import numpy as np

RATE = 44100
SECONDS = float(sys.argv[1]) if len(sys.argv) > 1 else 116
OUT = sys.argv[2] if len(sys.argv) > 2 else "public/music.wav"
BAR = 8.0  # seconds per chord

# D major 9, B minor 9, G major 7 (add 9), A sus 4: MIDI notes
CHORDS = [[50, 57, 61, 64, 66], [47, 54, 57, 61, 62], [43, 50, 54, 57, 62], [45, 52, 55, 59, 64]]
BELLS = [[74, 73, 69], [73, 71, 66], [71, 69, 66], [69, 71, 64]]


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


t = np.arange(int(SECONDS * RATE)) / RATE
out = np.zeros_like(t)

# Pad: each chord fades in over 3 s and out over 3 s, overlapping the next one.
for i in range(int(SECONDS // BAR) + 1):
    chord = CHORDS[i % len(CHORDS)]
    start, end = i * BAR, i * BAR + BAR + 3.0
    m = (t >= start) & (t < end)
    if not m.any():
        continue
    tt = t[m] - start
    env = np.minimum(1, tt / 3.0) * np.minimum(1, np.maximum(0, (end - start - tt) / 3.0))
    voice = np.zeros_like(tt)
    for n in chord:
        f = hz(n)
        for detune in (-0.12, 0.12):
            ph = 2 * np.pi * (f + detune) * tt
            voice += np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.05 * np.sin(3 * ph)
    out[m] += voice * env * 0.022

# Bell: three soft notes per chord, on beats 0, 3 and 5 of the bar (seconds).
for i in range(int(SECONDS // BAR) + 1):
    for k, at in enumerate((0.5, 3.2, 5.6)):
        start = i * BAR + at
        if start >= SECONDS - 4:
            continue
        f = hz(BELLS[i % len(BELLS)][k])
        m = (t >= start) & (t < start + 4.0)
        tt = t[m] - start
        env = (1 - np.exp(-tt * 60)) * np.exp(-tt * 1.4)
        out[m] += (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * 2.01 * f * tt)) * env * 0.05

# Fade the whole piece in over 2 s and out over 5 s, then normalise to a quiet peak.
out *= np.minimum(1, t / 2.0) * np.minimum(1, (SECONDS - t) / 5.0)
out = out / np.max(np.abs(out)) * 0.5
stereo = np.stack([out, np.roll(out, int(0.011 * RATE))], axis=1)
with wave.open(OUT, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(RATE)
    w.writeframes((stereo * 32767).astype("<i2").tobytes())
print("wrote", OUT, SECONDS, "s")
