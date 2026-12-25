"""Two arms from the elbow down with bones, from the open MakeHuman body (CC0), a sleeve added.
blender -b --python hands.py -- <folder with base.obj, default.mhskel, default_weights.mhw, *.target> <out.glb>"""
import json
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector, noise

src, out = Path(sys.argv[sys.argv.index("--") + 1]), sys.argv[sys.argv.index("--") + 2]
SHAPE = {"caucasian-male-young": 0.25, "asian-male-young": 0.35, "asian-female-young": 0.2, "african-female-young": 0.2, "universal-male-young-averagemuscle-averageweight": 0.6, "universal-female-young-averagemuscle-averageweight": 0.4, "universal-male-young-maxmuscle-averageweight": 0.25}

verts, uvs, faces, group = [], [], [], ""
for line in open(src / "base.obj"):
    p = line.split()
    if not p: continue
    if p[0] == "v": verts.append([float(x) for x in p[1:4]])
    elif p[0] == "vt": uvs.append((float(p[1]), float(p[2])))
    elif p[0] == "g": group = p[1]
    elif p[0] == "f" and group == "body": faces.append([tuple(int(i) - 1 for i in c.split("/")[:2]) for c in p[1:]])
for name, k in SHAPE.items():
    for line in open(src / f"{name}.target"):
        p = line.split()
        if len(p) == 4 and p[0][0] != "#":
            v = verts[int(p[0])]
            for i in range(3): v[i] += float(p[i + 1]) * k
S = 0.1  # decimetres to metres
co = lambda i: Vector((verts[i][0] * S, -verts[i][2] * S, verts[i][1] * S))  # noqa: E731
rig = json.load(open(src / "default.mhskel"))
weights = json.load(open(src / "default_weights.mhw"))["weights"]
joint = lambda n: sum((co(i) for i in rig["joints"][n]), Vector()) / len(rig["joints"][n])  # noqa: E731

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

for side in ("R", "L"):
    keep = [b for b in rig["bones"] if b.endswith("." + side) and any(k in b for k in ("lowerarm", "wrist", "metacarpal", "finger"))]
    w = {b: dict((int(i), float(x)) for i, x in weights[b]) for b in keep if b in weights}
    inside = {i for b in w for i, x in w[b].items() if x > 0.35}
    used = [f for f in faces if all(v in inside for v, _ in f)]
    ids = sorted({v for f in used for v, _ in f}); back = {v: k for k, v in enumerate(ids)}
    me = bpy.data.meshes.new(f"skin-{side}")
    me.from_pydata([co(i) for i in ids], [], [[back[v] for v, _ in f] for f in used])
    layer = me.uv_layers.new(name="UVMap")
    for poly, f in zip(me.polygons, used):
        poly.use_smooth = True
        for li, (_, t) in zip(poly.loop_indices, f): layer.data[li].uv = uvs[t]
    skin = bpy.data.objects.new(f"skin-{side}", me); scene.collection.objects.link(skin)
    for b in w:
        g = skin.vertex_groups.new(name=b)
        for i, x in w[b].items():
            if i in back: g.add([back[i]], x, "REPLACE")

    arm = bpy.data.armatures.new(f"bones-{side}"); rigob = bpy.data.objects.new(f"arm-{side}", arm); scene.collection.objects.link(rigob)
    bpy.context.view_layer.objects.active = rigob; bpy.ops.object.mode_set(mode="EDIT")
    for b in keep:
        e = arm.edit_bones.new(b); d = rig["bones"][b]
        e.head, e.tail = joint(d["head"]), joint(d["tail"])
    for b in keep:
        d, e = rig["bones"][b], arm.edit_bones[b]
        if d["parent"] in arm.edit_bones: e.parent = arm.edit_bones[d["parent"]]
        plane = d.get("rotation_plane")
        if plane and "finger" in b:
            a, m, c = (joint(j) for j in rig["planes"][plane])
            n = (m - a).cross(c - m)
            if n.length > 1e-9: e.align_roll(n.normalized().cross((e.tail - e.head).normalized()))
    bpy.ops.object.mode_set(mode="OBJECT")

    # the sleeve is the forearm again, pushed out and folded
    lower = {i for b in (f"lowerarm01.{side}", f"lowerarm02.{side}") for i, x in w.get(b, {}).items() if x > 0.4}
    sl = [f for f in used if all(v in lower for v, _ in f)]
    elbow, wrist = joint(rig["bones"][f"lowerarm01.{side}"]["head"]), joint(rig["bones"][f"wrist.{side}"]["head"])
    axis = (wrist - elbow); L = axis.length; axis.normalize()
    t = lambda p: (p - elbow).dot(axis) / L  # noqa: E731
    seg, rows = 56, 46
    pts, quads = [], []
    ref = Vector((0, 1, 0)).cross(axis).normalized(); ref2 = axis.cross(ref)
    ring_r = {}
    for r in range(rows + 1):
        q = -0.12 + r / rows * 0.80
        near = [co(i) for i in lower if abs(t(co(i)) - max(0.06, min(q, 0.95))) < 0.07]
        centre = elbow + axis * (q * L)
        for s in range(seg):
            a = s / seg * math.tau
            d = ref * math.cos(a) + ref2 * math.sin(a)
            base = max((((p - centre) - axis * (p - centre).dot(axis)).dot(d) for p in near), default=0.04)
            fold = noise.noise(Vector((math.cos(a) * 1.1, math.sin(a) * 1.1, q * 15 + (3 if side == "L" else 0)))) * 0.0065
            fold += noise.noise(Vector((math.cos(a) * 2.4, math.sin(a) * 2.4, q * 31))) * 0.003
            hem = 0.0035 * (math.exp(-((q - 0.655) / 0.012) ** 2) + math.exp(-((q - 0.60) / 0.008) ** 2) * -0.7)
            pts.append(centre + d * (base * 1.03 + 0.0085 + fold * (1 - max(0, (q - 0.6) / 0.09) * 0.75) + hem))
    n0 = len(pts)
    for r in range(rows):
        for s in range(seg):
            a, b = r * seg + s, r * seg + (s + 1) % seg
            quads.append([a, b, b + seg, a + seg])
    # turn the edge inwards so that the cloth has a thickness
    last = rows * seg
    for k, (dr, dl) in enumerate(((-0.0022, 0.0006), (-0.0045, -0.012), (-0.005, -0.05))):
        for s in range(seg):
            a = s / seg * math.tau; d = ref * math.cos(a) + ref2 * math.sin(a)
            pts.append(pts[last + s] + d * dr + axis * dl)
        o = n0 + k * seg; pr = last if k == 0 else o - seg
        for s in range(seg): quads.append([pr + s, pr + (s + 1) % seg, o + (s + 1) % seg, o + s])
    cm = bpy.data.meshes.new(f"sleeve-{side}"); cm.from_pydata(pts, [], quads)
    ul = cm.uv_layers.new(name="UVMap")
    for poly in cm.polygons:
        poly.use_smooth = True
        us = [(v % seg) / seg for v in poly.vertices]
        for li, v, u in zip(poly.loop_indices, poly.vertices, us):
            if max(us) - min(us) > 0.5 and u < 0.5: u += 1
            ul.data[li].uv = (u * 1.4, t(pts[v]) * L / 0.2)
    sleeve = bpy.data.objects.new(f"sleeve-{side}", cm); scene.collection.objects.link(sleeve)
    g1, g2 = sleeve.vertex_groups.new(name=f"lowerarm01.{side}"), sleeve.vertex_groups.new(name=f"lowerarm02.{side}")
    for v in cm.vertices:
        k = min(1, max(0, (t(v.co) - 0.3) / 0.35)); g1.add([v.index], 1 - k, "REPLACE"); g2.add([v.index], k, "REPLACE")

    for ob, levels, name, color in ((skin, 2, "skin", (0.62, 0.38, 0.27, 1)), (sleeve, 0, "cloth", (0.8, 0.2, 0.1, 1))):
        if levels:
            m = ob.modifiers.new("smooth", "SUBSURF"); m.levels = levels
            bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier="smooth")
        if name == "skin":  # what the sleeve hides is not needed
            import bmesh
            bm = bmesh.new(); bm.from_mesh(ob.data)
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if t(v.co) < 0.42], context="VERTS"); bm.to_mesh(ob.data); bm.free()
        bpy.context.view_layer.objects.active = ob; ob.select_set(True)
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
        mat = bpy.data.materials.get(name) or bpy.data.materials.new(name); mat.use_nodes = True
        mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = color
        ob.data.materials.append(mat)
        ob.parent = rigob; ob.modifiers.new("arm", "ARMATURE").object = rigob
        print(ob.name, len(ob.data.vertices))

bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_yup=True, export_animations=False, export_skins=True, export_influence_nb=4)
