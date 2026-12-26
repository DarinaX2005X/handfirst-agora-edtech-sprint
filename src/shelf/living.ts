import type { LessonId } from "@/lessons/types";
import type { LessonScene } from "@/stage/scenes/room";

/** The one living picture of the page: which moment of a lesson it shows, and whether a hand has to hold in it. */
export const LIVE: Record<LessonId, { picture: string; holds?: boolean }> = {
  compressions: { picture: "speed" },
  "defibrillator-round": { picture: "aed-switch-on" },
  "child-compressions": { picture: "child-speed" },
  "baby-compressions": { picture: "baby-speed" },
  "back-blows": { picture: "choking-found" },
  "abdominal-thrusts": { picture: "thrust-who" },
  "baby-choking": { picture: "baby-choking-found" },
  "wound-pressure": { picture: "wound-press", holds: true },
  "recovery-position": { picture: "side-watch" },
};

/** The rooms were framed for a picture a little wider than high. In a narrower one the camera sees more, so that nobody is cut off. */
const WIDE = 1.2;

/** The rooms move by themselves; only a hand on a wound has to be told to stay. */
export function driver(scene: LessonScene, still: boolean, part: () => number) {
  return (dt: number) => {
    scene.tick(dt, still);
    const now = part();
    if (now < WIDE) scene.camera.fov = (Math.atan((Math.tan((scene.camera.fov * Math.PI) / 360) * WIDE) / now) * 360) / Math.PI;
  };
}
