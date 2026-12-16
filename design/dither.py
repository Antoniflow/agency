"""Agency textures: ordered (Bayer) dithering of soft noise fields, the 1-bit look of the system.

    python3 design/dither.py            writes design/textures/*.png

Every texture is generated here from a seed, so it is ours and reproducible. Two kinds:
  field-N.png   ink dots on a transparent ground, for a coloured section or a window (N = drift frame)
  sky.png       paper, Agency blue and Signal lime mixed by the dither, for the top of the page and the title card
"""
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "textures")
INK = (30, 30, 30)
PAPER = (254, 254, 254)
GROUND = (169, 184, 242)
LIME = (201, 232, 107)
MARK = (255, 106, 43)


def bayer(n):
    m = np.array([[0, 2], [3, 1]])
    while m.shape[0] < n:
        k = m.shape[0]
        m = np.block([[4 * m, 4 * m + 2], [4 * m + 3, 4 * m + 1]])
    return (m + 0.5) / (m.shape[0] ** 2)


def blobs(w, h, spec, rng):
    """A smooth field in 0..1: a sum of soft discs, each (cx, cy, r, weight) in units of the width."""
    y, x = np.mgrid[0:h, 0:w] / w
    f = np.zeros((h, w))
    for cx, cy, r, wt in spec:
        d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / r
        f += wt * np.clip(1 - d, 0, 1) ** 1.6
    f += rng.normal(0, 0.035, f.shape)  # grain, so the dither breaks up like a print
    return np.clip(f, 0, 1)


def fbm(w, h, rng, octaves=5, base=6):
    """Fractal noise in 0..1: random grids upsampled smoothly and summed, coarse to fine, so shapes read as clouds."""
    out = np.zeros((h, w))
    amp, total = 1.0, 0.0
    for o in range(octaves):
        n = base * 2 ** o
        g = rng.random((max(2, int(n * h / w)), n))
        up = np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), dtype=float) / 255
        out += amp * up
        total += amp
        amp *= 0.5
    return out / total


def threshold(f, cell):
    """Ordered dither of field f at a cell size in pixels: True where a dot is printed."""
    h, w = f.shape
    small = f[::cell, ::cell]
    t = np.tile(bayer(8), (small.shape[0] // 8 + 1, small.shape[1] // 8 + 1))[: small.shape[0], : small.shape[1]]
    on = small > t
    return np.kron(on, np.ones((cell, cell), dtype=bool))[:h, :w]


def field(name, w, h, spec, seed, cell=4, dot=3, alpha=235):
    rng = np.random.default_rng(seed)
    on = threshold(blobs(w, h, spec, rng), cell)
    # a dot is smaller than its cell, so the texture reads as printed dots, not as a grey
    mask = np.zeros((cell, cell), dtype=bool)
    mask[:dot, :dot] = True
    dots = on & np.tile(mask, (h // cell + 1, w // cell + 1))[:h, :w]
    img = np.zeros((h, w, 4), dtype=np.uint8)
    img[dots] = (*INK, alpha)
    Image.fromarray(img).save(os.path.join(OUT, name), optimize=True)


WIDE = [(0.08, 0.06, 0.40, 1.7), (0.92, 0.03, 0.42, 1.7), (0.52, -0.14, 0.45, 1.3), (0.22, 0.31, 0.28, 0.9), (1.0, 0.31, 0.3, 1.0)]
TALL = [(0.05, 0.12, 0.6, 1.7), (0.98, 0.3, 0.6, 1.7), (0.5, -0.25, 0.6, 1.3), (0.15, 0.95, 0.45, 1.0), (0.95, 1.15, 0.45, 1.0)]


def sky(name, w, h, seed, spec, cell=3):
    """Three inks laid by thresholds: paper below, blue in the middle, lime on the brightest crowns."""
    rng = np.random.default_rng(seed)
    f = blobs(w, h, spec, rng)  # blob centres and radii in units of the width
    f = f * (0.55 + 0.9 * fbm(w, h, rng))  # cloud edges
    f = f * np.clip(1.35 - np.mgrid[0:h, 0:w][0] / h * 1.25, 0, 1)  # fades to paper at the bottom
    t = np.tile(bayer(8), (h // (8 * cell) + 2, w // (8 * cell) + 2))
    t = np.kron(t, np.ones((cell, cell)))[:h, :w]
    img = np.empty((h, w, 3), dtype=np.uint8)
    img[:] = PAPER
    img[f > t * 0.75] = GROUND
    img[f > 0.9 + t * 0.5] = LIME
    Image.fromarray(img).save(os.path.join(OUT, name), optimize=True)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    spec = [(0.12, 0.42, 0.22, 1.0), (0.86, 0.2, 0.24, 1.0), (0.5, 0.62, 0.26, 1.1), (0.64, 0.08, 0.09, 0.6)]
    for i in range(3):  # three drift frames: the field moves in steps, never smoothly
        moved = [(cx + 0.012 * i, cy - 0.01 * i, r, wt) for cx, cy, r, wt in spec]
        field("field-%d.png" % i, 1920, 1080, moved, seed=7 + i)
    field("field-tall.png", 1080, 1920, [(0.15, 0.35, 0.4, 1.0), (0.95, 0.95, 0.45, 1.0), (0.4, 1.75, 0.5, 1.1)], seed=11)
    sky("sky.png", 1920, 1080, 3, WIDE)
    sky("sky-tall.png", 1080, 1920, 5, TALL)
    print("written:", sorted(os.listdir(OUT)))
