import { beforeAll, describe, expect, it } from "vitest";
import * as THREE from "three";
import { lisbon } from "../places/lisbon";
import { saigon } from "../places/saigon";
import { Accident } from "./accident";
import { Arrest } from "./arrest";
import { Choking } from "./choking";
import type { Run } from "./run";
import { loadPeople, stageOf } from "./stage.testing";
import type { Theatre } from "./theatre";

/**
 * A newcomer does not know that something is about to happen, and does whatever comes to mind. The
 * emergency has to find him: soon, and before his eyes. Six players who do nothing sensible at all.
 */
const STEP = 1 / 30;
/** Seconds after which it has to have been seen. */
const SOON = 11;

type Player = (r: Run, t: number) => void;
const click = (r: Run, x: number, z: number) => r.walkTo(x, z);
const once = (t: number, at: number) => t >= at && t - STEP < at;
const everySecond = (t: number, s: number) => Math.floor(t / s) !== Math.floor((t - STEP) / s);

const players: Record<string, Player> = {
  "stands still": () => undefined,
  "walks the other way": (r, t) => {
    if (once(t, 0.4)) r.stage.eyes.turn(Math.PI, 0);
    if (everySecond(t, 1)) click(r, 19, 3);
  },
  "only looks around": (r) => r.stage.eyes.turn(STEP * 1.4, Math.sin(r.now) * 0.004),
  "wants to cross the street": (r, t) => {
    if (once(t, 0.3)) r.stage.eyes.turn(Math.PI / 2, 0);
    if (everySecond(t, 0.7)) click(r, 5, 11);
  },
  "turns the back and drags on": (r, t) => {
    if (once(t, 0.3)) r.stage.eyes.turn(Math.PI, 0);
    // A hand that never lets go of the mouse.
    r.stage.eyes.turn(Math.sin(t * 7) * 0.01, 0);
  },
  "walks to where he will fall, and stays": (r, t) => {
    if (everySecond(t, 0.8)) click(r, r.frame.x, r.frame.z + 1.05);
  },
  "runs past all of them": (r, t) => {
    if (everySecond(t, 1)) click(r, -15.5, 3.2);
  },
  "clicks everywhere": (r, t) => {
    if (everySecond(t, 0.5)) click(r, Math.sin(t * 3.1) * 14, 1 + Math.abs(Math.cos(t * 2.3)) * 3);
  },
};

/** How much of him is in the picture, near enough to be recognised, with no house and nobody in front of it: 0 to 1. */
function shown(r: Run) {
  const s = r.stage, cam = s.eyes.camera, from = cam.position, { x, z, yaw } = r.him.root;
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  const lies = r.him.pose[1] < 0.5 || r.him.chest[1] < 0.6;
  let points = 0;
  for (let k = 0; k < 6; k++) {
    // From head to foot, whether he stands or lies.
    const d = (k - 2.5) * 0.3;
    const p = lies ? new THREE.Vector3(x + Math.sin(yaw) * d, 0.22, z + Math.cos(yaw) * d) : new THREE.Vector3(x, 0.25 + k * 0.27, z);
    const n = p.clone().project(cam);
    if (n.z > 1 || Math.abs(n.x) > 0.94 || Math.abs(n.y) > 0.96 || p.distanceTo(from) > 22) continue;
    let open = true;
    for (let i = 1; i < 60 && open; i++) {
      const t = i / 60, px = from.x + (p.x - from.x) * t, py = from.y + (p.y - from.y) * t, pz = from.z + (p.z - from.z) * t;
      if (pz < 0 && s.place.solid.some((q) => q.x1 - q.x0 > 3 && px > q.x0 && px < q.x1 && pz > q.z0 && pz < q.z1)) open = false;
      for (const a of s.actors.values()) if (a !== r.him && a.visible && py < (a.upright ? 1.7 : a.pose[1] + 0.75) * a.root.size && Math.hypot(px - a.root.x, pz - a.root.z) < 0.2) open = false;
    }
    if (open) points++;
  }
  return points / 6;
}
const sees = (r: Run) => shown(r) >= 0.5;

function meet(r: Run, player: Player) {
  let began = -1, seen = -1, held = 0;
  for (let t = STEP; t < 60 && seen < 0; t += STEP) {
    player(r, t);
    r.update(STEP);
    if (r.begun && began < 0) began = t;
    held = r.begun && sees(r) ? held + STEP : 0;
    // A glimpse is not enough.
    if (held > 0.5) seen = t - 0.5;
  }
  // And he stays in sight: how much of the next seconds one could see what happens there, whenever one looked that way.
  let clear = 0;
  for (let i = 0; i < 6 / STEP; i++) {
    player(r, 1e6 + i * STEP);
    r.update(STEP);
    if (sees(r)) clear += STEP / 6;
  }
  if (seen < 0) {
    const p = r.stage.eyes.camera.position, h = r.him.root;
    console.info("not seen: the player stands at", p.x.toFixed(1), p.z.toFixed(1), "he at", h.x.toFixed(1), h.z.toFixed(1), r.phase);
  }
  return { began, seen, clear };
}

const levels = { easy: (s: Theatre) => new Arrest(s, "easy"), medium: (s: Theatre) => new Choking(s, "medium"), hard: (s: Theatre) => new Accident(s, "hard") };

for (const place of [saigon, lisbon])
  describe(`the emergency finds the player in ${place.id}`, () => {
    let stage: Theatre;
    beforeAll(async () => {
      await loadPeople();
      stage = stageOf(place);
    }, 60000);
    for (const [level, make] of Object.entries(levels))
      for (const [name, player] of Object.entries(players))
        it(`${level}: somebody who ${name}`, () => {
          const { began, seen, clear } = meet(make(stage), player);
          console.info(`${place.id.padEnd(8)}${level.padEnd(7)}${name.padEnd(42)}begins ${began.toFixed(1).padStart(5)}  seen ${seen.toFixed(1).padStart(5)}  in sight afterwards ${Math.round(clear * 100)} %`);
          expect(seen, "never seen").toBeGreaterThan(0);
          expect(seen).toBeLessThan(SOON);
        }, 120000);
  });

describe("somebody who does nothing at all knows what he can do", () => {
  let stage: Theatre;
  beforeAll(async () => {
    await loadPeople();
    stage = stageOf(saigon);
  }, 60000);
  for (const [level, make] of Object.entries(levels))
    it(`${level}: a button that leads to him is there soon after it begins`, () => {
      const r = make(stage);
      let began = -1, there = -1;
      for (let t = STEP; t < 40 && there < 0; t += STEP) {
        r.update(STEP);
        if (r.begun && began < 0) began = t;
        if (began > 0 && r.view.options.some((o) => o.id === "go")) there = t - began;
      }
      console.info(`${level}: "go to him" ${there.toFixed(1)} s after it begins`);
      expect(there).toBeGreaterThan(-1);
      expect(there).toBeLessThan(6);
    }, 120000);
});

describe("the time of the game is the time of the player", () => {
  let stage: Theatre;
  beforeAll(async () => {
    await loadPeople();
    stage = stageOf(saigon);
  }, 60000);
  for (const pictures of [60, 10, 5, 3])
    it(`at ${pictures} pictures a second it happens after the same real time`, () => {
      const r = new Arrest(stage, "easy");
      let real = 0;
      while (!r.begun && real < 60) {
        r.advance(1 / pictures);
        real += 1 / pictures;
      }
      console.info(`${pictures} pictures a second: it happens after ${real.toFixed(1)} s`);
      expect(real).toBeGreaterThan(5);
      expect(real).toBeLessThan(9);
    }, 120000);
  it("a tab that was hidden for a minute does not jump ahead", () => {
    const r = new Arrest(stage, "easy");
    r.advance(1 / 60);
    r.advance(60);
    expect(r.now).toBeLessThan(1.5);
  });
});
