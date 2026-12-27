import * as THREE from "three";
import type { Air } from "../engine/air";
import { LAYER } from "../engine/layers";
import { signPaint } from "../engine/world";

/** The boards of a place, found again by this name. */
export const SIGNS = "signs";

type Draw = (pen: CanvasRenderingContext2D, w: number, h: number) => void;
type Area = { u0: number; v0: number; u1: number; v1: number };

/** All painted boards of a place on one sheet, and the plates that carry pieces of it. */
export class Signs {
  private readonly sheet = document.createElement("canvas");
  private readonly pen: CanvasRenderingContext2D;
  private x = 0;
  private y = 0;
  private row = 0;
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly uv: number[] = [];
  private readonly glow: number[] = [];
  private readonly idx: number[] = [];
  /** What tells the address. It is drawn only while somebody plays. */
  private readonly told: number[] = [];

  /** `side`: how many points the sheet is wide and high. */
  constructor(private readonly side = 2048) {
    this.sheet.width = side;
    this.sheet.height = side;
    this.pen = this.sheet.getContext("2d")!;
  }

  /** Draws a board once; it can hang in several places. */
  draw(w: number, h: number, paint: Draw): Area {
    const gap = 4;
    if (this.x + w + gap > this.side) {
      this.x = 0;
      this.y += this.row + gap;
      this.row = 0;
    }
    if (this.y + h > this.side) throw new Error("The sheet of signs is full");
    const p = this.pen;
    p.save();
    p.beginPath();
    p.rect(this.x, this.y, w, h);
    p.clip();
    p.translate(this.x, this.y);
    paint(p, w, h);
    p.restore();
    const a = { u0: this.x / this.side, v0: 1 - (this.y + h) / this.side, u1: (this.x + w) / this.side, v1: 1 - this.y / this.side };
    this.x += w + gap;
    this.row = Math.max(this.row, h);
    return a;
  }

  /** Words on a board: the usual sign over a shop. */
  words(text: string, back: string, ink: string, { w = 768, h = 160, size = 0.66, edge = "", font = "800", under = "", small = 0.2 } = {}) {
    return this.draw(w, h, (p) => {
      p.fillStyle = back;
      p.fillRect(0, 0, w, h);
      if (edge) {
        p.strokeStyle = edge;
        p.lineWidth = h * 0.06;
        p.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14);
      }
      p.fillStyle = ink;
      p.textAlign = "center";
      p.textBaseline = "middle";
      const y = under ? h * 0.42 : h * 0.54;
      p.font = `${font} ${Math.round(h * size)}px 'Phudu Variable', sans-serif`;
      p.fillText(text, w / 2, y, w * 0.9);
      if (under) {
        p.font = `650 ${Math.round(h * small)}px 'Signika Variable', sans-serif`;
        p.fillText(under, w / 2, h * 0.82, w * 0.9);
      }
    });
  }

  /** The board of a shop, and the same one with its address on it in front, for whoever has to read it. */
  shop(text: string, back: string, ink: string, look: Parameters<Signs["words"]>[3], address: Parameters<Signs["words"]>[3], x: number, y: number, z: number, w: number, h: number, glow = 0) {
    this.hang(this.words(text, back, ink, look), x, y, z, w, h, 0, glow);
    this.hang(this.words(text, back, ink, { ...look, ...address }), x, y, z + 0.006, w, h, 0, glow, false, true);
  }

  /** Words written downwards, as on the boards that stand out from a wall. */
  down(text: string, back: string, ink: string, { w = 112, h = 512 } = {}) {
    return this.draw(w, h, (p) => {
      p.fillStyle = back;
      p.fillRect(0, 0, w, h);
      p.fillStyle = ink;
      p.textAlign = "center";
      p.textBaseline = "middle";
      const letters = [...text];
      const step = h / (letters.length + 0.5);
      p.font = `800 ${Math.min(w * 0.86, step * 1.02)}px 'Phudu Variable', sans-serif`;
      letters.forEach((c, i) => p.fillText(c, w / 2, step * (i + 0.8)));
    });
  }

  /** Hangs a board with its middle at a point, looking to `yaw`. */
  hang(a: Area, x: number, y: number, z: number, w: number, h: number, yaw = 0, glow = 0, both = false, tells = false) {
    const side = (turn: number) => {
      const c = Math.cos(turn), s = Math.sin(turn);
      const i = this.pos.length / 3;
      for (const [px, py, u, v] of [[-1, -1, a.u0, a.v0], [1, -1, a.u1, a.v0], [1, 1, a.u1, a.v1], [-1, 1, a.u0, a.v1]] as const) {
        this.pos.push(x + (px * w * c) / 2 + s * 0.004, y + (py * h) / 2, z - (px * w * s) / 2 + c * 0.004);
        this.nor.push(s, 0, c);
        this.uv.push(u, v);
        this.glow.push(glow);
      }
      (tells ? this.told : this.idx).push(i, i + 1, i + 2, i, i + 2, i + 3);
    };
    side(yaw);
    if (both) side(yaw + Math.PI);
  }

  place(to: THREE.Object3D, air: Air) {
    const map = new THREE.CanvasTexture(this.sheet);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("glow", new THREE.Float32BufferAttribute(this.glow, 1));
    g.setIndex([...this.idx, ...this.told]);
    const mesh = new THREE.Mesh(g, signPaint(air, map));
    mesh.layers.enable(LAYER.mirror);
    mesh.frustumCulled = false;
    mesh.name = SIGNS;
    mesh.userData = { plain: this.idx.length, all: this.idx.length + this.told.length };
    to.add(mesh);
    return map;
  }
}
