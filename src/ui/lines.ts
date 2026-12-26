type Spot = { x: number; y: number };
export type Drawn = {
  arms: Spot[][];
  /** Twenty-one points of each hand. */
  hands?: Spot[][];
  thing: Spot[] | null;
  bent: boolean;
  flash: number;
  /** Where something has still to be put. */
  places?: { x: number; y: number; r: number; done: boolean }[];
  /** Where the head would be. Without it nobody knows which end of a cushion is up. */
  head?: Spot & { r: number };
};

/** The points of each finger from the wrist to the tip, in the order of MediaPipe. */
const FINGERS = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],
  [0, 17, 18, 19, 20],
  [5, 9, 13, 17],
];

/** Draws what the code sees over the picture: both arms and the outline of the cushion. */
export function drawLines(canvas: HTMLCanvasElement, d: Drawn) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round(canvas.clientWidth * ratio);
  const h = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const pen = canvas.getContext("2d");
  if (!pen) return;
  pen.clearRect(0, 0, w, h);
  const unit = Math.max(w / 160, 4 * ratio);
  pen.lineCap = "round";
  pen.lineJoin = "round";
  if (d.thing) {
    pen.beginPath();
    d.thing.forEach((p, i) => (i ? pen.lineTo(p.x * w, p.y * h) : pen.moveTo(p.x * w, p.y * h)));
    pen.closePath();
    pen.strokeStyle = "#FFF6F0";
    pen.lineWidth = unit * (0.6 + d.flash * 0.7);
    pen.stroke();
  }
  if (d.head) {
    // Two closed eyes and a mouth say what it is, also in a picture shown like a mirror.
    const [x, y, r] = [d.head.x * w, d.head.y * h, d.head.r * h];
    pen.beginPath();
    pen.arc(x, y, r, 0, Math.PI * 2);
    pen.fillStyle = "rgba(255, 246, 240, 0.55)";
    pen.fill();
    pen.strokeStyle = "#FFF6F0";
    pen.lineWidth = unit * 0.6;
    pen.stroke();
    pen.strokeStyle = "#3A0A1E";
    pen.lineWidth = unit * 0.5;
    for (const [dx, dy, size, from, to] of [
      [-0.36, -0.05, 0.16, 0.15, 0.85],
      [0.36, -0.05, 0.16, 0.15, 0.85],
      [0, 0.34, 0.2, 0.2, 0.8],
    ]) {
      pen.beginPath();
      pen.arc(x + dx * r, y + dy * r, size * r, from * Math.PI, to * Math.PI);
      pen.stroke();
    }
  }
  for (const p of d.places ?? []) {
    pen.beginPath();
    pen.arc(p.x * w, p.y * h, p.r * h, 0, Math.PI * 2);
    pen.strokeStyle = p.done ? "#A6F2D9" : "#FFB13D";
    pen.lineWidth = unit;
    pen.setLineDash(p.done ? [] : [unit * 2.4, unit * 2.2]);
    pen.stroke();
    pen.setLineDash([]);
  }
  for (const hand of d.hands ?? []) {
    pen.strokeStyle = "#FFF6F0";
    pen.lineWidth = unit * 0.7;
    for (const finger of FINGERS) {
      pen.beginPath();
      finger.forEach((k, i) => {
        const p = hand[k];
        if (!p) return;
        if (i) pen.lineTo(p.x * w, p.y * h);
        else pen.moveTo(p.x * w, p.y * h);
      });
      pen.stroke();
    }
  }
  const tone = d.bent ? "#FFB13D" : "#A6F2D9";
  for (const arm of d.arms) {
    pen.beginPath();
    arm.forEach((p, i) => (i ? pen.lineTo(p.x * w, p.y * h) : pen.moveTo(p.x * w, p.y * h)));
    pen.strokeStyle = "#3A0A1E";
    pen.lineWidth = unit * 1.75;
    pen.stroke();
    pen.strokeStyle = tone;
    pen.lineWidth = unit;
    pen.stroke();
    for (const p of arm) {
      pen.beginPath();
      pen.arc(p.x * w, p.y * h, unit * 1.35, 0, Math.PI * 2);
      pen.fillStyle = "#3A0A1E";
      pen.fill();
      pen.beginPath();
      pen.arc(p.x * w, p.y * h, unit * 0.95, 0, Math.PI * 2);
      pen.fillStyle = "#FFF6F0";
      pen.fill();
    }
  }
}
