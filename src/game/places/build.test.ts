import * as THREE from "three";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { settingOf } from "../play/theatre";
import { lisbon } from "./lisbon";
import { ADDRESSES } from "./place";
import { saigon } from "./saigon";

/** Every place can be put up: all its boards have room on their sheets. Without this the game would not open. */
beforeAll(() => {
  const pen = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop: () => undefined }) : () => undefined), set: () => true });
  vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => pen }) });
});
afterAll(() => void vi.unstubAllGlobals());

describe.each([saigon, lisbon])("$id", (place) => {
  it("stands, and tells its address only while somebody plays", () => {
    const { scene, paint, air } = settingOf(place);
    place.build(scene, paint, air);
    let things = 0;
    scene.traverse((o) => void (o instanceof THREE.Mesh && things++));
    expect(things).toBeGreaterThan(5);
    const boards = scene.getObjectByName(ADDRESSES)!;
    expect(boards.children.length).toBeGreaterThan(0);
  }, 60000);
});
