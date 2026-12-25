"""The name as soft, full letters: a mesh for each glyph, made from the distance to its outline.
python letters.py <Phudu.ttf> <word> <out.bin> <out.json>"""
import json
import sys

import numpy as np
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter
from skimage.measure import marching_cubes

font, word, out_bin, out_json = sys.argv[1:5]
f = instantiateVariableFont(TTFont(font), {"wght": 900})
glyphs, cmap, upm = f.getGlyphSet(), f.getBestCmap(), f["head"].unitsPerEm
CAP = f["OS/2"].sCapHeight or 700
N = 86          # samples over the height of a capital
DEPTH = 0.23    # half of the thickness, in heights of a capital
ROUND = 0.17    # how far from the edge the roundness reaches


def outline(name):
    pen = DecomposingRecordingPen(glyphs); glyphs[name].draw(pen)
    polys, cur, here = [], [], None
    for op, a in pen.value:
        if op == "moveTo": cur = [a[0]]; here = a[0]
        elif op == "lineTo": cur.append(a[0]); here = a[0]
        elif op == "qCurveTo":
            pts = list(a)
            for i in range(len(pts) - 1):
                c = pts[i]; e = pts[i + 1] if i == len(pts) - 2 else ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2)
                for t in np.linspace(0, 1, 13)[1:]: cur.append(tuple((1 - t) ** 2 * here[k] + 2 * t * (1 - t) * c[k] + t * t * e[k] for k in (0, 1)))
                here = e
        elif op == "curveTo":
            c1, c2, e = a
            for t in np.linspace(0, 1, 13)[1:]: cur.append(tuple((1 - t) ** 3 * here[k] + 3 * t * (1 - t) ** 2 * c1[k] + 3 * t * t * (1 - t) * c2[k] + t ** 3 * e[k] for k in (0, 1)))
            here = e
        elif op in ("closePath", "endPath"): polys.append(cur)
    return polys


def area(p):
    p = np.array(p); return 0.5 * np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])


blob, meta, x = b"", [], 0.0
for ch in word:
    name = cmap[ord(ch)]
    polys = outline(name)
    pts = np.concatenate([np.array(p) for p in polys])
    lo, hi = pts.min(0) / CAP, pts.max(0) / CAP
    pad, k = 0.1, 8
    w, h = int((hi[0] - lo[0] + 2 * pad) * N), int((hi[1] - lo[1] + 2 * pad) * N)
    big = Image.new("L", (w * k, h * k), 0); d = ImageDraw.Draw(big)
    sign = np.sign(area(max(polys, key=lambda p: abs(area(p)))))
    for p in sorted(polys, key=lambda p: -abs(area(p))):
        d.polygon([((q[0] / CAP - lo[0] + pad) * N * k, (q[1] / CAP - lo[1] + pad) * N * k) for q in p], fill=255 if np.sign(area(p)) == sign else 0)
    m = np.array(big) > 127
    dist = (distance_transform_edt(m) - distance_transform_edt(~m)) / k / N
    dist = gaussian_filter(dist, k * 1.1)[k // 2 :: k, k // 2 :: k][:h, :w]
    t = np.clip(dist / ROUND, 0, 1)
    height = np.where(dist > 0, DEPTH * (1 - (1 - t) ** 2.6) ** (1 / 2.6), dist)
    # a gentle belly so that the front is never flat
    height = np.where(dist > 0, height * (1 + 0.10 * np.clip(dist / 0.2, 0, 1)), height)
    zs = np.arange(-int(DEPTH * 1.35 * N) - 2, int(DEPTH * 1.35 * N) + 3) / N
    vol = height[None, :, :] - np.abs(zs)[:, None, None]
    vol = gaussian_filter(vol, 0.9)
    v, tri, n, _ = marching_cubes(vol, 0)
    pos = np.stack([v[:, 2] / N + lo[0] - pad, v[:, 1] / N + lo[1] - pad, v[:, 0] / N + zs[0]], 1)
    nor = np.stack([n[:, 2], n[:, 1], n[:, 0]], 1); nor /= np.linalg.norm(nor, axis=1, keepdims=True) + 1e-9
    a, b, c = pos[tri[:, 0]], pos[tri[:, 1]], pos[tri[:, 2]]
    if np.sum(np.cross(b - a, c - a) * nor[tri[:, 0]]) < 0: tri = tri[:, ::-1]
    centre = (lo[0] + hi[0]) / 2
    pos[:, 0] -= centre
    P, Q = np.round(pos * 16000).astype("<i2"), np.round(nor * 127).astype("i1")
    I = tri.astype("<u2") if len(pos) < 65536 else tri.astype("<u4")
    assert len(pos) < 65536
    entry = {"char": ch, "x": x + centre, "width": float(hi[0] - lo[0]), "vertices": len(pos), "indices": int(I.size), "at": len(blob)}
    blob += P.tobytes() + np.concatenate([Q, np.zeros((len(Q), 1), "i1")], 1).tobytes()
    if len(blob) % 2: blob += b"\0"
    blob += I.tobytes()
    while len(blob) % 4: blob += b"\0"
    meta.append(entry)
    x += f["hmtx"][name][0] / CAP + 0.035
    print(ch, len(pos), len(tri))
json.dump({"scale": 16000, "length": x, "letters": meta}, open(out_json, "w"))
open(out_bin, "wb").write(blob)
