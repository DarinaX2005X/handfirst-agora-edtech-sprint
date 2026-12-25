type Spot = { x: number; y: number };
export type Drawn = {
  arms: Spot[][];
  thing: Spot[] | null;
  bent: boolean;
  flash: number;
  /** Where something has still to be put. */
  places?: { x: number; y: number; r: number; done: boolean }[];
};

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
  for (const p of d.places ?? []) {
    pen.beginPath();
    pen.arc(p.x * w, p.y * h, p.r * w, 0, Math.PI * 2);
    pen.strokeStyle = p.done ? "#A6F2D9" : "#FFB13D";
    pen.lineWidth = unit;
    pen.setLineDash(p.done ? [] : [unit * 2.4, unit * 2.2]);
    pen.stroke();
    pen.setLineDash([]);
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
