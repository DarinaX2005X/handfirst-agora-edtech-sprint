import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { judgeFor } from "./judges";
import { TeamJudge } from "./judges/team";
import type { Look, PracticeId } from "./types";

/**
 * Things that go up and down in the rhythm of compressions, and nobody who makes it: the test picture of a
 * browser without a camera, a fan, a curtain, a lamp, a cat, a film on a screen, also beside somebody who
 * talks. `films/nobody` holds what both models and the movement of the picture gave for them.
 */
const folder = new URL("./films/nobody/", import.meta.url);
const films = readdirSync(folder);
const read = (name: string) => JSON.parse(gunzipSync(readFileSync(new URL(name, folder))).toString()) as { aspect: number; looks: Look[] };

/** Plays a film with so many looks of the model a second, and gives what a learner would have been shown. */
function shown(practice: PracticeId | "team", name: string, answers: number) {
  const { aspect, looks } = read(name);
  const settings = { aspect, target: null, length: null };
  const judge = practice === "team" ? new TeamJudge(settings) : judgeFor(practice, "camera", settings);
  let most = 0;
  let praised = false;
  let nobody = 0;
  let sent = -Infinity;
  let turn = 0;
  for (const look of looks) {
    if (look.t - sent < 1000 / answers) judge.look!({ ...look, pose: null, hands: [], looked: false });
    else {
      sent = look.t;
      // As in the camera: hands alone are looked for when the judge asks for them.
      const { hands } = judge.now;
      turn = hands ? (turn + 1) % (hands === "mostly" ? 4 : 2) : 0;
      if (practice === "baby-compressions") judge.look!({ ...look, pose: null });
      else judge.look!(turn ? { ...look, pose: null, only: "hands" } : { ...look, hands: [] });
    }
    most = Math.max(most, judge.now.readings[0]?.value ?? 0);
    praised ||= judge.now.hint === "good-rhythm";
    if (judge.now.trouble[0]) nobody++;
  }
  return { most, praised, began: judge.now.began, reps: judge.finish().reps.length, told: nobody / looks.length };
}

describe("a camera in front of which nobody presses", () => {
  it.each(films.flatMap((name) => (["compressions", "child-compressions", "baby-compressions", "team"] as const).map((practice) => [name, practice] as const)))(
    "counts nothing in %s, %s",
    (name, practice) => {
      for (const answers of [30, 10, 5, 3, 2]) expect(shown(practice, name, answers)).toMatchObject({ most: 0, praised: false, began: null, reps: 0 });
    },
  );

  it.each(["test-picture.json.gz", "curtain.json.gz", "fan.json.gz", "lamp.json.gz", "screen.json.gz"])("says that nobody can be seen in %s", (name) => {
    expect(shown("compressions", name, 10).told).toBeGreaterThan(0.9);
  });
});
