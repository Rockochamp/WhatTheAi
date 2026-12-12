"""The sixth toy of Project Smasher: a fat mosquito, modelled here and not photographed.

The other toys are photos of real ones. Of a mosquito there was no photo to be had where this
was made, so this one is built: a few dozen simple solids (the body's three parts, the eye, the
sucking tube, two wings, six legs of three limbs each) seen from the side, lit from the upper
left as the photos are, with the height of every point toward the viewer kept beside its colour.
So it comes out as the photos do after they were cut free and measured: a picture with a
transparent ground, and how near each part of it was. scripts/smasher-toys.py takes it from
there.

    from smasher_mosquito import render
    rgba, relief = render()      # H x W x 4 bytes, and H x W nearness from 0 to 1

Nothing here is random: the same call draws the same mosquito.

Needs: numpy, scipy.
"""
import numpy as np

# The canvas, in the model's own units (a little over a millimetre of the toy each): x to the right,
# y up, z toward the viewer. The mosquito looks to the right, its sucking tube ahead of it.
WIDTH, HEIGHT = 1500, 1120
LIGHT = np.array([-0.42, 0.62, 0.66])
LIGHT = LIGHT / np.linalg.norm(LIGHT)
HALF = (LIGHT + np.array([0.0, 0.0, 1.0])) / np.linalg.norm(LIGHT + np.array([0.0, 0.0, 1.0]))  # between the light and the viewer

INK = (0.13, 0.11, 0.10)  # the dark of its body and legs
BONE = (0.95, 0.94, 0.89)  # the white of its bands
BLOOD = (0.78, 0.09, 0.08)
WING = (0.80, 0.86, 0.93)
VEIN = (0.42, 0.50, 0.63)
EYE = (0.07, 0.30, 0.24)


class Canvas:
    """Colour, cover and height per point; a solid is drawn where it is nearer than what is there."""

    def __init__(self, width, height):
        self.colour = np.zeros((height, width, 3), dtype=np.float32)
        self.cover = np.zeros((height, width), dtype=np.float32)
        self.height = np.full((height, width), -1e9, dtype=np.float32)
        self.shape = (height, width)

    def box(self, x0, y0, x1, y1):
        """The points of a rectangle of the model, as their x and y, and where they lie on the canvas."""
        h, w = self.shape
        left, right = max(0, int(np.floor(x0))), min(w, int(np.ceil(x1)) + 1)
        low, high = max(0, int(np.floor(y0))), min(h, int(np.ceil(y1)) + 1)
        if left >= right or low >= high:
            return None
        ys, xs = np.mgrid[low:high, left:right].astype(np.float32)
        return xs + 0.5, ys + 0.5, (slice(h - high, h - low), slice(left, right))

    def put(self, where, inside, z, normal, colour, gloss=0.5, shine=40.0):
        """Lights a solid's points and sets them where they are in front. The rows of `where` run upward in the model and downward on the canvas."""
        rows, cols = where
        inside, z = inside[::-1], z[::-1]
        normal = [part[::-1] for part in normal]
        colour = np.broadcast_to(np.asarray(colour, dtype=np.float32), inside.shape + (3,))[::-1]
        front = inside & (z > self.height[rows, cols])
        if not front.any():
            return
        nx, ny, nz = normal
        lit = np.clip(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2], 0, 1)
        gleam = np.clip(nx * HALF[0] + ny * HALF[1] + nz * HALF[2], 0, 1) ** shine * gloss
        # daylight from above and a little from everywhere, darker where a surface turns away from the viewer
        shade = 0.42 + 0.66 * lit + 0.10 * np.clip(ny, -1, 1)
        shade = shade * (0.72 + 0.28 * np.clip(nz, 0, 1))
        out = np.clip(colour * shade[..., None] + gleam[..., None], 0, 1)
        target = self.colour[rows, cols]
        target[front] = out[front]
        self.cover[rows, cols][front] = 1
        self.height[rows, cols][front] = z[front]

    def ball(self, centre, radii, colour, turn=0.0, paint=None, **look):
        """An ellipsoid: its middle (x, y, z), its three half-axes, and how far it is turned in the picture's plane."""
        cx, cy, cz = centre
        a, b, c = radii
        reach = max(a, b)
        box = self.box(cx - reach, cy - reach, cx + reach, cy + reach)
        if box is None:
            return
        x, y, where = box
        cos, sin = np.cos(turn), np.sin(turn)
        u = (x - cx) * cos + (y - cy) * sin
        v = -(x - cx) * sin + (y - cy) * cos
        q = 1 - (u / a) ** 2 - (v / b) ** 2
        inside = q > 0
        root = np.sqrt(np.clip(q, 0, 1))
        z = cz + c * root
        nu, nv, nz = u / a**2, v / b**2, root / c
        length = np.sqrt(nu**2 + nv**2 + nz**2) + 1e-9
        normal = ((nu * cos - nv * sin) / length, (nu * sin + nv * cos) / length, nz / length)
        self.put(where, inside, z, normal, colour if paint is None else paint(u, v, colour), **look)

    def limb(self, start, end, r0, r1, colour, paint=None, **look):
        """A round rod from one point (x, y, z) to another, as thick as r0 at its start and r1 at its end."""
        (x0, y0, z0), (x1, y1, z1) = start, end
        reach = max(r0, r1)
        box = self.box(min(x0, x1) - reach, min(y0, y1) - reach, max(x0, x1) + reach, max(y0, y1) + reach)
        if box is None:
            return
        x, y, where = box
        dx, dy = x1 - x0, y1 - y0
        along = np.clip(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
        px, py = x - (x0 + dx * along), y - (y0 + dy * along)
        radius = r0 + (r1 - r0) * along
        q = 1 - (px**2 + py**2) / radius**2
        inside = q > 0
        root = np.sqrt(np.clip(q, 0, 1))
        z = z0 + (z1 - z0) * along + radius * root
        normal = (px / radius, py / radius, root)
        self.put(where, inside, z, normal, colour if paint is None else paint(along, colour), **look)

    def blade(self, root, tip, wide, z, colour, veins, lift=0.0):
        """A wing: a long leaf from its root to its tip, widest two fifths of the way out, a little arched, with veins drawn on it."""
        (x0, y0), (x1, y1) = root, tip
        length = np.hypot(x1 - x0, y1 - y0)
        box = self.box(min(x0, x1) - wide, min(y0, y1) - wide, max(x0, x1) + wide, max(y0, y1) + wide)
        if box is None:
            return
        x, y, where = box
        ux, uy = (x1 - x0) / length, (y1 - y0) / length
        s = np.clip(((x - x0) * ux + (y - y0) * uy) / length, 0, 1)  # 0 at the root, 1 at the tip
        t = (-(x - x0) * uy + (y - y0) * ux) / wide  # across it
        # its outline: narrow at the root, widest at two fifths, round at the tip; the rear edge fuller than the front one
        half = np.sqrt(s) * (1 - s) ** 0.42 * 1.52
        edge = np.where(t > 0, half * 0.62, half)
        inside = (s > 0) & (s < 1) & (np.abs(t) < edge)
        height = z + lift * s + 6.0 * np.clip(1 - (t / (edge + 1e-6)) ** 2, 0, 1)
        slope = np.clip(t / (edge + 1e-6), -1, 1)
        normal = (-uy * slope * 0.35, ux * slope * 0.35, np.sqrt(np.clip(1 - (slope * 0.35) ** 2, 0, 1)))
        # the veins: one along the front edge, the others fanning out from the root
        lines = np.zeros_like(s)
        for fan in veins:
            lines = np.maximum(lines, np.exp(-(((t - fan * s**0.8 * (1 - s) ** 0.3) / 0.028) ** 2)))
        lines = np.maximum(lines, np.exp(-(((np.abs(t) - edge) / 0.035) ** 2)))  # and the rim
        lines = np.maximum(lines, 0.8 * np.exp(-(((s - 0.62) / 0.012) ** 2)) * (np.abs(t) < edge * 0.75))  # a cross vein
        paint = np.asarray(colour)[None, None, :] * (1 - 0.75 * lines[..., None]) + np.asarray(VEIN)[None, None, :] * 0.75 * lines[..., None]
        sheen = 0.10 * np.exp(-(((s - 0.45) / 0.22) ** 2)) * np.clip(1 - np.abs(t) / (edge + 1e-6), 0, 1)
        self.put(where, inside, height, normal, np.clip(paint + sheen[..., None], 0, 1), gloss=0.35, shine=18.0)


def banded(marks, band=BONE, soft=0.012):
    """Paints white bands across a limb at these parts of its length."""

    def paint(along, colour):
        white = np.zeros_like(along)
        for at, wide in marks:
            white = np.maximum(white, np.clip((wide / 2 - np.abs(along - at)) / soft, 0, 1))
        return np.asarray(colour)[None, None, :] * (1 - white[..., None]) + np.asarray(band)[None, None, :] * white[..., None]

    return paint


def leg(canvas, hip, knee, ankle, toe, z, far=False):
    """One leg: thigh, shin and a long foot, each thinner than the last, banded white as a tiger mosquito's are."""
    dark = tuple(0.8 * part for part in INK) if far else INK
    thick = 0.85 if far else 1.0
    canvas.limb((*hip, z), (*knee, z + 3), 10 * thick, 8 * thick, dark, paint=banded([(0.95, 0.14)]), gloss=0.25)
    canvas.limb((*knee, z + 3), (*ankle, z), 8 * thick, 6.5 * thick, dark, paint=banded([(0.04, 0.10), (0.5, 0.12), (0.97, 0.12)]), gloss=0.25)
    canvas.limb((*ankle, z), (*toe, z - 3), 6.5 * thick, 4.2 * thick, dark, paint=banded([(0.22, 0.13), (0.5, 0.13), (0.78, 0.13)]), gloss=0.25)
    canvas.ball((*knee, z + 3), (9 * thick, 9 * thick, 9 * thick), dark, gloss=0.25)


def render():
    """The mosquito, drawn. Returns its picture (H x W x 4, bytes, transparent where it is not) and how near each point is (H x W, 0 to 1)."""
    from scipy import ndimage

    c = Canvas(WIDTH, HEIGHT)
    # ---- what lies on the far side: three legs and a wing
    for hip, knee, ankle, toe in [
        ((842, 520), (930, 420), (1015, 300), (1105, 205)),  # the fore leg reaches ahead
        ((790, 512), (800, 372), (742, 250), (700, 128)),  # the middle one hangs
        ((742, 520), (662, 338), (500, 262), (318, 236)),  # the hind one trails under the belly
    ]:
        leg(c, hip, knee, ankle, toe, z=-70, far=True)
    c.blade((806, 628), (318, 902), 118, -52, tuple(0.93 * part for part in WING), veins=(-0.42, -0.12, 0.2, 0.5), lift=14)

    # ---- the belly: full, and red with what it has drunk; its back is dark, in rings
    def belly(u, v, colour):
        back = np.clip((v / 118 - 0.30) / 0.22, 0, 1)  # the upper side
        rings = 0.5 + 0.5 * np.cos(u / 31.0 * np.pi)
        dark = back * (0.55 + 0.45 * (rings > 0.35))
        pale = back * (rings <= 0.35) * 0.55
        glow = np.clip(1 - ((u + 30) / 200) ** 2 - ((v + 28) / 95) ** 2, 0, 1) * 0.16  # the light comes through it
        base = np.asarray(colour)[None, None, :] + glow[..., None] * np.array([1.0, 0.35, 0.2])
        base = base * (1 - dark[..., None]) + np.asarray(INK)[None, None, :] * dark[..., None]
        return base * (1 - pale[..., None]) + np.asarray(BONE)[None, None, :] * pale[..., None]

    c.ball((520, 500, 0), (262, 132, 112), BLOOD, turn=-0.16, paint=belly, gloss=0.85, shine=55.0)
    c.ball((274, 540, -4), (42, 26, 30), INK, turn=-0.3, gloss=0.4)  # its tip

    # ---- the chest: dark, humped, with the white lines and spots of its kind
    def chest(u, v, colour):
        lyre = np.exp(-(((v - 44 + 0.0019 * (u - 10) ** 2) / 7.0) ** 2)) * (np.abs(u) < 92)
        spots = sum(np.clip(1 - (((u - su) / 17) ** 2 + ((v - sv) / 15) ** 2), 0, 1) ** 0.5 for su, sv in [(-52, -22), (4, -40), (58, -18), (-8, 4)])
        white = np.clip(lyre + spots, 0, 1)
        return np.asarray(colour)[None, None, :] * (1 - white[..., None]) + np.asarray(BONE)[None, None, :] * white[..., None]

    c.ball((806, 566, 6), (128, 104, 98), INK, turn=0.12, paint=chest, gloss=0.5, shine=35.0)
    c.ball((700, 548, 2), (52, 62, 60), INK, gloss=0.4)  # where the belly is hung on

    # ---- the head, the eye that is most of it, the feelers and the tube it drinks through
    c.ball((960, 590, 4), (54, 50, 50), INK, gloss=0.4)
    c.ball((972, 598, 22), (40, 43, 34), EYE, gloss=1.0, shine=70.0)
    c.limb((1002, 572, 4), (1150, 516, 2), 9, 7, INK, gloss=0.3)
    c.limb((1150, 516, 2), (1356, 452, 0), 7, 3.2, INK, gloss=0.3)  # the sucking tube
    c.limb((1004, 588, 12), (1092, 560, 12), 7, 5, INK, paint=banded([(0.92, 0.2)]), gloss=0.3)  # a palp beside it
    for rise, reach, z in [(0.52, 250, 16), (0.74, 232, -8)]:  # two feelers, each a bow
        points = [(1000 + reach * part, 628 + reach * rise * part - 70 * part * part) for part in np.linspace(0, 1, 9)]
        for (ax, ay), (bx, by), thick in zip(points, points[1:], np.linspace(6, 2.6, 8)):
            c.limb((ax, ay, z), (bx, by, z), thick, thick * 0.9, INK, gloss=0.2)

    # ---- the near side: its wing over the back, and three legs
    c.blade((818, 646), (348, 842), 126, 62, WING, veins=(-0.42, -0.12, 0.2, 0.5), lift=10)
    for hip, knee, ankle, toe in [
        ((858, 500), (962, 388), (1062, 262), (1168, 176)),
        ((806, 490), (832, 342), (790, 212), (762, 84)),
        ((756, 498), (690, 318), (530, 222), (352, 172)),
    ]:
        leg(c, hip, knee, ankle, toe, z=92)

    # ---- as the photos come out: bytes, a clean rim, and the nearness inside the outline
    inside = c.cover > 0.5
    rgba = np.zeros((HEIGHT, WIDTH, 4), dtype=np.uint8)
    rgba[..., :3] = np.round(np.clip(c.colour, 0, 1) * 255)
    rgba[..., 3] = np.where(inside, 255, 0)
    near = np.where(inside, c.height, 0)
    low, high = np.percentile(near[inside], [0.5, 99.8])
    relief = np.clip((near - low) / (high - low), 0, 1)
    relief = ndimage.gaussian_filter(np.where(inside, 0.12 + 0.88 * relief, 0), 2.0)
    # toward its outline the relief comes down to the ground, as the photos' reliefs do; what is thin lies nearly flat
    edge = np.clip(ndimage.distance_transform_edt(inside) / 26.0, 0, 1)
    return rgba, np.where(inside, relief * (0.25 + 0.75 * edge * edge * (3 - 2 * edge)), 0)


if __name__ == "__main__":
    import sys
    from PIL import Image

    picture, raised = render()
    ground = Image.new("RGB", (WIDTH, HEIGHT), (232, 232, 227))
    ground.paste(Image.fromarray(picture), (0, 0), Image.fromarray(picture))
    ground.save(sys.argv[1] if len(sys.argv) > 1 else "mosquito.png")
    if len(sys.argv) > 2:
        Image.fromarray(np.round(raised * 255).astype(np.uint8)).save(sys.argv[2])
