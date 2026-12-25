import { describe, expect, it } from "vitest";
import { Body } from "./body";
import { Hands } from "./hands";

const wait = (b: Body, seconds: number, each?: (t: number) => void) => {
  for (let t = 0; t < seconds; t += 0.05) {
    each?.(t);
    b.step(0.05);
  }
};
const compress = (b: Body, seconds: number, rate = 110, depth = 1, up = 1) => {
  let next = 0;
  wait(b, seconds, (t) => {
    if (t >= next) {
      b.push(depth, up, 60 / rate);
      next += 60 / rate;
    }
  });
};

describe("a heart that has stopped", () => {
  it("takes the consciousness within seconds and leaves gasps", () => {
    const b = new Body();
    b.begin({ heart: true });
    wait(b, 6);
    expect(b.awake).toBe(false);
    expect(b.breath).toBe("gasping");
  });

  it("can be started again by a shock when somebody has pushed from the beginning", () => {
    const b = new Body(3);
    b.begin({ heart: true });
    wait(b, 20);
    compress(b, 180);
    expect(b.shock()).toBe("worked");
    wait(b, 75);
    expect(b.awake).toBe(true);
  });

  it("cannot be started after minutes without a single push", () => {
    const b = new Body(3);
    b.begin({ heart: true });
    wait(b, 300);
    expect(b.shock()).toBe("failed");
  });

  it("does not come back by pushing alone", () => {
    const b = new Body();
    b.begin({ heart: true });
    compress(b, 200);
    expect(b.heart).not.toBe("beats");
    expect(b.reserve).toBeGreaterThan(0.75);
  });

  it("loses the pressure in a pause", () => {
    const b = new Body();
    b.begin({ heart: true });
    compress(b, 40);
    const before = b.pressure;
    wait(b, 8);
    expect(before).toBeGreaterThan(0.8);
    expect(b.pressure).toBeLessThan(0.4);
  });

  it("is helped less by pushes that are slow, shallow or without release", () => {
    const run = (rate: number, depth: number, up: number) => {
      const b = new Body();
      b.begin({ heart: true });
      compress(b, 60, rate, depth, up);
      return b.pressure;
    };
    const good = run(110, 1, 1);
    expect(run(65, 1, 1)).toBeLessThan(good);
    expect(run(110, 0.45, 1)).toBeLessThan(good);
    expect(run(110, 1, 0)).toBeLessThan(good);
  });
});

describe("a blocked throat", () => {
  it("ends in a cardiac arrest when nobody helps", () => {
    const b = new Body();
    b.begin({ plug: 1 });
    wait(b, 30);
    expect(b.awake).toBe(true);
    expect(b.breath).toBe("choking");
    wait(b, 60);
    expect(b.awake).toBe(false);
    wait(b, 90);
    expect(b.heart).toBe("still");
  });

  it("is freed by a few firm blows", () => {
    const b = new Body(5);
    b.begin({ plug: 1 });
    wait(b, 12);
    let n = 0;
    while (b.plug > 0 && n < 30) {
      b.loosen(0.09);
      n++;
      wait(b, 0.8);
    }
    expect(n).toBeGreaterThan(4);
    expect(n).toBeLessThan(16);
    wait(b, 25);
    expect(b.breath).toBe("calm");
  });
});

describe("a deep wound", () => {
  it("runs until somebody presses, and goes on when the hands let go", () => {
    const b = new Body();
    b.begin({ wound: 0.0045 });
    wait(b, 40);
    const at40 = b.blood;
    b.pressed = 1;
    wait(b, 40);
    const at80 = b.blood;
    b.pressed = 0;
    wait(b, 20);
    expect(1 - at40).toBeGreaterThan(0.12);
    expect(at40 - at80).toBeLessThan(0.03);
    expect(at80 - b.blood).toBeGreaterThan(0.05);
  });

  it("costs the consciousness and then the heart when nothing is done", () => {
    const b = new Body();
    b.begin({ wound: 0.0045 });
    wait(b, 200);
    expect(b.awake).toBe(false);
    expect(b.heart).not.toBe("beats");
  });
});

describe("the pushes", () => {
  it("know their speed and their pauses", () => {
    const h = new Hands();
    for (let i = 0; i < 10; i++) h.add(i * 0.55, 1, 1);
    expect(h.rate(5)).toBe(109);
    h.add(15, 1, 1);
    expect(h.longest).toBeCloseTo(10.05, 1);
    expect(h.rate(15)).toBeNull();
  });
});
