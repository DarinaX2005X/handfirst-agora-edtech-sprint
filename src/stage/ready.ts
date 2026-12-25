import { kept } from "./keep";
import type { Inside } from "./scenes/inside";
import type { Watch } from "./scenes/watch";

/** Scenes that stand on more than one page. */

export const insideScene = () =>
  kept("inside", async () => {
    const s = new (await import("./scenes/inside")).Inside();
    await s.load();
    return s;
  });

export const insideStates = (scene: Inside) => [() => scene.push(6, 0.1), () => scene.push(0, 0)];

export const watchScene = () =>
  kept("watch", async () => {
    const s = new (await import("./scenes/watch")).Watch();
    await s.load();
    return s;
  });

export const watchStates = (scene: Watch) => [() => scene.set(1, true), () => scene.set(0, false)];
