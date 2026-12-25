"""A coffee corner in Ho Chi Minh City. X runs along the street, Y across it, Z up, metres."""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).parent))
from kit import Build, Mat, catenary, pick, srgb  # noqa: E402

rng = random.Random(115)
SIGNS = Path(bpy.path.abspath("//")) if False else Path(__file__).parents[3] / "work" / "look" / "signs"


def paint(name, color, size=2.4, rough=0.86):
    return Mat(name, srgb(color), rough, size=size)


# walls of the houses, painted more than once
PLASTER = [paint("plaster-ochre", "#dcab54"), paint("plaster-cream", "#e6d7b4"), paint("plaster-green", "#8fae90"), paint("plaster-blue", "#7fa9b3"),
           paint("plaster-rose", "#d39a86"), paint("plaster-white", "#dedad0"), paint("plaster-teal", "#3f7d79"), paint("plaster-grey", "#aaa79d")]
CONCRETE = Mat("concrete", srgb("#9b978d"), 0.9, size=2.0)
PAVING = Mat("paving", srgb("#b5a08c"), 0.82, size=1.6)
KERB = Mat("kerb", srgb("#a9a59b"), 0.85, size=1.5)
ASPHALT = Mat("asphalt", srgb("#5a5856"), 0.9, size=3.0)
FLOOR = Mat("cement-tile", srgb("#b9b39c"), 0.35, size=0.8)
WOOD = Mat("wood", srgb("#7a5233"), 0.6, size=1.2)
SHUTTER = [Mat("shutter-green", srgb("#2f6a58"), 0.6, size=1.0), Mat("shutter-blue", srgb("#3c6f8c"), 0.6, size=1.0), Mat("shutter-brown", srgb("#6b4429"), 0.6, size=1.0), Mat("shutter-white", srgb("#d9d5c8"), 0.6, size=1.0)]
IRON = Mat("iron", srgb("#2d2f31"), 0.55, 0.6)
IRON_WHITE = Mat("iron-white", srgb("#d8d6cd"), 0.5, 0.1)
STEEL = Mat("steel", srgb("#b9bcbd"), 0.32, 1.0)
GATE = Mat("rolling-gate", srgb("#9fa5a6"), 0.5, 0.6, size=1.0)
CORRUGATED = Mat("corrugated", srgb("#8d8f8c"), 0.6, 0.5, size=1.0)
GLASS = Mat("glass", srgb("#27343a"), 0.08)
DARK = Mat("dark-room", srgb("#1b1815"), 0.95)
PLASTIC = Mat("ac-plastic", srgb("#d5d2c6"), 0.55)
CABLE = Mat("cable", srgb("#161514"), 0.6)
CLAY = Mat("clay", srgb("#a4573a"), 0.85)
SOIL = Mat("soil", srgb("#3a2a1d"), 0.95)
AWNING = Mat("awning", srgb("#c9513a"), 0.85, size=1.2)
AWNING_B = Mat("awning-green", srgb("#2f6f63"), 0.85, size=1.2)
AWNING_W = Mat("awning-cream", srgb("#e9dcc0"), 0.85, size=1.2)
LAMP = Mat("lamp", srgb("#ffd9a0"), 0.5, emit=14)
TEAL_WALL = Mat("cafe-wall", srgb("#2c6f69"), 0.7, size=2.4)


def sign(name, rough=0.5):
    return Mat(f"sign-{name}", (1, 1, 1), rough, image=SIGNS / f"{name}.png")


def panel(b, x0, x1, z0, z1, y, mat, depth=0.08):
    b.box(x0, x1, y, y + depth, z0, z1, IRON, skip="s")
    b.face([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], mat, [(0, 0), (1, 0), (1, 1), (0, 1)])


def shutters(b, x0, x1, z0, z1, y, mat, open_by=0.0, slats=True):
    """Two louvred wings, hinged at the sides of the opening."""
    w = (x1 - x0) / 2
    for side in (0, 1):
        hinge = x0 if side == 0 else x1
        ang = -open_by if side == 0 else open_by
        old = b.at.copy()
        b.at = old @ Matrix.Translation((hinge, y, 0)) @ Matrix.Rotation(ang, 4, "Z") @ (Matrix.Identity(4) if side == 0 else Matrix.Translation((-w, 0, 0)))
        f = 0.055
        b.box(0, f, -0.02, 0.02, z0, z1, mat); b.box(w - f, w, -0.02, 0.02, z0, z1, mat)
        mid = (z0 + z1) / 2
        for z in (z0, mid - f / 2, z1 - f): b.box(f, w - f, -0.02, 0.02, z, z + f, mat, skip="ew")
        if slats:
            for lo, hi in ((z0 + f, mid - f / 2), (mid + f / 2, z1 - f)):
                n = max(3, int((hi - lo) / 0.075))
                for i in range(n):
                    z = lo + (i + 0.5) / n * (hi - lo)
                    b.face([(f, -0.016, z - 0.03), (w - f, -0.016, z - 0.03), (w - f, 0.016, z + 0.03), (f, 0.016, z + 0.03)], mat)
        else:
            b.box(f, w - f, -0.008, 0.008, z0 + f, z1 - f, mat, skip="ewtb")
        b.at = old


def railing(b, x0, x1, y, z, h, kind, mat, y_back=None):
    runs = [((x0, y), (x1, y))]
    if y_back is not None:
        runs += [((x0, y_back), (x0, y)), ((x1, y), (x1, y_back))]
    for (ax, ay), (bx, by) in runs:
        L = math.hypot(bx - ax, by - ay)
        at = lambda t, zz: (ax + (bx - ax) * t, ay + (by - ay) * t, zz)  # noqa: E731
        b.tube([at(0, z + h), at(1, z + h)], 0.022, mat, 6)
        b.tube([at(0, z + 0.08), at(1, z + 0.08)], 0.012, mat, 4)
        n = max(2, round(L / (0.115 if kind != "rings" else 0.3)))
        for i in range(n + 1):
            t = i / n
            b.tube([at(t, z + 0.02), at(t, z + h)], 0.008, mat, 4)
            if kind == "rings" and i < n:
                c = (i + 0.5) / n
                r = 0.12
                b.tube([(lambda p: (p[0], p[1], p[2]))(at(c + math.cos(a) * r / L, z + h * 0.52 + math.sin(a) * r)) for a in [k / 12 * math.tau for k in range(13)]], 0.007, mat, 4)
            if kind == "waves" and i < n and i % 2 == 0:
                b.tube([at((i + s) / n, z + h * (0.3 + 0.18 * math.sin(s * math.pi))) for s in (0, 0.5, 1, 1.5, 2) if i + s <= n], 0.007, mat, 4)


def ac_box(b, x, y, z):
    b.box(x, x + 0.8, y - 0.3, y, z, z + 0.55, PLASTIC)
    b.face([(x + 0.06, y - 0.302, z + 0.05), (x + 0.54, y - 0.302, z + 0.05), (x + 0.54, y - 0.302, z + 0.5), (x + 0.06, y - 0.302, z + 0.5)], IRON)
    for i in range(1, 5):
        b.tube([(x + 0.3 + math.cos(a) * i * 0.045, y - 0.31, z + 0.275 + math.sin(a) * i * 0.045) for a in [k / 14 * math.tau for k in range(15)]], 0.004, PLASTIC, 3)
    b.box(x + 0.05, x + 0.1, y - 0.3, y, z - 0.05, z, IRON); b.box(x + 0.7, x + 0.75, y - 0.3, y, z - 0.05, z, IRON)
    b.tube([(x + 0.8, y - 0.1, z + 0.2), (x + 0.9, y - 0.05, z + 0.15), (x + 0.92, y - 0.03, z - 0.8), (x + 0.92, y - 0.03, z - 2.2)], 0.018, PLASTIC, 5)


def breeze_blocks(b, x0, x1, z0, z1, y, mat, cell=0.2, depth=0.12):
    nx, nz = max(1, round((x1 - x0) / cell)), max(1, round((z1 - z0) / cell))
    cx, cz = (x1 - x0) / nx, (z1 - z0) / nz
    t = 0.022
    for i in range(nx + 1):
        x = x0 + i * cx
        b.box(x - t / 2, x + t / 2, y, y + depth, z0, z1, mat, skip="tb")
    for j in range(nz + 1):
        z = z0 + j * cz
        b.box(x0, x1, y, y + depth, z - t / 2, z + t / 2, mat, skip="ew")
    for i in range(nx):
        for j in range(nz):
            c = (x0 + (i + 0.5) * cx, z0 + (j + 0.5) * cz)
            r = min(cx, cz) * 0.36
            ring = [(c[0] + math.cos(a) * r, c[1] + math.sin(a) * r) for a in [k / 8 * math.tau + math.pi / 8 for k in range(8)]]
            for k in range(8):
                p, q = ring[k], ring[(k + 1) % 8]
                b.face([(p[0], y + 0.01, p[1]), (q[0], y + 0.01, q[1]), (q[0], y + depth, q[1]), (p[0], y + depth, p[1])], mat)
            for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                corner = (c[0] + sx * cx / 2, c[1] + sz * cz / 2)
                a = math.atan2(sz, sx)
                p = (c[0] + math.cos(a - math.pi / 8) * r, c[1] + math.sin(a - math.pi / 8) * r)
                q = (c[0] + math.cos(a + math.pi / 8) * r, c[1] + math.sin(a + math.pi / 8) * r)
                b.face([(corner[0], y + 0.02, corner[1]), (q[0], y + 0.02, q[1]), (p[0], y + 0.02, p[1])], mat)


def house(name, w, floors, look, ground, wall, trim, shut, detail=1.0, depth=9.0, sign_name=None, seed=0):
    """A narrow shophouse that looks towards -Y, its left lower corner at the origin."""
    r = random.Random(seed)
    b = Build(name)
    g, h = 3.9, 3.3
    top = g + floors * h
    # sides, back and roof
    b.box(0, w, 0.001, depth, 0, top, wall, skip="s", top=CONCRETE)
    # ground floor
    door = (0.25, w - 0.25, 0.0, 2.95)
    b.wall(0, w, 0, g, 0, [door], wall, 0.35)
    if ground == "gate":
        n = 40
        for i in range(n):
            z = i / n * 2.95
            b.face([(0.25, 0.3, z), (w - 0.25, 0.3, z), (w - 0.25, 0.27, z + 2.95 / n / 2), (0.25, 0.27, z + 2.95 / n / 2)], GATE)
            b.face([(0.25, 0.27, z + 2.95 / n / 2), (w - 0.25, 0.27, z + 2.95 / n / 2), (w - 0.25, 0.3, z + 2.95 / n), (0.25, 0.3, z + 2.95 / n)], GATE)
    elif ground in ("shop", "cafe"):
        d = 4.6
        in_wall = TEAL_WALL if ground == "cafe" else wall
        b.face([(0.25, 0.35, 0.02), (w - 0.25, 0.35, 0.02), (w - 0.25, d, 0.02), (0.25, d, 0.02)], FLOOR)
        b.face([(w - 0.25, d, 2.95), (w - 0.25, 0.35, 2.95), (0.25, 0.35, 2.95), (0.25, d, 2.95)], CONCRETE)
        b.face([(0.25, d, 0), (w - 0.25, d, 0), (w - 0.25, d, 2.95), (0.25, d, 2.95)], in_wall)
        b.face([(0.25, 0.35, 0), (0.25, d, 0), (0.25, d, 2.95), (0.25, 0.35, 2.95)], in_wall)
        b.face([(w - 0.25, d, 0), (w - 0.25, 0.35, 0), (w - 0.25, 0.35, 2.95), (w - 0.25, d, 2.95)], in_wall)
        for k in range(2):
            y = 1.3 + k * 1.9
            b.box(w * 0.3, w * 0.7, y, y + 0.06, 2.86, 2.9, LAMP)
        if ground == "shop":
            for k in range(4):
                z = 0.5 + k * 0.55
                b.box(0.3, w - 0.3, d - 0.5, d - 0.05, z, z + 0.03, WOOD)
                x = 0.4
                while x < w - 0.6:
                    ww = r.uniform(0.12, 0.34)
                    b.box(x, x + ww * 0.9, d - 0.45, d - 0.15, z + 0.03, z + 0.03 + r.uniform(0.16, 0.42), r.choice(PLASTER + SHUTTER + [AWNING]), skip="nb")
                    x += ww
            b.box(0.5, w * 0.62, 0.9, 1.5, 0, 0.95, WOOD, top=STEEL)
    elif ground == "door":
        b.box(0.25, w - 0.25, 0.3, 0.34, 0, 2.95, wall, skip="nb")
        b.box(0.25, w - 0.25, 0.24, 0.3, 2.2, 2.27, trim)
        shutters(b, w * 0.18, w * 0.18 + 1.5, 0.02, 2.2, 0.26, shut, 0.0)
        b.box(w * 0.18 + 1.75, w - 0.5, 0.2, 0.3, 1.0, 2.1, GLASS); railing(b, w * 0.18 + 1.75, w - 0.5, 0.16, 1.0, 1.1, "bars", IRON_WHITE)
    b.box(-0.02, w + 0.02, -0.12, 0.0, 3.05, 3.17, trim, skip="n")
    if sign_name:
        panel(b, 0.1, w - 0.1, 3.2, 3.2 + min(0.8, (w - 0.2) / 5.2), -0.16, sign(sign_name))
    # upper floors
    for k in range(floors):
        z = g + k * h
        b.box(-0.03, w + 0.03, -0.1, 0.02, z - 0.1, z + 0.08, trim, skip="n")
        style = look if r.random() < 0.8 else r.choice(["balcony", "windows", "blocks", "fins"])
        if style == "balcony":
            dep = r.uniform(0.8, 1.15)
            a, c = w * 0.5 - 0.72, w * 0.5 + 0.72
            holes = [(a, c, z + 0.1, z + 2.4)]
            if w > 4.1: holes += [(0.35, a - 0.3, z + 1.0, z + 2.35), (c + 0.3, w - 0.35, z + 1.0, z + 2.35)]
            b.wall(0, w, z, z + h, 0, holes, wall)
            for hx in holes:
                b.box(hx[0], hx[1], 0.18, 0.2, hx[2], hx[3], GLASS if r.random() < 0.6 else DARK, skip="newtb")
                if detail > 0.5 or r.random() < 0.5: shutters(b, hx[0] + 0.02, hx[1] - 0.02, hx[2] + 0.02, hx[3] - 0.02, 0.02, shut, r.choice([0, 0.25, 1.9, 2.4]), detail > 0.5)
                b.box(hx[0] - 0.08, hx[1] + 0.08, -0.05, 0, hx[3], hx[3] + 0.1, trim, skip="n")
            b.box(0.05, w - 0.05, -dep, 0, z - 0.06, z + 0.06, CONCRETE)
            railing(b, 0.12, w - 0.12, -dep + 0.06, z + 0.06, 0.95, r.choice(["bars", "rings", "waves"]), r.choice([IRON, IRON_WHITE, IRON]), -0.02)
            if r.random() < 0.5: ac_box(b, r.uniform(0.2, w - 1.1), -0.01, z + 2.5)
        elif style == "windows":
            n = 2 if w < 4.6 else 3
            sp = w / n
            holes = [(i * sp + sp * 0.18, i * sp + sp * 0.82, z + 0.95, z + 2.45) for i in range(n)]
            b.wall(0, w, z, z + h, 0, holes, wall)
            for hx in holes:
                b.box(hx[0], hx[1], 0.16, 0.18, hx[2], hx[3], GLASS, skip="newtb")
                shutters(b, hx[0] + 0.02, hx[1] - 0.02, hx[2] + 0.02, hx[3] - 0.02, 0.02, shut, r.choice([0, 0, 1.2, 2.2, 2.6]), detail > 0.5)
                b.box(hx[0] - 0.1, hx[1] + 0.1, -0.1, 0.02, hx[2] - 0.09, hx[2], trim, skip="n")
                b.box(hx[0] - 0.14, hx[1] + 0.14, -0.28, 0.02, hx[3] + 0.08, hx[3] + 0.14, trim, skip="n")
            if r.random() < 0.7: ac_box(b, r.uniform(0.2, w - 1.1), -0.01, z + 0.2)
        elif style == "blocks":
            hole = (0.4, w - 0.4, z + 0.5, z + 2.6)
            b.wall(0, w, z, z + h, 0, [hole], wall, 0.3)
            split = r.uniform(0.35, 0.65) * (hole[1] - hole[0]) + hole[0]
            if detail > 0.4: breeze_blocks(b, hole[0], split, hole[2], hole[3], 0.08, trim)
            else: b.box(hole[0], split, 0.08, 0.2, hole[2], hole[3], trim, skip="nb")
            b.face([(hole[0], 0.32, hole[2]), (hole[1], 0.32, hole[2]), (hole[1], 0.32, hole[3]), (hole[0], 0.32, hole[3])], DARK)
            b.box(split + 0.05, hole[1] - 0.02, 0.2, 0.22, hole[2], hole[3], GLASS, skip="n")
            b.box(split + 0.03, split + 0.09, 0.12, 0.24, hole[2], hole[3], trim)
        else:
            hole = (0.2, w - 0.2, z + 0.75, z + 2.75)
            b.wall(0, w, z, z + h, 0, [hole], wall, 0.7)
            b.face([(hole[0], 0.7, hole[2]), (hole[1], 0.7, hole[2]), (hole[1], 0.7, hole[3]), (hole[0], 0.7, hole[3])], GLASS)
            n = round((hole[1] - hole[0]) / 0.42)
            for i in range(n + 1):
                x = hole[0] + i / n * (hole[1] - hole[0])
                b.box(x - 0.03, x + 0.03, -0.32, 0.12, hole[2] - 0.12, hole[3] + 0.12, trim)
            b.box(0.02, w - 0.02, -0.36, 0.02, hole[3] + 0.12, hole[3] + 0.22, trim); b.box(0.02, w - 0.02, -0.36, 0.02, hole[2] - 0.24, hole[2] - 0.12, trim)
    # roof
    b.box(-0.06, w + 0.06, -0.16, 0.14, top - 0.08, top + 0.1, trim)
    b.box(0, w, 0, 0.14, top, top + 0.85, wall); b.box(-0.04, w + 0.04, -0.05, 0.19, top + 0.85, top + 0.94, trim)
    if r.random() < 0.7:
        x, y = r.uniform(0.8, w - 0.8), r.uniform(1.5, 3)
        for k in range(4): b.tube([(x + math.cos(k * 1.57 + 0.78) * 0.45, y + math.sin(k * 1.57 + 0.78) * 0.45, top), (x + math.cos(k * 1.57 + 0.78) * 0.45, y + math.sin(k * 1.57 + 0.78) * 0.45, top + 1.3)], 0.03, IRON, 4)
        b.cyl(x, y, top + 1.3, top + 2.7, 0.6, STEEL, 20); b.cyl(x, y, top + 2.7, top + 2.95, 0.6, STEEL, 20, 0.15)
    if r.random() < 0.6:
        y0, y1 = 1.0, depth
        n = int(w / 0.08)
        for i in range(n):
            xa, xb = i / n * w, (i + 1) / n * w
            za, zb = 0.02 * (i % 2), 0.02 * ((i + 1) % 2)
            b.face([(xa, y0, top + 2.3 + za), (xb, y0, top + 2.3 + zb), (xb, y1, top + 2.9 + zb), (xa, y1, top + 2.9 + za)], CORRUGATED)
        for x in (0.1, w - 0.1): b.tube([(x, y0 + 0.1, top), (x, y0 + 0.1, top + 2.3)], 0.03, IRON, 4)
    return b.finish()


def awning(b, x0, x1, y0, y1, z0, z1, a, c, stripe=0.36):
    """Cloth from the wall (y0, z0) out to the edge (y1, z1) with a hanging border."""
    n = max(2, round((x1 - x0) / stripe))
    rows = 6
    for i in range(n):
        m = a if i % 2 == 0 else c
        xa, xb = x0 + i / n * (x1 - x0), x0 + (i + 1) / n * (x1 - x0)
        for j in range(rows):
            t, u = j / rows, (j + 1) / rows
            sag = lambda q: -0.07 * 4 * q * (1 - q)  # noqa: E731
            p = lambda x, q: (x, y0 + (y1 - y0) * q, z0 + (z1 - z0) * q + sag(q))  # noqa: E731
            b.face([p(xb, t), p(xa, t), p(xa, u), p(xb, u)], m, smooth=True)
            b.face([p(xa, t), p(xb, t), p(xb, u), p(xa, u)], m, smooth=True)
        d = 0.24
        mid = (xa + xb) / 2
        for flip in (1, -1):
            pts = [(xa, y1, z1), (xb, y1, z1), (xb, y1, z1 - d * 0.72), (mid, y1, z1 - d), (xa, y1, z1 - d * 0.72)]
            b.face(pts[::flip], m)
    b.tube([(x0, y1, z1), (x1, y1, z1)], 0.022, IRON, 6)
    for x in (x0 + 0.05, (x0 + x1) / 2, x1 - 0.05):
        b.tube([(x, y0, z0 - 0.55), (x, y1, z1)], 0.016, IRON, 5)


def ground():
    b = Build("ground")
    L, R = -46, 74
    ax, bx = 13.5, 20.5  # the side street
    for y0, y1 in ((-5.3, -0.28), (9.28, 12.4)):
        for x0, x1 in ((L, ax), (bx, R)):
            step = 2.0
            x = x0
            while x < x1 - 1e-6:
                n = min(x + step, x1)
                b.face([(x, y0, 0.0), (n, y0, 0.0), (n, y1, 0.0), (x, y1, 0.0)], PAVING)
                x = n
    for y0, y1, s in ((-0.28, 0.0, 1), (9.0, 9.28, -1)):
        for x0, x1 in ((L, ax), (bx, R)):
            x = x0
            while x < x1 - 1e-6:
                n = min(x + 1.0, x1)
                e = 0.012
                b.box(x + e, n - e, y0, y1, -0.16, 0.012, KERB, skip="b")
                x = n
    for x0, x1 in ((L, ax), (ax, bx), (bx, R)):
        step = 3.0
        x = x0
        while x < x1 - 1e-6:
            n = min(x + step, x1)
            for y in range(3):
                b.face([(x, y * 3.0, -0.14), (n, y * 3.0, -0.14), (n, y * 3.0 + 3.0, -0.14), (x, y * 3.0 + 3.0, -0.14)], ASPHALT)
            x = n
    for y0, y1 in ((-40, 0), (9, 46)):
        b.face([(ax, y0, -0.14), (bx, y0, -0.14), (bx, y1, -0.14), (ax, y1, -0.14)], ASPHALT)
        for x0, x1 in ((ax, ax + 0.28), (bx - 0.28, bx)):
            b.box(x0, x1, max(y0, -40) if y1 == 0 else 12.4, -5.3 if y1 == 0 else y1, -0.16, 0.012, KERB, skip="b")
    white = Mat("road-paint", srgb("#d8d3c4"), 0.8)
    x = L
    while x < R:
        if not (ax - 2 < x < bx): b.box(x, x + 2.2, 4.44, 4.56, -0.139, -0.136, white, skip="sewnb")
        x += 5.0
    for i in range(9):  # crossing before the corner
        b.box(10.2, 13.0, 0.35 + i * 0.98, 0.35 + i * 0.98 + 0.5, -0.139, -0.136, white, skip="sewnb")
    return b.finish()


def cafe():
    """The open room, the counter and what stands on it."""
    b = Build("cafe-room")
    y = -5.3
    # counter across the back left
    b.box(-4.6, -1.6, y - 3.6, y - 3.0, 0, 1.02, WOOD); b.box(-4.7, -1.5, y - 3.7, y - 2.9, 1.02, 1.07, STEEL)
    for i in range(8): b.box(-4.55 + i * 0.37, -4.55 + i * 0.37 + 0.33, y - 2.995, y - 2.98, 0.08, 0.95, AWNING_W)
    for k in range(3):
        z = 1.35 + k * 0.42
        b.box(-4.5, -1.7, y - 4.5, y - 4.25, z, z + 0.035, WOOD)
        for i in range(13):
            x = -4.4 + i * 0.21
            hgt = rng.uniform(0.12, 0.3)
            b.cyl(x, y - 4.37, z + 0.035, z + 0.035 + hgt, 0.045, rng.choice([GLASS, CLAY, STEEL, AWNING, AWNING_W, SHUTTER[0]]), 10)
    m = sign("menu")
    b.box(-0.9, 0.3, y - 4.56, y - 4.52, 1.0, 2.8, WOOD)
    b.face([(-0.85, y - 4.515, 1.05), (0.25, y - 4.515, 1.05), (0.25, y - 4.515, 2.75), (-0.85, y - 4.515, 2.75)][::-1], m, [(1, 0), (0, 0), (0, 1), (1, 1)][::-1])
    return b.finish()


def poles_and_cables():
    b = Build("cables")
    r = random.Random(7)
    poles = [(-22.0, -0.75), (8.6, -0.75), (24.0, -0.75), (52, -0.75)]
    for x, y in poles:
        for s in range(6):
            b.cyl(x, y, s * 1.5, s * 1.5 + 1.5, 0.17 - s * 0.012, CONCRETE, 12, 0.17 - (s + 1) * 0.012, cap=False)
        for z in (6.2, 7.0, 8.4): b.box(x - 0.05, x + 0.05, y - 0.7, y + 0.7, z, z + 0.09, IRON)
        for k in range(5):
            rad = r.uniform(0.16, 0.34)
            c = (x + 0.2, y + r.uniform(-0.35, 0.35), r.uniform(5.2, 6.3))
            b.tube([(c[0] + 0.02 * k, c[1] + math.cos(a) * rad, c[2] + math.sin(a) * rad) for a in [i / 14 * math.tau * 1.0 for i in range(15)]], 0.012, CABLE, 4)
        b.box(x - 0.2, x + 0.2, y - 0.42, y - 0.2, 4.3, 5.0, PLASTIC)
    for (xa, ya), (xb, yb) in zip(poles, poles[1:]):
        for i in range(26):
            z = r.choice([5.6, 5.8, 6.0, 6.25, 7.05, 8.45]) + r.uniform(-0.12, 0.12)
            b.tube(catenary((xa, ya + r.uniform(-0.6, 0.6), z), (xb, yb + r.uniform(-0.6, 0.6), z + r.uniform(-0.1, 0.1)), r.uniform(0.25, 1.1), 18), r.choice([0.006, 0.008, 0.012, 0.018]), CABLE, 4)
    for i in range(14):
        x, y = poles[1]
        b.tube(catenary((x, y, 6.1 + r.uniform(-0.3, 0.3)), (r.uniform(-2, 24), 12.3, r.uniform(4.5, 8)), r.uniform(0.3, 0.9), 14), 0.007, CABLE, 4)
        if i < 7: b.tube(catenary((x, y, 6.0 + r.uniform(-0.3, 0.3)), (r.uniform(-8, 12), -5.25, r.uniform(3.6, 6)), r.uniform(0.1, 0.4), 10), 0.007, CABLE, 4)
    return b.finish()


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ground()
    # our side of the street, mirrored so that the fronts look towards the road
    def near(ob, x):
        ob.matrix_world = Matrix.Translation((x, -5.3, 0)) @ Matrix.Rotation(math.pi, 4, "Z")
    W, T, S = {m.name[8:]: m for m in PLASTER}, PLASTER[5], SHUTTER
    # x is the right end of each house because it is turned by half a circle
    row = [("n0", 4.4, 3, "windows", "shop", W["rose"], S[3], "tap-hoa", 12.4), ("n1", 4.0, 4, "blocks", "door", W["white"], S[0], None, 8.0), ("cafe", 6.9, 3, "balcony", "cafe", W["ochre"], S[0], "ca-phe", 4.0),
           ("n3", 4.2, 4, "fins", "shop", W["grey"], S[1], "tiem-may", -2.9), ("n4", 4.6, 2, "balcony", "gate", W["blue"], S[3], "photo", -7.1), ("n5", 4.0, 4, "windows", "gate", W["cream"], S[2], None, -11.7), ("n6", 5.0, 3, "balcony", "shop", W["green"], S[2], "bun-bo", -15.7), ("n7", 4.4, 4, "blocks", "gate", W["rose"], S[1], None, -20.7)]
    for i, (n, w, f, look, g, wall, sh, sg, x) in enumerate(row):
        near(house(n, w, f, look, g, wall, T if wall is not T else PLASTER[7], sh, 1.0, 9, sg, 40 + i), x)
    cafe()
    far = [("f0", 4.6, 4, "balcony", "shop", W["cream"], S[0], "com-tam", -20), ("f1", 3.8, 3, "windows", "gate", W["teal"], S[3], None, -15.4), ("f2", 5.2, 4, "fins", "shop", W["white"], S[1], "sua-xe", -11.6), ("f3", 4.0, 5, "balcony", "door", W["ochre"], S[0], None, -6.4),
           ("f4", 4.6, 3, "blocks", "shop", W["blue"], S[3], "hoa-tuoi", -2.4), ("f5", 5.4, 4, "balcony", "shop", W["cream"], S[0], "nha-thuoc", 2.2), ("f6", 5.6, 3, "windows", "shop", W["rose"], S[2], "toc-nam", 7.6),
           ("f7", 5.0, 4, "balcony", "gate", W["green"], S[2], None, 20.8), ("f8", 4.4, 5, "blocks", "shop", W["white"], S[0], "bun-bo", 25.8), ("f9", 5.2, 3, "balcony", "gate", W["ochre"], S[1], None, 30.2), ("f10", 4.2, 4, "windows", "shop", W["grey"], S[3], "photo", 35.4), ("f11", 5.0, 5, "fins", "gate", W["cream"], S[0], None, 39.6), ("f12", 4.6, 3, "balcony", "gate", W["teal"], S[3], None, 44.6), ("f13", 5.0, 4, "blocks", "gate", W["rose"], S[2], None, 49.2), ("f14", 6, 5, "windows", "gate", W["white"], S[0], None, 54.2), ("f15", 6, 3, "balcony", "gate", W["ochre"], S[1], None, 60.2)]
    for i, (n, w, f, look, g, wall, sh, sg, x) in enumerate(far):
        d = 1.0 if -8 < x < 14 else 0.45
        house(n, w, f, look, g, wall, T if wall is not T else PLASTER[7], sh, d, 9, sg, 80 + i).matrix_world = Matrix.Translation((x, 12.4, 0))
    beyond = [("b0", 5.0, 4, "balcony", "shop", W["blue"], S[0], "tap-hoa", 25.6), ("b1", 4.4, 3, "windows", "gate", W["cream"], S[2], None, 30.0), ("b2", 5.0, 5, "fins", "gate", W["white"], S[1], None, 35.0), ("b3", 4.6, 3, "blocks", "gate", W["ochre"], S[3], None, 39.6), ("b4", 5.4, 4, "balcony", "gate", W["rose"], S[0], None, 45.0), ("b5", 5, 4, "windows", "gate", W["green"], S[0], None, 50.0), ("b6", 6, 3, "balcony", "gate", W["cream"], S[0], None, 56.0), ("b7", 6, 5, "windows", "gate", W["grey"], S[0], None, 62.0)]
    for i, (n, w, f, look, g, wall, sh, sg, x) in enumerate(beyond):
        near(house(n, w, f, look, g, wall, T if wall is not T else PLASTER[7], sh, 0.45, 9, sg, 120 + i), x)
    b = Build("awnings")
    awning(b, -2.9, 4.0, -5.42, -2.35, 3.12, 2.62, AWNING_B, AWNING_W)
    awning(b, 8.05, 12.35, -5.42, -3.9, 3.1, 2.75, AWNING, AWNING_W)
    awning(b, 2.3, 7.5, 12.3, 10.8, 3.1, 2.75, AWNING_W, AWNING_B)
    awning(b, -11.5, -6.5, 12.3, 10.7, 3.1, 2.7, AWNING, AWNING_W)
    b.finish()
    poles_and_cables()


def light(sun_angle=(26, 62)):
    """Late sun from the end of the street, a warm sky, some haze."""
    w = bpy.data.worlds.new("sky"); bpy.context.scene.world = w; w.use_nodes = True
    nt = w.node_tree
    sky = nt.nodes.new("ShaderNodeTexSky"); sky.sky_type = "NISHITA"; sky.sun_disc = False
    sky.sun_elevation = math.radians(sun_angle[0]); sky.sun_rotation = math.radians(sun_angle[1]); sky.air_density = 1.4; sky.dust_density = 3.0
    nt.links.new(sky.outputs[0], nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value = 0.32
    s = bpy.data.lights.new("sun", "SUN"); s.energy = 6.5; s.angle = math.radians(1.2); s.color = (1.0, 0.77, 0.52)
    ob = bpy.data.objects.new("sun", s); bpy.context.scene.collection.objects.link(ob)
    # the sun stands over the far end (+X), a little on the far side of the street
    d = Vector((math.cos(math.radians(sun_angle[0])) * 0.93, math.cos(math.radians(sun_angle[0])) * 0.36, math.sin(math.radians(sun_angle[0]))))
    ob.rotation_euler = d.to_track_quat("Z", "Y").to_euler()


def preview(path, eye, target, lens=24, size=(1280, 720), samples=40):
    s = bpy.context.scene
    cam = bpy.data.cameras.new("c"); cam.lens = lens
    ob = bpy.data.objects.new("c", cam); s.collection.objects.link(ob); s.camera = ob
    ob.location = eye; ob.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
    s.render.engine = "CYCLES"; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 5
    s.render.resolution_x, s.render.resolution_y = size; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"
    s.render.threads_mode = "FIXED"; s.render.threads = 9
    s.render.filepath = str(path); bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    build(); light()
    tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons)
    print("TRIANGLES", tris)
    if args:
        out = Path(args[0])
        preview(out / "a.png", (-6.2, -2.6, 1.62), (6, 0.6, 1.9), 22)
        preview(out / "b.png", (1.5, 3.0, 1.62), (0.4, -6, 2.2), 20)
        preview(out / "c.png", (-1, -3.4, 1.62), (4.5, 12, 3.2), 20)
