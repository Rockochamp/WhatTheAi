"""Makes the surfaces of Project Smasher's blocks: styrofoam, wood, concrete, steel, gold.

    python scripts/smasher-textures.py [--sheet <picture>]

Every material is three square pictures in games/smasher/claude_fable_5_2/art/:

  <name>.webp     its colour
  <name>-n.webp   its fine relief as a normal map (how each point leans, so light rakes over it)
  <name>-r.webp   how rough it is (dark = polished, light = matt)

They are computed here, not photographed and not downloaded: grain, growth rings and a knot for
the wood; cloudiness, sand and air holes for the concrete; brushing, mill scale and scratches for
the steel; the beads of expanded polystyrene; the skin of cast gold. Each is seeded, so the same
pictures come out every time, and each repeats without a seam, so a block can show any part of it.

Needs: pip install numpy scipy pillow
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "games/smasher/claude_fable_5_2/art"
N = 512
yy, xx = np.mgrid[0:N, 0:N] / N  # 0..1 across the picture


def unit(a, lo=0.5, hi=99.5):
    """Stretched to 0..1 between two of its percentiles."""
    p, q = np.percentile(a, [lo, hi])
    return np.clip((a - p) / (q - p + 1e-9), 0, 1)


def noise(seed, beta=2.0, stretch=(1.0, 1.0), low=0.0, n=N):
    """Noise that repeats without a seam: white noise with its spectrum shaped as 1/f^beta.
    `stretch` draws it out along x or y; `low` takes away everything coarser than that many cycles."""
    rng = np.random.default_rng(seed)
    spectrum = np.fft.fft2(rng.standard_normal((n, n)))
    fy = np.fft.fftfreq(n)[:, None] * n * stretch[1]
    fx = np.fft.fftfreq(n)[None, :] * n * stretch[0]
    f = np.sqrt(fx * fx + fy * fy)
    f[0, 0] = 1
    shape = f ** (-beta / 2)
    shape[0, 0] = 0
    if low:
        shape *= 1 - np.exp(-((f / low) ** 2))
    return unit(np.real(np.fft.ifft2(spectrum * shape)))


def cells(seed, count, n=N, even=False):
    """Scattered cells that repeat without a seam: for every pixel the distance to the nearest and
    the second-nearest cell centre (in pixels), and which cell it belongs to. `even` spreads the
    centres out so that the cells come out nearly the same size, as beads do."""
    rng = np.random.default_rng(seed)
    if even:
        # a honeycomb with every centre nudged: cells of one size, none of them regular
        cols = int(round(np.sqrt(count * 2 / np.sqrt(3))))
        rows = int(round(count / cols))
        gx, gy = np.meshgrid(np.arange(cols), np.arange(rows))
        points = np.stack([(gx + 0.5 * (gy % 2)) / cols, gy / rows], axis=-1).reshape(-1, 2) * n
        points += rng.normal(0, 0.23 * n / cols, points.shape)
        points %= n
        count = len(points)
    else:
        points = rng.random((count, 2)) * n
    tiled = np.concatenate([points + (dx * n, dy * n) for dx in (-1, 0, 1) for dy in (-1, 0, 1)])
    grid = np.stack(np.mgrid[0:n, 0:n][::-1], axis=-1).reshape(-1, 2) + 0.5
    distance, index = cKDTree(tiled).query(grid, k=2)
    return distance[:, 0].reshape(n, n), distance[:, 1].reshape(n, n), (index[:, 0] % count).reshape(n, n)


def smooth(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)


def blend(a, b, t):
    t = t[..., None]
    return np.asarray(a, dtype=np.float64) * (1 - t) + np.asarray(b, dtype=np.float64) * t


def normal_map(height, strength):
    """A height field as a normal map, wrapping at the edges."""
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * 0.5 * strength
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * 0.5 * strength
    z = np.ones_like(height)
    length = np.sqrt(dx * dx + dy * dy + z * z)
    # OpenGL convention: +y is up in the picture
    return np.stack([-dx / length, dy / length, z / length], axis=-1) * 0.5 + 0.5


def lines(seed, count, length, n=N, mostly_along=0.0, spread=np.pi):
    """Thin straight scratches, wrapping at the edges: a picture that is 1 on a scratch."""
    rng = np.random.default_rng(seed)
    canvas = np.zeros((n, n))
    for _ in range(count):
        x, y = rng.random(2) * n
        angle = mostly_along + rng.normal(0, spread)
        reach = rng.uniform(*length)
        depth = rng.uniform(0.35, 1.0)
        steps = int(reach)
        px = (x + np.cos(angle) * np.arange(steps)) % n
        py = (y + np.sin(angle) * np.arange(steps)) % n
        fade = np.sin(np.linspace(0, np.pi, steps)) ** 0.5
        np.maximum.at(canvas, (py.astype(int), px.astype(int)), depth * fade)
    return canvas


def save(name, colour, height, strength, rough):
    ART.mkdir(parents=True, exist_ok=True)
    as_picture = lambda a: Image.fromarray(np.round(np.clip(a, 0, 1) * 255).astype(np.uint8))
    # colours are worked out in linear light and stored the way pictures are (sRGB)
    srgb = np.where(colour <= 0.0031308, colour * 12.92, 1.055 * np.clip(colour, 0, 1) ** (1 / 2.4) - 0.055)
    as_picture(srgb).save(ART / f"{name}.webp", quality=88, method=6)
    as_picture(normal_map(height, strength)).save(ART / f"{name}-n.webp", quality=92, method=6)
    as_picture(np.repeat(rough[..., None], 3, axis=-1)).save(ART / f"{name}-r.webp", quality=84, method=6)
    return srgb


def wood():
    """Spruce, planed: growth rings drawn out along the block, fibres, and a knot."""
    wander = noise(11, beta=3.4, stretch=(5, 1))  # the rings do not run quite straight
    spacing = noise(16, beta=2.2, stretch=(400, 1))  # nor are the years equally good
    knot = (0.31, 0.62)  # where the knot sits, as a part of the picture
    dx = np.minimum(np.abs(xx - knot[0]), 1 - np.abs(xx - knot[0]))
    dy = np.minimum(np.abs(yy - knot[1]), 1 - np.abs(yy - knot[1]))
    near = np.exp(-((dx / 0.11) ** 2 + (dy / 0.07) ** 2))
    core = np.exp(-((dx / 0.024) ** 2 + (dy / 0.017) ** 2))
    # 20 rings across the picture, pushed aside around the knot. The picture repeats, so the rings must too:
    # what bends them is itself seamless, and their number is whole.
    ring = yy * 20 + (wander - 0.5) * 1.5 + (spacing - 0.5) * 1.6 + near * 2.2 * np.sin(np.clip((yy - knot[1]) / 0.07, -1, 1) * np.pi / 2)
    phase = ring % 1
    # a year darkens slowly into its dense late wood and then begins again, pale, at once
    late = phase**2.6 * (1 - smooth(0.965, 1.0, phase))
    fibre = noise(12, beta=1.2, stretch=(48, 1), low=6)
    fine = noise(13, beta=0.6, stretch=(90, 1), low=24)
    tone = noise(14, beta=2.8, stretch=(2, 1))
    pores = smooth(0.82, 0.96, noise(15, beta=0.4, stretch=(70, 1), low=30))
    colour = blend((0.72, 0.53, 0.29), (0.40, 0.21, 0.075), late * 0.9)
    colour *= (0.88 + 0.22 * tone)[..., None]
    colour *= (0.93 + 0.13 * fibre)[..., None]
    colour *= (1 - 0.20 * pores)[..., None]
    colour = blend(colour, (0.30, 0.16, 0.07), np.clip(near * 0.30, 0, 1))
    colour = blend(colour, (0.13, 0.06, 0.025), np.clip(core * 1.3, 0, 1))
    height = -0.6 * late + 0.5 * fibre + 0.25 * fine - 0.5 * pores - 0.8 * core
    rough = 0.60 - 0.12 * late + 0.10 * fine + 0.12 * pores
    return save("wood", colour, height, 2.2, rough)


def concrete():
    """Cast concrete: clouds of lighter and darker cement, sand, air holes, the trace of a formwork board."""
    cloud = noise(21, beta=2.6)
    patch = noise(22, beta=1.8, low=5)
    sand = noise(23, beta=0.2, low=40)
    grit = noise(24, beta=1.0, low=16)
    # air holes: most are tiny, a few are not
    rng = np.random.default_rng(25)
    near, _, which = cells(26, 1500)
    radius = (rng.pareto(2.2, 1500) + 0.4) * 1.1
    radius[rng.random(1500) < 0.72] = 0  # most cells have none
    hole = smooth(1.0, 0.0, near / np.maximum(radius[which], 1e-6)) * (radius[which] > 0)
    hole = ndimage.gaussian_filter(hole, 0.6)
    board = 0.5 + 0.5 * np.cos(yy * 2 * np.pi * 3)  # three boards
    seam = smooth(0.985, 1.0, board)
    stain = smooth(0.55, 0.95, noise(27, beta=2.2, stretch=(1, 3)))
    colour = np.ones((N, N, 3)) * np.array([0.335, 0.33, 0.315])
    colour *= (0.80 + 0.36 * cloud)[..., None]
    colour *= (0.93 + 0.14 * patch)[..., None]
    colour *= (0.92 + 0.16 * sand)[..., None]
    colour = blend(colour, (0.27, 0.255, 0.23), stain * 0.25)
    colour *= (1 - 0.10 * seam)[..., None]
    colour *= (1 - 0.62 * hole)[..., None]
    height = 0.35 * grit + 0.25 * sand + 0.3 * patch - 2.2 * hole - 0.5 * seam
    rough = 0.86 + 0.08 * grit - 0.06 * cloud + 0.1 * hole
    return save("concrete", colour, height, 2.6, rough)


def steel():
    """Mild steel, ground: the brushing runs along the block, with islands of dark mill scale and scratches."""
    brush = noise(31, beta=0.9, stretch=(120, 1), low=10)
    streak = noise(32, beta=1.6, stretch=(24, 1))
    scale = smooth(0.80, 0.95, noise(33, beta=2.4, stretch=(2, 1)))  # where the dark skin of the rolling mill is left: a few islands
    scratch = lines(34, 46, (24, 220), mostly_along=0.0, spread=0.5) + 0.7 * lines(35, 14, (60, 300), spread=np.pi)
    scratch = np.clip(ndimage.gaussian_filter(scratch, 0.45) * 1.6, 0, 1)
    pit = smooth(0.93, 0.99, noise(36, beta=0.3, low=50)) * scale
    colour = np.ones((N, N, 3)) * np.array([0.60, 0.61, 0.625])
    colour *= (0.90 + 0.14 * brush)[..., None]
    colour *= (0.94 + 0.10 * streak)[..., None]
    colour = blend(colour, (0.30, 0.32, 0.36), scale * 0.55)
    colour = blend(colour, (0.72, 0.73, 0.74), scratch * 0.55)
    colour *= (1 - 0.35 * pit)[..., None]
    height = 0.5 * brush + 0.2 * streak - 0.9 * scratch + 0.45 * scale - 0.8 * pit
    rough = 0.30 + 0.12 * brush + 0.26 * scale - 0.08 * scratch + 0.1 * pit
    return save("steel", colour, height, 1.5, rough)


def styrofoam():
    """Expanded polystyrene: white beads pressed together, each a little dome, with a soft shadow where they meet."""
    near, second, which = cells(41, 1250, even=True)
    beads = int(which.max()) + 1
    seam = smooth(3.4, 0.0, second - near)  # where two beads meet
    rng = np.random.default_rng(42)
    tint = rng.normal(0, 1, beads)[which]
    missing = ndimage.gaussian_filter((rng.random(beads) < 0.008)[which].astype(float), 1.6)  # a bead that has come out
    dome = np.clip(1 - (near / 8.5) ** 2, 0, 1)
    cloud = noise(43, beta=2.4)
    frost = noise(44, beta=0.2, low=60)
    colour = np.ones((N, N, 3)) * np.array([0.9, 0.915, 0.94])
    colour *= (1 + 0.010 * tint)[..., None]
    colour *= (0.96 + 0.06 * cloud)[..., None]
    colour *= (0.94 + 0.08 * dome)[..., None]
    colour *= (1 - 0.26 * seam)[..., None]
    colour *= (0.975 + 0.04 * frost)[..., None]
    colour *= (1 - 0.30 * missing)[..., None]
    height = ndimage.gaussian_filter(1.0 * dome - 0.8 * seam, 0.7) + 0.10 * frost - 1.0 * missing
    rough = 0.74 + 0.12 * seam + 0.06 * frost
    return save("styrofoam", colour, height, 2.6, rough)


def gold():
    """Cast gold: the faint orange-peel skin of a poured bar, a few pits, polishing marks."""
    peel = noise(51, beta=2.0, low=5)
    skin = noise(52, beta=1.2, low=18)
    cloud = noise(53, beta=2.6)
    pit = smooth(0.955, 0.995, noise(54, beta=0.5, low=28))
    polish = np.clip(ndimage.gaussian_filter(lines(55, 30, (40, 260), mostly_along=0.35, spread=0.35), 0.5) * 1.5, 0, 1)
    colour = np.ones((N, N, 3)) * np.array([1.0, 0.64, 0.20])  # a little deeper than gold's own colour: in a pile, gold mirrors gold
    colour *= (0.90 + 0.14 * cloud)[..., None]
    colour *= (0.95 + 0.08 * skin)[..., None]
    colour = blend(colour, (0.62, 0.36, 0.10), pit * 0.7)
    colour = blend(colour, (1.0, 0.82, 0.48), polish * 0.35)
    height = 0.7 * peel + 0.35 * skin - 1.4 * pit - 0.5 * polish
    rough = 0.24 + 0.10 * skin + 0.10 * cloud + 0.2 * pit - 0.05 * polish
    return save("gold", colour, height, 1.3, rough)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--sheet", help="also write all colours next to each other, to look at")
    args = parser.parse_args()
    made = {name: make() for name, make in [("styrofoam", styrofoam), ("wood", wood), ("concrete", concrete), ("steel", steel), ("gold", gold)]}
    for name in made:
        sizes = [(ART / f"{name}{part}.webp").stat().st_size for part in ("", "-n", "-r")]
        print(f"{name}: colour {sizes[0] // 1024} KB, relief {sizes[1] // 1024} KB, roughness {sizes[2] // 1024} KB")
    if args.sheet:
        tiles = [np.round(np.clip(a, 0, 1) * 255).astype(np.uint8) for a in made.values()]
        Image.fromarray(np.concatenate(tiles, axis=1)).save(args.sheet)


if __name__ == "__main__":
    main()
