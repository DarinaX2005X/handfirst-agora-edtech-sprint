import type { Point, Sight } from "@/practice";

export interface Trace {
  push: [number, number][];
  reps: number[];
}

const FINGERS = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],
  [0, 17, 18, 19, 20],
  [5, 9, 13, 17],
];

/** The picture is shown like a mirror, so the drawing is mirrored by the same rule in the style sheet. */
export function drawSight(canvas: HTMLCanvasElement, sight: Sight): void {
  const w = 960;
  const h = Math.round(w / sight.aspect);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const c = canvas.getContext("2d")!;
  c.clearRect(0, 0, w, h);
  c.lineJoin = c.lineCap = "round";
  const line = (points: Point[], color: string, width: number, closed = false) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    points.forEach((p, i) => (i ? c.lineTo(p.x * w, p.y * h) : c.moveTo(p.x * w, p.y * h)));
    if (closed) c.closePath();
    c.stroke();
  };
  if (sight.thing) line(sight.thing, "#ffb000", 4, true);
  for (const place of sight.places) {
    c.strokeStyle = place.done ? "#19b36b" : "#ffffff";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(place.x * w, place.y * h, place.r * h, 0, Math.PI * 2);
    c.stroke();
  }
  for (const arm of sight.arms) line(arm.points, arm.sure > 0.5 ? "#00c2ff" : "rgba(255,80,80,.7)", 6);
  for (const hand of sight.hands) for (const f of FINGERS) line(f.map((i) => hand.points[i]), "#ffe600", 3);
}

export function drawTrace(canvas: HTMLCanvasElement, trace: Trace, now: number): void {
  const w = (canvas.width = canvas.clientWidth * devicePixelRatio);
  const h = (canvas.height = canvas.clientHeight * devicePixelRatio);
  const c = canvas.getContext("2d")!;
  const x = (t: number) => w - ((now - t) / 12000) * w;
  c.strokeStyle = "#0a6cff";
  c.lineWidth = 2 * devicePixelRatio;
  c.beginPath();
  let on = false;
  for (const [t, y] of trace.push) {
    if (Number.isNaN(y)) {
      on = false;
      continue;
    }
    const at: [number, number] = [x(t), h / 2 + y * h * 0.4];
    if (on) c.lineTo(...at);
    else c.moveTo(...at);
    on = true;
  }
  c.stroke();
  c.fillStyle = "#e0245e";
  for (const t of trace.reps) if (now - t < 12000) c.fillRect(x(t) - devicePixelRatio, h * 0.86, 3 * devicePixelRatio, h * 0.14);
}
