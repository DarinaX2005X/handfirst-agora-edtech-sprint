import { readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { packed } from "../../scripts/figures/pack";
import { readFigure } from "./figure";

const open = (data: Buffer) => {
  const raw = gunzipSync(data);
  return readFigure(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);
};

describe("a packed figure", () => {
  it("comes out with the same triangles as it went in", async () => {
    const points = [[0, 0, 0, 1], [65535, 3, 9, 2], [7, 65535, 1, 3], [40000, 20, 65535, 4], [1, 2, 3, 5]];
    const a = {
      position: Uint16Array.from(points.flat()),
      normal: Int8Array.from(points.flatMap((_, i) => [i * 30 - 60, -127, 127, i])),
      bones: Uint8Array.from(points.flatMap((_, i) => [i, 0, 34, 255])),
      weights: Uint8Array.from(points.flatMap((_, i) => [255 - i, i, 0, 0])),
      index: Uint32Array.from([4, 0, 1, 1, 0, 2, 3, 2, 1]),
    };
    const joints = [[0, 1, 2]] as [number, number, number][];
    const { geometry } = open(await packed({ count: 5, min: [0, 0, 0], size: 65535, joints }, a));
    const point = (v: number) => [...Array.from({ length: 3 }, (_, k) => Math.round(geometry.attributes.position.array[v * 3 + k])), geometry.attributes.extra.array[v * 2]].join();
    const corners = Array.from(geometry.index!.array, point);
    const turned = (c: string[]) => c.slice(c.indexOf([...c].sort()[0])).concat(c.slice(0, c.indexOf([...c].sort()[0]))).join("/");
    const triangles = (all: string[]) => [0, 3, 6].map((i) => turned(all.slice(i, i + 3))).sort();
    expect(triangles(corners)).toEqual(triangles([...a.index].map((v) => points[v].join())));
    const v = Array.from({ length: 5 }, (_, i) => i).find((i) => point(i) === points[4].join())!;
    expect(Array.from(geometry.attributes.normal.array.slice(v * 4, v * 4 + 4))).toEqual([60, -127, 127, 4]);
    expect(Array.from(geometry.attributes.skinIndex.array.slice(v * 4, v * 4 + 4))).toEqual([4, 0, 34, 255]);
    expect(Array.from(geometry.attributes.skinWeight.array.slice(v * 4, v * 4 + 4))).toEqual([251, 4, 0, 0]);
  });

  it("is what every figure of the site is, and each corner is one of its points", () => {
    for (const file of readdirSync("public/figures")) {
      const { geometry } = open(readFileSync(`public/figures/${file}`));
      const count = geometry.attributes.position.count;
      let top = 0;
      for (const corner of geometry.index!.array) top = Math.max(top, corner);
      expect([file, top < count, count > 1000]).toEqual([file, true, true]);
    }
  });
});
