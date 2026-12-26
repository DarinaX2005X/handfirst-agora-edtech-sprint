import { expect, it } from "vitest";
import { called } from "./called";

it("leaves short names alone and cuts long ones between words", () => {
  expect(called(["Lan", "Ý", "Maximiliane-Charlotte", "Công Tằng Tôn Nữ Phương Thảo", "Wolfeschlegelsteinhausenberger"])).toEqual(["Lan", "Ý", "Maximiliane-Cha…", "Công Tằng Tôn…", "Wolfeschlegelst…"]);
});

it("never calls two people the same", () => {
  expect(called(["Nguyễn Hoàng Thị Minh Nguyệt", "Nguyễn Hoàng Thị Thu Hà", "Lan"])).toEqual(["Nguyệt", "Hà", "Lan"]);
  // Somebody else is called so already, or both end alike: then the whole name stands.
  expect(called(["Nguyễn Hoàng Thị Minh Lan", "Nguyễn Hoàng Thị Thu Hà", "Lan"])).toEqual(["Nguyễn Hoàng Thị Minh Lan", "Hà", "Lan"]);
  expect(new Set(called(["Nguyễn Hoàng Thị Minh Hà", "Nguyễn Hoàng Thị Thu Hà"])).size).toBe(2);
});
