import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Sound } from "./sound";
import type { LineBook } from "./types";

vi.mock("./sounds.json", () => ({
  default: {
    "metro/air": { file: "metro/air.mp3", seconds: 4, loudness: -30, loop: true, place: "metro", layer: "far" },
    "metro/people": { file: "metro/people.mp3", seconds: 4, loudness: -28, loop: true, place: "metro", layer: "near", gain: 0.5 },
    "road/wind": { file: "road/wind.mp3", seconds: 4, loudness: -30, loop: true, place: "road", layer: "far" },
    "fall": { file: "fall.mp3", seconds: 1, loudness: -16, loop: false },
    "ui/beat": { file: "ui/beat.mp3", seconds: 0.1, loudness: -20, loop: false },
  },
}));

const RATE = 1000;

class Param {
  goals: number[] = [];
  constructor(public value = 0) {}
  setTargetAtTime(to: number) {
    this.value = to;
    this.goals.push(to);
  }
  setValueAtTime = this.setTargetAtTime;
  linearRampToValueAtTime = this.setTargetAtTime;
  cancelScheduledValues() {}
}
class Node {
  gain = new Param(1);
  frequency = new Param();
  Q = new Param();
  threshold = new Param();
  knee = new Param();
  ratio = new Param();
  attack = new Param();
  release = new Param();
  positionX = new Param();
  positionY = new Param();
  positionZ = new Param();
  to: Node[] = [];
  connect(node: Node) {
    this.to.push(node);
    return node;
  }
  disconnect() {
    this.to = [];
  }
}
class Source extends Node {
  buffer: { duration: number } | null = null;
  loop = false;
  playbackRate = new Param(1);
  onended: (() => void) | null = null;
  startedAt = -1;
  endsAt = Infinity;
  constructor(private ctx: Fake) {
    super();
  }
  start(at = 0) {
    this.startedAt = Math.max(at, this.ctx.currentTime);
    if (!this.loop) this.endsAt = this.startedAt + (this.buffer?.duration ?? 0);
  }
  stop(at = 0) {
    this.endsAt = Math.min(this.endsAt, Math.max(at, this.ctx.currentTime));
  }
}
class Fake {
  state = "suspended";
  currentTime = 0;
  sampleRate = RATE;
  destination = new Node();
  listener = { positionX: new Param(), positionY: new Param(), positionZ: new Param(), forwardX: new Param(), forwardY: new Param(), forwardZ: new Param() };
  sources: Source[] = [];
  createGain = () => new Node();
  createConvolver = () => new Node();
  createDynamicsCompressor = () => new Node();
  createBiquadFilter = () => new Node();
  createPanner = () => new Node();
  createBufferSource = () => {
    const source = new Source(this);
    this.sources.push(source);
    return source;
  };
  createBuffer = (channels: number, length: number, rate: number) => {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { numberOfChannels: channels, length, duration: length / rate, sampleRate: rate, getChannelData: (i: number) => data[i]! };
  };
  decodeAudioData = async (data: ArrayBuffer) => this.createBuffer(1, new Float32Array(data)[0]! * RATE, RATE);
  resume = async () => void (this.state = "running");
  suspend = async () => void (this.state = "suspended");
  close = async () => {};
}

const BOOK: LineBook = {
  lang: "en",
  lines: {
    help: { s: 2, c: "z".repeat(60), v: "waitress", h: "1" },
    stay: { s: 3, c: "z".repeat(90), v: "waitress", h: "1" },
    call: { s: 1, c: "z".repeat(30), v: "dispatcher", h: "1", p: 1 },
  },
};

let fake: Fake;
let asked: string[];
let sound: Sound;

/** Lets time pass for the page and for the sound card together. */
async function pass(seconds: number) {
  for (let t = 0; t < seconds - 1e-9; t += 0.05) {
    if (fake.state === "running") {
      fake.currentTime += 0.05;
      for (const source of fake.sources)
        if (source.onended && source.endsAt <= fake.currentTime + 1e-9) {
          const { onended } = source;
          source.onended = null;
          onended();
        }
    }
    await vi.advanceTimersByTimeAsync(50);
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  fake = new Fake();
  asked = [];
  sound = new Sound({
    lang: "en",
    context: () => fake as unknown as AudioContext,
    load: async (url) => {
      asked.push(url);
      if (url.endsWith(".json")) return new TextEncoder().encode(JSON.stringify(BOOK)).buffer as ArrayBuffer;
      const id = url.split("/").pop()!.split(".")[0]!;
      return new Float32Array([BOOK.lines[id]?.s ?? 4]).buffer;
    },
  });
});
afterEach(() => {
  sound.beat.stop();
  vi.useRealTimers();
});

describe("before the first touch", () => {
  it("lines take their time and move the mouth, but fetch no recording", async () => {
    const line = sound.say("help");
    await pass(0.5);
    expect(line.mouth()).toBeGreaterThan(0.9);
    expect(sound.mouth("waitress")).toBeGreaterThan(0.9);
    let ending = "";
    void line.ended.then((how) => (ending = how));
    await pass(1);
    expect(ending).toBe("");
    await pass(0.8);
    expect(ending).toBe("done");
    expect(sound.mouth("waitress")).toBe(0);
    expect(asked).toEqual(["/voice/en.json"]);
  });

  it("a silent line waits during a pause", async () => {
    const line = sound.say("help");
    let ending = "";
    void line.ended.then((how) => (ending = how));
    await pass(1);
    await sound.pause();
    await pass(5);
    expect(ending).toBe("");
    await sound.resume();
    await pass(1.4);
    expect(ending).toBe("done");
  });

  it("opens by itself at the first touch", async () => {
    const target = new EventTarget();
    sound.arm(target);
    expect(sound.open).toBe(false);
    target.dispatchEvent(new Event("pointerup"));
    await pass(0.1);
    expect(sound.open).toBe(true);
  });

  it("brings the place that was asked for as soon as it can", async () => {
    void sound.place("metro");
    await pass(0.1);
    expect(sound.layered).toEqual([]);
    await sound.unlock();
    await pass(0.1);
    expect(sound.layered.sort()).toEqual(["far", "near"]);
  });
});

describe("speech", () => {
  beforeEach(async () => void (await sound.unlock()));

  it("says a line to the end", async () => {
    const line = sound.say("help", { at: [1, 1.5, -2] });
    await pass(0.3);
    expect(sound.saying("waitress")).toBe(line);
    expect(line.seconds).toBe(2);
    await pass(2);
    await expect(line.ended).resolves.toBe("done");
    expect(sound.saying("waitress")).toBeNull();
  });

  it("one person says one thing at a time", async () => {
    const first = sound.say("help");
    await pass(0.5);
    const second = sound.say("stay");
    await pass(0.1);
    await expect(first.ended).resolves.toBe("cut");
    expect(sound.saying("waitress")).toBe(second);
    const cut = fake.sources.find((source) => source.buffer?.duration === 2)!;
    expect(cut.endsAt - fake.currentTime).toBeLessThan(0.05);
  });

  it("two people can speak at once", async () => {
    const one = sound.say("help");
    const two = sound.say("call", { phone: true });
    await pass(0.2);
    expect(one.mouth()).toBeGreaterThan(0);
    expect(two.mouth()).toBeGreaterThan(0);
    expect(asked).toContain("/voice/en/call.phone.mp3?1");
  });

  it("a line that is stopped before it has loaded is never heard", async () => {
    const before = fake.sources.length;
    const line = sound.say("help");
    line.stop();
    await pass(0.5);
    await expect(line.ended).resolves.toBe("cut");
    expect(fake.sources).toHaveLength(before);
  });

  it("says so when a recording is missing", async () => {
    await expect(sound.say("nothing").ended).resolves.toBe("missing");
    await expect(sound.has("nothing")).resolves.toBeNull();
  });

  it("begins at the moment that was asked for", async () => {
    sound.say("help", { when: 1.5 });
    await pass(0.2);
    expect(fake.sources.at(-1)!.startedAt).toBe(1.5);
  });

  it("fetches a line only once", async () => {
    await sound.prepare(["help", "stay"]);
    sound.say("help");
    await pass(0.1);
    expect(asked.filter((url) => url.includes("help"))).toHaveLength(1);
  });

  it("speaks the other language after a change", async () => {
    sound.language("vi");
    sound.say("help");
    await pass(0.1);
    expect(asked).toContain("/voice/vi.json");
    expect(asked).toContain("/voice/vi/help.mp3?1");
  });
});

describe("places", () => {
  beforeEach(async () => void (await sound.unlock()));

  it("change without leaving anything behind", async () => {
    await sound.place("metro");
    const old = fake.sources.filter((source) => source.loop);
    expect(old).toHaveLength(2);
    await sound.place("road");
    await pass(2);
    expect(sound.layered).toEqual(["far"]);
    for (const source of old) expect(source.endsAt).toBeLessThan(2);
  });

  it("mixes near and far while playing", async () => {
    await sound.place("metro");
    sound.mix({ near: 0.2 });
    const people = fake.sources.filter((source) => source.loop)[1]!.to[0]!;
    // The loudness of the layer in the book, times what the scene asks for.
    expect(people.gain.value).toBeCloseTo(0.1);
  });

  it("are lowered while somebody speaks and come back after the last one", async () => {
    await sound.place("metro");
    const world = fake.sources.find((source) => source.loop)!.to[0]!.to[0]!;
    expect(world.gain.value).toBe(1);
    sound.say("help");
    await pass(0.5);
    expect(world.gain.value).toBe(0.5);
    const other = sound.say("stay", { speaker: "somebody else" });
    await pass(2);
    expect(world.gain.value).toBe(0.5);
    await pass(1.6);
    await expect(other.ended).resolves.toBe("done");
    expect(world.gain.value).toBe(1);
  });
});

describe("effects", () => {
  beforeEach(async () => void (await sound.unlock()));

  it("end by themselves", async () => {
    let over = false;
    void sound.play("fall", { at: [0, 0, -1] }).ended.then(() => (over = true));
    await pass(0.3);
    expect(over).toBe(false);
    await pass(4);
    expect(over).toBe(true);
  });

  it("an unknown sound is silence, not an error", async () => {
    await expect(sound.play("nothing").ended).resolves.toBeUndefined();
  });

  it("stopped while loading stay silent", async () => {
    const before = fake.sources.length;
    const playing = sound.play("fall");
    playing.stop();
    await playing.ended;
    await pass(0.2);
    expect(fake.sources).toHaveLength(before);
  });
});

it("keeps the beat on the sound card", async () => {
  await sound.unlock();
  await sound.ready(["ui/beat"]);
  const before = fake.sources.length;
  sound.beat.start(120);
  await pass(3);
  const starts = fake.sources.slice(before).map((source) => source.startedAt);
  expect(starts.length).toBeGreaterThanOrEqual(4);
  for (const start of starts) {
    const beats = (start - starts[0]!) / 0.5;
    expect(beats).toBeCloseTo(Math.round(beats), 5);
  }
});

it("volume and mute do not forget each other", async () => {
  await sound.unlock();
  sound.volume(0.5);
  expect(sound.mute(true)).toBe(true);
  expect(sound.volume()).toBe(0.5);
  expect(sound.mute(false)).toBe(false);
  expect(sound.volume(7)).toBe(1);
});
