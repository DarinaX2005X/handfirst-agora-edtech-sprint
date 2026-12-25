"""Small building kit for Blender: faces with materials and world-scaled texture coordinates."""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector


class Mat:
    """A surface by name. `size` is how many metres one repeat of its texture covers."""

    def __init__(self, name, color=(0.6, 0.6, 0.6), rough=0.8, metal=0.0, size=1.0, emit=None, alpha=1.0, image=None):
        self.name, self.color, self.rough, self.metal = name, color, rough, metal
        self.size, self.emit, self.alpha, self.image = size, emit, alpha, image


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


class Build:
    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.keep = self.bm.faces.layers.int.new("keep_uv")
        self.mats = []
        self.at = Matrix.Identity(4)

    def slot(self, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        return self.mats.index(mat)

    def face(self, pts, mat, uvs=None, smooth=False):
        vs = [self.bm.verts.new(self.at @ Vector(p)) for p in pts]
        f = self.bm.faces.new(vs)
        f.material_index = self.slot(mat)
        f.smooth = smooth
        if uvs:
            f[self.keep] = 1
            for loop, uv in zip(f.loops, uvs):
                loop[self.uv].uv = uv
        else:
            f.normal_update()
            local = self.at.inverted()
            n = (local.to_3x3() @ f.normal).normalized()
            ax = max(range(3), key=lambda i: abs(n[i]))
            for loop, p in zip(f.loops, pts):
                p = Vector(p)
                u, v = ((p.y, p.z) if ax == 0 else (p.x, p.z) if ax == 1 else (p.x, p.y))
                loop[self.uv].uv = (u / mat.size, v / mat.size)
        return f

    def box(self, x0, x1, y0, y1, z0, z1, mat, skip="", top=None):
        a, b, c, d = (x0, y0), (x1, y0), (x1, y1), (x0, y1)
        lo, hi = [(*p, z0) for p in (a, b, c, d)], [(*p, z1) for p in (a, b, c, d)]
        if "s" not in skip: self.face([lo[0], lo[1], hi[1], hi[0]], mat)  # towards -Y
        if "e" not in skip: self.face([lo[1], lo[2], hi[2], hi[1]], mat)
        if "n" not in skip: self.face([lo[2], lo[3], hi[3], hi[2]], mat)
        if "w" not in skip: self.face([lo[3], lo[0], hi[0], hi[3]], mat)
        if "t" not in skip: self.face([hi[0], hi[1], hi[2], hi[3]], top or mat)
        if "b" not in skip: self.face([lo[3], lo[2], lo[1], lo[0]], mat)

    def wall(self, x0, x1, z0, z1, y, holes, mat, reveal=0.18, inner=None):
        """A wall in the XZ plane that looks towards -Y, with rectangular holes and their reveals."""
        xs = sorted({x0, x1, *[h[0] for h in holes], *[h[1] for h in holes]})
        zs = sorted({z0, z1, *[h[2] for h in holes], *[h[3] for h in holes]})
        for i in range(len(xs) - 1):
            for j in range(len(zs) - 1):
                cx, cz = (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2
                if any(h[0] < cx < h[1] and h[2] < cz < h[3] for h in holes):
                    continue
                self.face([(xs[i], y, zs[j]), (xs[i + 1], y, zs[j]), (xs[i + 1], y, zs[j + 1]), (xs[i], y, zs[j + 1])], mat)
        m = inner or mat
        for a, b, c, d in [h[:4] for h in holes]:
            r = y + reveal
            self.face([(a, y, c), (a, y, d), (a, r, d), (a, r, c)], m)
            self.face([(b, r, c), (b, r, d), (b, y, d), (b, y, c)], m)
            self.face([(a, r, d), (a, y, d), (b, y, d), (b, r, d)], m)
            self.face([(a, y, c), (a, r, c), (b, r, c), (b, y, c)], m)

    def tube(self, pts, r, mat, seg=6, smooth=True):
        pts = [Vector(p) for p in pts]
        rings, length = [], 0.0
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            up = Vector((0, 0, 1)) if abs(d.z) < 0.95 else Vector((1, 0, 0))
            u = d.cross(up).normalized(); v = u.cross(d)
            if i: length += (p - pts[i - 1]).length
            rings.append(([p + (u * math.cos(t) + v * math.sin(t)) * r for t in [k / seg * math.tau for k in range(seg)]], length))
        for (ra, la), (rb, lb) in zip(rings, rings[1:]):
            for k in range(seg):
                n = (k + 1) % seg
                s = math.tau * r / mat.size
                self.face([ra[n], ra[k], rb[k], rb[n]], mat,
                          [((k + 1) / seg * s, la / mat.size), (k / seg * s, la / mat.size), (k / seg * s, lb / mat.size), ((k + 1) / seg * s, lb / mat.size)], smooth)

    def cyl(self, x, y, z0, z1, r, mat, seg=16, r1=None, cap=True):
        r1 = r if r1 is None else r1
        c = [(math.cos(k / seg * math.tau), math.sin(k / seg * math.tau)) for k in range(seg)]
        for k in range(seg):
            a, b = c[k], c[(k + 1) % seg]
            s = math.tau * r / mat.size
            self.face([(x + a[0] * r, y + a[1] * r, z0), (x + b[0] * r, y + b[1] * r, z0), (x + b[0] * r1, y + b[1] * r1, z1), (x + a[0] * r1, y + a[1] * r1, z1)], mat,
                      [(k / seg * s, z0 / mat.size), ((k + 1) / seg * s, z0 / mat.size), ((k + 1) / seg * s, z1 / mat.size), (k / seg * s, z1 / mat.size)], True)
        if cap:
            self.face([(x + a[0] * r1, y + a[1] * r1, z1) for a in c], mat)
            self.face([(x + a[0] * r, y + a[1] * r, z0) for a in reversed(c)], mat)

    def finish(self, collection=None, weld=True):
        if weld:
            bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=0.0004)
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(material(m))
        ob = bpy.data.objects.new(self.name, me)
        (collection or bpy.context.scene.collection).objects.link(ob)
        return ob


_made = {}
TEXTURES = {}


def material(m):
    """Blender material for a surface. Real textures come from TEXTURES[name] = {albedo, normal, rough}."""
    if m.name in _made:
        return _made[m.name]
    mat = bpy.data.materials.new(m.name)
    mat.use_nodes = True
    nt = mat.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*m.color, 1)
    p.inputs["Roughness"].default_value = m.rough
    p.inputs["Metallic"].default_value = m.metal
    if m.emit:
        p.inputs["Emission Color"].default_value = (*m.color, 1)
        p.inputs["Emission Strength"].default_value = m.emit
    if m.alpha < 1:
        p.inputs["Alpha"].default_value = m.alpha
    path = m.image or (TEXTURES.get(m.name) or {}).get("albedo")
    if path:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(str(path), check_existing=True)
        if m.image:
            nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
            if m.emit:
                nt.links.new(t.outputs["Color"], p.inputs["Emission Color"])
        else:
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 1
            nt.links.new(t.outputs["Color"], mix.inputs["A"])
            mix.inputs["B"].default_value = (*m.color, 1)
            nt.links.new(mix.outputs["Result"], p.inputs["Base Color"])
    _made[m.name] = mat
    return mat


def catenary(a, b, sag, n=14):
    a, b = Vector(a), Vector(b)
    return [a.lerp(b, t) - Vector((0, 0, sag * 4 * t * (1 - t))) for t in [i / n for i in range(n + 1)]]


def pick(rng, items):
    total = sum(w for _, w in items)
    r = rng.random() * total
    for v, w in items:
        r -= w
        if r <= 0:
            return v
    return items[-1][0]
