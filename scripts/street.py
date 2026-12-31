#!/usr/bin/env python3
"""Draws CAD's street: houses that share one arch, one round window and one roof,
and the plot where the next one goes. Made only from the maths below.

Each view is printed without the last house, and that house is saved on its own,
so the page can raise it over the picture. The outline CAD draws comes from the same
camera, so lines and walls meet. Needs numpy and Pillow (with WebP).

    python3 scripts/street.py            # writes public/street-* and src/components/street.json
    python3 scripts/street.py --draft D  # small pictures, for looking at
"""
import json
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parent.parent
INK = np.array([17, 26, 22], np.float32)
GREEN = np.array([58, 158, 121], np.float32)
PAPER = np.array([250, 253, 249], np.float32)
SUN = np.array([-0.74, 0.50, -0.45])
SUN = SUN / np.linalg.norm(SUN)
EYE = np.array([0.0, 6.4, 0.0])


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(x, z, seed):
    xi, zi = np.floor(x), np.floor(z)
    fx, fz = x - xi, z - zi
    fx, fz = fx * fx * (3 - 2 * fx), fz * fz * (3 - 2 * fz)
    r = lambda a, b: np.mod(np.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453, 1.0)
    return (r(xi, zi) * (1 - fx) + r(xi + 1, zi) * fx) * (1 - fz) + (r(xi, zi + 1) * (1 - fx) + r(xi + 1, zi + 1) * fx) * fz


# ----- Ground -----

def height_exact(x, z):
    """Level where the houses stand, rolling hills behind."""
    far = smooth(52, 120, z)
    hills = 15 * noise(x / 62 + 3.1, z / 70, 4) + 6 * noise(x / 24, z / 30, 5) - 5
    near = (noise(x / 9, z / 9, 7) - 0.5) * 0.5 * smooth(30, 20, z)
    return hills * far + near


STEP, X0, Z0 = 0.25, -190.0, 0.0
_xs, _zs = np.meshgrid(np.arange(X0, 190, STEP), np.arange(Z0, 270, STEP))
GRID = height_exact(_xs, _zs).astype(np.float32)


def height(x, z):
    """Sampled once, then looked up."""
    u, v = np.clip((x - X0) / STEP, 0, GRID.shape[1] - 1.01), np.clip((z - Z0) / STEP, 0, GRID.shape[0] - 1.01)
    i, j = np.asarray(u).astype(int), np.asarray(v).astype(int)
    a, b = u - i, v - j
    return (GRID[j, i] * (1 - a) + GRID[j, i + 1] * a) * (1 - b) + (GRID[j + 1, i] * (1 - a) + GRID[j + 1, i + 1] * a) * b


def lane(z):
    return 2.0 + 5.5 * np.sin((z - 12) / 15.0)


def ground_normal(x, z):
    e = 0.1 + z * 0.002
    n = np.stack([-(height(x + e, z) - height(x - e, z)) / (2 * e), np.ones_like(x), -(height(x, z + e) - height(x, z - e)) / (2 * e)], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True)


# ----- Solids: convex shapes as lists of planes, and round trees -----

class Solid:
    def __init__(self, at, yaw, planes, points, kind, front=None):
        self.at, self.c, self.s = np.array(at, float), np.cos(yaw), np.sin(yaw)
        self.n = np.array([p[:3] for p in planes], float)
        self.d = np.array([p[3] for p in planes], float)
        size = np.linalg.norm(self.n, axis=1)
        self.n, self.d = self.n / size[:, None], self.d / size
        self.points, self.kind, self.front = np.array(points, float), kind, front

    def world(self, p):
        p = np.asarray(p, float)
        return np.stack([p[..., 0] * self.c - p[..., 2] * self.s, p[..., 1], p[..., 0] * self.s + p[..., 2] * self.c], -1) + self.at

    def local(self, v):
        return np.stack([v[..., 0] * self.c + v[..., 2] * self.s, v[..., 1], -v[..., 0] * self.s + v[..., 2] * self.c], -1)

    def hit(self, origin, ray):
        o, r = self.local(origin - self.at), self.local(ray)
        enter, leave, face = np.full(len(r), -np.inf), np.full(len(r), np.inf), np.zeros(len(r), int)
        for i, (n, d) in enumerate(zip(self.n, self.d)):
            down, gap = r @ n, d - o @ n
            down = np.where(np.abs(down) < 1e-9, 1e-9, down)
            t = gap / down
            closer = (down < 0) & (t > enter)
            enter, face = np.where(closer, t, enter), np.where(closer, i, face)
            leave = np.where(down > 0, np.minimum(leave, t), leave)
        t = np.where((enter <= leave) & (enter > 0.03), enter, np.inf)
        n = self.n[face]
        n = np.stack([n[:, 0] * self.c - n[:, 2] * self.s, n[:, 1], n[:, 0] * self.s + n[:, 2] * self.c], -1)
        with np.errstate(invalid="ignore"):
            where = o + r * np.where(np.isfinite(t), t, 0)[:, None]
        return t, n, where


def box(at, yaw, w, h, d, kind, base=0.0, front=None):
    planes = [(1, 0, 0, w / 2), (-1, 0, 0, w / 2), (0, 1, 0, base + h), (0, -1, 0, -base), (0, 0, 1, d / 2), (0, 0, -1, d / 2)]
    points = [(x, y, z) for x in (-w / 2, w / 2) for y in (base, base + h) for z in (-d / 2, d / 2)]
    return Solid(at, yaw, planes, points, kind, front)


def gable(at, yaw, w, base, rise, d):
    """A pitched roof whose triangle faces the street."""
    k = rise / (w / 2)
    planes = [(k, 1, 0, base + rise), (-k, 1, 0, base + rise), (0, -1, 0, -base), (0, 0, 1, d / 2), (0, 0, -1, d / 2)]
    points = [(x, base, z) for x in (-w / 2, w / 2) for z in (-d / 2, d / 2)] + [(0, base + rise, z) for z in (-d / 2, d / 2)]
    return Solid(at, yaw, planes, points, "roof")


class Tree:
    kind = "tree"

    def __init__(self, x, z, h, r):
        self.at, self.r = np.array([x, h * 0.54, z]), np.array([r, h * 0.5, r])
        self.points = np.array([(sx * r, sy * h * 0.5, sz * r) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)])

    def world(self, p):
        return np.asarray(p) + self.at

    def hit(self, origin, ray):
        o, r = (origin - self.at) / self.r, ray / self.r
        a, b, c = (r * r).sum(-1), (o * r).sum(-1), (o * o).sum(-1) - 1
        q = b * b - a * c
        t = np.where(q > 0, (-b - np.sqrt(np.maximum(q, 0))) / a, np.inf)
        t = np.where(t > 0.03, t, np.inf)
        where = o + r * np.where(np.isfinite(t), t, 0)[:, None]
        n = where / self.r
        return t, n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9), where


def house(x, z, w, h, d, yaw=0.0, doors=1, eye=True):
    """Every house is made from the same parts: arch, band, round window, roof with an overhang."""
    at = (x, 0.0, z)
    rise = w * 0.40
    front = {"w": w, "h": h, "doors": doors, "eye": eye, "rise": rise}
    return [box(at, yaw, w, h, d, "wall", front=front), box(at, yaw, w + 0.5, 0.34, d + 0.5, "band", base=h),
            gable(at, yaw, w + 0.5, h + 0.34, rise, d + 0.5)]


NEXT = dict(x=8.6, z=30.0, w=6.6, h=5.6, d=6.0, yaw=0.16)
STREET = [dict(x=-21.0, z=35.0, w=6.4, h=4.0, d=6.0, yaw=-0.30), dict(x=-11.6, z=32.5, w=5.2, h=7.6, d=5.4, yaw=-0.18),
          dict(x=-1.6, z=36.0, w=9.2, h=4.4, d=6.0, yaw=-0.03, doors=3), dict(x=20.5, z=37.0, w=5.4, h=8.4, d=5.4, yaw=0.30)]


def trees():
    out = [(-26.5, 32, 6.6, 0.95), (-16.6, 37, 8.2, 1.05), (-6.9, 39, 7.4, 1.0), (4.0, 41, 8.0, 1.05), (14.6, 39, 7.0, 0.95), (25.8, 35, 7.8, 1.05), (15.8, 41, 8.6, 1.05), (-29.5, 36, 8.4, 1.1), (30.0, 38, 7.0, 1.0)]
    rng = np.random.default_rng(3)
    for _ in range(46):
        x, z = rng.uniform(-90, 90), rng.uniform(62, 130)
        out.append((x, z, rng.uniform(4.5, 7.5), rng.uniform(0.8, 1.1)))
    made = []
    for x, z, h, r in out:
        t = Tree(x, z, h, r)
        t.at[1] += float(height(np.array(x), np.array(z)))
        made.append(t)
    return made


# ----- Camera -----

class View:
    def __init__(self, width, high, horizon, focal, centre, turn=0.0):
        self.w, self.h, self.horizon, self.focal, self.centre = width, high, horizon * high, focal, centre * width

    def project(self, p):
        p = np.asarray(p, float) - EYE
        return np.stack([self.centre + p[..., 0] / p[..., 2] * self.focal, self.horizon - p[..., 1] / p[..., 2] * self.focal], -1)


def render(view, solids):
    w, h = view.w, view.h
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float64)
    ray = np.stack([(xs - view.centre) / view.focal, (view.horizon - ys) / view.focal, np.ones((h, w))], -1).reshape(-1, 3)
    best, normal = np.full(len(ray), np.inf), np.zeros((len(ray), 3))
    which, where = np.full(len(ray), -1), np.zeros((len(ray), 3))
    index = np.arange(len(ray)).reshape(h, w)

    # Ground: walk along each ray, then halve the last step.
    low = np.where(ray[:, 1] < 0.16)[0]
    alive, prev = low, np.full(len(low), 7.0)
    for t in np.geomspace(7.0, 260.0, 170):
        p = EYE + ray[alive] * t
        under = p[:, 1] < height(p[:, 0], p[:, 2])
        if under.any():
            i, a, b = alive[under], prev[under], np.full(under.sum(), t)
            for _ in range(7):
                m = (a + b) / 2
                q = EYE + ray[i] * m[:, None]
                inside = q[:, 1] < height(q[:, 0], q[:, 2])
                a, b = np.where(inside, a, m), np.where(inside, m, b)
            best[i] = b
        alive, prev = alive[~under], np.full((~under).sum(), t)
        if not len(alive):
            break

    for k, s in enumerate(solids):
        flat = view.project(s.world(s.points))
        x0, y0 = np.maximum(np.floor(flat.min(0)).astype(int) - 2, 0)
        x1, y1 = np.ceil(flat.max(0)).astype(int) + 2
        i = index[y0:max(y1, 0), x0:max(x1, 0)].ravel()
        if not len(i):
            continue
        t, n, at = s.hit(EYE[None], ray[i])
        ok = t < best[i]
        best[i[ok]], normal[i[ok]], which[i[ok]], where[i[ok]] = t[ok], n[ok], k, at[ok]

    seen = np.isfinite(best)
    p = EYE + ray[seen] * best[seen][:, None]
    n, k, at = normal[seen], which[seen], where[seen]
    x, z = p[:, 0], p[:, 2]
    ground = k < 0
    n[ground] = ground_normal(x[ground], z[ground])

    # Cast shadows, from solids only. Hills are lit softly.
    lit = np.ones(len(p))
    start = p + n * 0.05
    for s in solids:
        away = start - s.at
        reach = np.where((np.abs(away[:, 0]) < 26) & (np.abs(away[:, 2]) < 16))[0]
        if len(reach):
            t, _, _ = s.hit(start[reach], np.broadcast_to(SUN, (len(reach), 3)))
            lit[reach[np.isfinite(t)]] = 0

    value = 0.24 + 0.10 * n[:, 1] + 0.62 * np.clip(n @ SUN, 0, 1) * lit
    tint = np.ones(len(p))
    # Meadow: bands of mown grass, and a pale lane that runs up to the plots.
    band = np.sin((x * 0.42 + z * 0.9) * 1.1 + noise(x / 7, z / 7, 9) * 2.2)
    value[ground] += (band * 0.028 + (noise(x * 1.6, z * 1.6, 12) - 0.5) * 0.05)[ground] - 0.02
    fields = noise(np.floor(x / 14 + z / 40), np.floor(z / 17), 15)
    value[ground] += ((fields - 0.5) * 0.22 * smooth(58, 80, z))[ground]
    off = np.abs(x - lane(z))
    way = ground & (off < 1.5 + 0.02 * z) & (z < 60)
    cross = ground & (np.abs(z - 25.2 - 0.5 * np.sin(x / 9)) < 1.15)
    paved = way | cross
    value[paved] = value[paved] * 0.45 + 0.50
    tint[paved] = 0.35

    for i, s in enumerate(solids):
        m = k == i
        if not m.any():
            continue
        u, v, q = at[m, 0], at[m, 1], at[m, 2]
        face = s.local(n[m]) if hasattr(s, "local") else None
        if s.kind == "wall":
            f, tone = s.front, value[m] * 0.80 + 0.27
            onto = face[:, 2] < -0.5
            bay = f["w"] / f["doors"]
            du = np.mod(u + f["w"] / 2, bay) - bay / 2
            half, spring = min(bay * 0.27, 0.95), 2.0
            arch = lambda r, top=spring: (np.abs(du) < r) & (v < top) | (np.hypot(du, v - top) < r)
            tone = np.where(onto & arch(half + 0.30), 1.0, tone)
            tone = np.where(onto & arch(half), 0.05 + 0.10 * (du > 0) + 0.05 * (np.abs(du) < 0.05), tone)
            if f["h"] > 7:  # a tall house has a row of small arches higher up
                for c in (-f["w"] * 0.22, f["w"] * 0.22):
                    e = u - c
                    small = lambda r: (np.abs(e) < r) & (v > 4.6 - (r - 0.42)) & (v < 5.6) | (np.hypot(e, v - 5.6) < r)
                    tone = np.where(onto & small(0.62), 1.0, tone)
                    tone = np.where(onto & small(0.42), 0.08, tone)
            side = np.abs(face[:, 0]) > 0.5
            e = np.mod(q + 10, 2.0) - 1.0
            tone = np.where(side & (np.hypot(e, np.maximum(v - 2.4, 0)) < 0.42) & (v > 1.5), 0.06, tone)
            tone = np.where(v < 0.42, tone * 0.72, tone)
            value[m], tint[m] = tone, 0.34
        elif s.kind == "band":
            value[m], tint[m] = value[m] * 0.5 + 0.42, 0.9
        elif s.kind == "roof":
            onto = np.abs(face[:, 2]) > 0.5
            f = solids[i - 2].front
            r = np.hypot(u, v - (f["h"] + 0.34 + f["rise"] * 0.36))
            tone = value[m] * 0.80 + 0.27
            size = f["rise"] * 0.30
            # The round window is the logo: a ring with a centre point.
            ring = (r < size) & ~((np.abs(np.arctan2(v - (f["h"] + 0.34 + f["rise"] * 0.36), u)) < 0.75) & (r > size * 0.55))
            tone = np.where(ring & (r > size * 0.62) | (r < size * 0.26), 0.07, tone)
            edge = (f["w"] / 2 + 0.25) - np.abs(u) - (v - f["h"] - 0.34) / (f["rise"] / (f["w"] / 2 + 0.25))
            tone = np.where(edge < 0.32, 0.36, tone)
            tiles = np.abs(np.mod(q * 1.5, 1) - 0.5) < 0.08
            value[m] = np.where(onto, tone, np.where(tiles, value[m] * 0.62, value[m] * 0.78))
            tint[m] = np.where(onto, 0.34, 1.25)
        else:
            leaf = noise(at[m, 0] * 5 + s.at[0], at[m, 1] * 9, 17)
            value[m], tint[m] = value[m] * 0.70 + (leaf - 0.5) * 0.12, 1.1

    haze = 1 - np.exp(-np.clip(z - 44, 0, None) / 95.0)
    value, tint = np.clip(value * (1 - haze) + 0.86 * haze, 0, 1), tint * (1 - haze * 0.35)

    # Sky: paper, with long thin clouds left white in a pale tint.
    up = np.clip(ys / view.horizon, 0, 1)
    cloud = noise(xs / (h * 0.42) + 3, ys / (h * 0.05), 11) * 0.62 + noise(xs / (h * 0.13), ys / (h * 0.02), 12) * 0.38
    tone, wash = np.ones((h, w)), 0.10 + 0.13 * smooth(0.2, 1, up) - 0.16 * smooth(0.5, 0.66, cloud)
    tone.ravel()[seen], wash.ravel()[seen] = value, tint
    return tone, np.clip(wash, 0, 1.3), seen.reshape(h, w)


def screen(cover, pitch, angle):
    h, w = cover.shape
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    c, s = np.cos(angle), np.sin(angle)
    spot = (np.cos((xs * c + ys * s) * 2 * np.pi / pitch) + np.cos((-xs * s + ys * c) * 2 * np.pi / pitch)) / 4 + 0.5
    return np.where(cover >= 0.995, 1, np.clip((spot - 1 + cover) * pitch / 1.6 + 0.5, 0, 1) * smooth(0, 0.07, cover))


def printed(tone, tint, seen, pitch):
    """Two plates on paper: green for form, ink for shadow."""
    green = np.where(seen, np.clip((1.02 - tone) * 1.75 * tint, 0, 1), tint)
    ink = np.where(seen, np.clip((0.44 - tone) / 0.44, 0, 1) ** 1.15, 0)
    plate = lambda cover, a, dots: (screen(cover, pitch, np.radians(a)) * dots + cover * (1 - dots))[..., None]
    g, k = plate(green, 15, np.where(seen, 0.55, 0.0)), plate(ink, 45, 0.62)
    out = PAPER * (1 - g) + GREEN * g
    out = out * (1 - k) + INK * k
    out += np.random.default_rng(5).normal(0, 1.6, tone.shape)[..., None]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def lines(view):
    """The next house as CAD draws it: the edges you can see, in picture units."""
    n = NEXT
    walls, band, roof = house(**n)
    p = lambda s, *pts: [[round(float(a), 1) for a in view.project(s.world(np.array(q, float)))] for q in pts]
    w, h, d = n["w"] / 2, n["h"], n["d"] / 2
    W, D, r = w + 0.25, d + 0.25, n["w"] * 0.40
    b = h + 0.34
    arc = [(0.95 * np.cos(a), 2.0 + 0.95 * np.sin(a), -d) for a in np.linspace(np.pi, 0, 15)]
    ring = [(r * 0.30 * np.cos(a), b + r * 0.36 + r * 0.30 * np.sin(a), -D) for a in np.linspace(0.75, 2 * np.pi - 0.75, 21)]
    shut = lambda q: q + [q[0]]
    side = -1  # the lit side faces the middle of the picture
    return {
        "front": shut(p(walls, (-w, 0, -d), (w, 0, -d), (w, h, -d), (-w, h, -d))),
        "side": p(walls, (side * w, 0, -d), (side * w, 0, d), (side * w, h, d)),
        "band": shut(p(band, (-W, h, -D), (W, h, -D), (W, b, -D), (-W, b, -D))),
        "roof": shut(p(roof, (-W, b, -D), (W, b, -D), (0, b + r, -D))),
        "slope": p(roof, (0, b + r, -D), (0, b + r, D), (side * W, b, D), (side * W, b, -D)),
        "door": p(walls, (-0.95, 0, -d), *arc, (0.95, 0, -d)),
        "eye": p(roof, *ring),
    }


VIEWS = {"wide": (2400, 1400, 0.628, 1400, 0.5), "tall": (1000, 1780, 0.675, 1120, 0.06)}


def picture(job):
    name, built, k = job
    w, h, horizon, focal, centre = VIEWS[name]
    scale = k * 1.5  # drawn larger, then scaled down for clean edges
    solids = [s for a in STREET + [NEXT] * built for s in house(**a)] + trees()
    tone, tint, seen = render(View(int(w * scale), int(h * scale), horizon, focal * scale, centre), solids)
    shrink = lambda a: np.array(Image.fromarray(a.astype(np.float32)).resize((int(w * k), int(h * k)), Image.LANCZOS))
    done = printed(np.clip(shrink(tone), 0, 1), np.clip(shrink(tint), 0, 1.3), shrink(seen) > 0.5, 5.2 * k)
    return done


def main():
    draft = sys.argv[sys.argv.index("--draft") + 1] if "--draft" in sys.argv else None
    out, k, facts = Path(draft) if draft else ROOT / "public", 0.5 if draft else 1.0, {}
    out.mkdir(parents=True, exist_ok=True)
    jobs = [(name, built, k) for name in VIEWS for built in (0, 1)]
    with Pool(4) as pool:
        done = dict(zip([j[:2] for j in jobs], pool.map(picture, jobs)))
    for name, (w, h, horizon, focal, centre) in VIEWS.items():
        empty, built = done[name, 0], done[name, 1]
        # Only the part that changes when the house is there: the house and its shadow.
        box = ImageChops.difference(empty, built).convert("L").point(lambda v: 255 * (v > 6)).getbbox()
        empty.save(out / f"street-{name}.webp", quality=68, method=6)
        built.crop(box).save(out / f"street-{name}-next.webp", quality=68, method=6)
        view, spot = View(w, h, horizon, focal, centre), (NEXT["x"] - 5.6, 0.0, NEXT["z"] - 4.6)
        facts[name] = {"width": w, "height": h, "next": [round(v / k) for v in (box[0], box[1], box[2] - box[0], box[3] - box[1])], "lines": lines(view),
                       "foot": [round(float(v), 1) for v in view.project(spot)], "metre": round(focal / spot[2], 2)}
    (out if draft else ROOT / "src/components").joinpath("street.json").write_text(json.dumps(facts, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
