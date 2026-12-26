import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHearing, type Recogniser, type Turn } from ".";
import { assemble, unfinished } from "./assemble";
import { look, notice, tongue } from "./where";

const UA = {
  chrome: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36",
  edge: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36 Edg/142.0.0.0",
  firefox: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0",
  safari: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1",
  android: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36",
  zalo: "Mozilla/5.0 (Linux; Android 14; SM-A546E; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 Zalo android/24110",
};
const env = (userAgent: string, more = {}) => look({ userAgent, secure: true, recognition: true, ...more });

describe("browsers", () => {
  it("knows to whom the sound goes", () => {
    expect(env(UA.chrome)).toMatchObject({ possible: true, goes: "maker", maker: "Google", doubtful: false });
    expect(env(UA.edge).maker).toBe("Microsoft");
    expect(env(UA.safari)).toMatchObject({ maker: "Apple", apple: true });
    expect(env(UA.iphone)).toMatchObject({ maker: "Apple", phone: true });
    expect(env(UA.android)).toMatchObject({ maker: "Google", android: true });
    expect(notice(env(UA.edge), "en")).toContain("Microsoft");
    expect(notice(env(UA.iphone), "vi")).toContain("Apple");
  });
  it("offers typing where there is no recognition or no secure address", () => {
    expect(env(UA.firefox, { recognition: false })).toMatchObject({ possible: false, why: "no-recognition" });
    expect(env(UA.chrome, { secure: false })).toMatchObject({ possible: false, why: "not-secure" });
    expect(env(UA.zalo).doubtful).toBe(true);
    expect(env(UA.chrome, { brave: true }).doubtful).toBe(true);
  });
  it("takes the English of the device", () => {
    expect(tongue("en", ["vi-VN", "en-IN"])).toBe("en-IN");
    expect(tongue("en", ["de"])).toBe("en-US");
    expect(tongue("vi", ["en-GB"])).toBe("vi-VN");
  });
});

describe("putting pieces together", () => {
  const all = (...texts: string[]) => assemble(texts.map((text) => ({ text, final: true })));
  it("does not repeat what Android sends again and again", () => {
    expect(all("he", "he is", "he is not", "he is not breathing")).toBe("he is not breathing");
    expect(all("he is not", "he is not breathing", "he is not breathing")).toBe("he is not breathing");
    expect(all("ba tôi", "ba tôi bị ngất", "ba tôi bị ngất xỉu")).toBe("ba tôi bị ngất xỉu");
  });
  it("joins sentences and keeps what was said twice on purpose", () => {
    expect(all("my father has collapsed", "he does not answer")).toBe("my father has collapsed he does not answer");
    expect(all("no", "no he is not awake")).toBe("no he is not awake");
    expect(all("we are at 12 Green Lane", "Green Lane opposite the school")).toBe("we are at 12 Green Lane opposite the school");
    expect(all("please come", "come quickly")).toBe("please come come quickly");
  });
  it("hears when somebody stops in the middle", () => {
    expect(unfinished("we are at", "en")).toBe(true);
    expect(unfinished("we are at the market", "en")).toBe(false);
    expect(unfinished("tôi ở số", "vi")).toBe(true);
    expect(unfinished("ba tôi không thở nữa", "vi")).toBe(false);
  });
});

/** A recogniser that plays what a real browser did. */
type Script = (r: Fake) => void;
let scripts: Script[] = [];
let made: Fake[] = [];
class Fake implements Recogniser {
  lang = ""; continuous = false; interimResults = false; maxAlternatives = 1;
  onstart: (() => void) | null = null;
  onaudiostart: (() => void) | null = null;
  onspeechstart: (() => void) | null = null;
  onspeechend: (() => void) | null = null;
  onresult: Recogniser["onresult"] = null;
  onerror: Recogniser["onerror"] = null;
  onend: (() => void) | null = null;
  stopped = false;
  aborted = false;
  constructor() {
    made.push(this);
  }
  start() {
    scripts.shift()?.(this);
  }
  stop() {
    this.stopped = true;
  }
  abort() {
    this.aborted = true;
  }
  result(...pieces: [string, boolean][]) {
    this.onresult?.({ resultIndex: 0, results: pieces.map(([transcript, isFinal]) => Object.assign([{ transcript }], { isFinal })) });
  }
}
const at = (ms: number, f: () => void) => setTimeout(f, ms);

describe("listening", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    scripts = [];
    made = [];
  });
  afterEach(() => void vi.useRealTimers());
  const run = async (ua: string, list: Script[], ms = 40000): Promise<{ turn: Turn | null; hearing: ReturnType<typeof createHearing> }> => {
    scripts = list;
    const hearing = createHearing({ lang: "en", recogniser: Fake, ears: env(ua) });
    let turn: Turn | null = null;
    void hearing.listen().then((t) => (turn = t));
    await vi.advanceTimersByTimeAsync(ms);
    return { turn, hearing };
  };

  it("ends a turn after a pause and takes the last words that come late", async () => {
    const { turn } = await run(UA.chrome, [
      (r) => {
        r.onstart?.();
        r.onaudiostart?.();
        at(500, () => r.result(["my father", false]));
        at(900, () => r.result(["my father has collapsed", false]));
        at(2500, () => r.result(["my father has collapsed at home", true]));
      },
    ]);
    expect(turn).toEqual({ text: "my father has collapsed at home", others: [] });
  });

  it("goes on when Android ends in the middle of a sentence", async () => {
    const { turn } = await run(UA.android, [
      (r) => {
        r.onstart?.();
        r.onaudiostart?.();
        at(400, () => r.result(["we", true]));
        at(500, () => r.result(["we", true], ["we are at", true]));
        at(600, () => r.onend?.());
      },
      (r) => {
        r.onstart?.();
        r.onaudiostart?.();
        at(700, () => r.result(["Station Road number 5", true]));
        at(800, () => r.onend?.());
      },
    ]);
    expect(turn).toMatchObject({ text: "we are at Station Road number 5" });
    expect(made[0].continuous).toBe(false);
  });

  it("takes interim words where Safari never says that they are final", async () => {
    const { turn } = await run(UA.iphone, [
      (r) => {
        r.onstart?.();
        at(900, () => r.result(["he is not breathing", false]));
      },
    ]);
    expect(turn).toMatchObject({ text: "he is not breathing" });
  });

  it("starts a new recogniser when the first one stays deaf, and gives up in the end", async () => {
    const mute: Script = () => {};
    const { turn } = await run(UA.iphone, [mute, (r) => { r.onstart?.(); r.onaudiostart?.(); at(300, () => r.result(["hello", true])); }], 60000);
    expect(turn).toMatchObject({ text: "hello" });
    const dead = await run(UA.iphone, [mute, mute, mute], 60000);
    expect(dead.turn).toEqual({ failure: "deaf" });
  });

  it("says silence once nothing was said, even if the browser stops earlier", async () => {
    const short: Script = (r) => {
      r.onstart?.();
      r.onaudiostart?.();
      at(3000, () => {
        r.onerror?.({ error: "no-speech" });
        r.onend?.();
      });
    };
    const { turn, hearing } = await run(UA.chrome, [short, short, short, short, short, short]);
    expect(turn).toEqual({ silence: true });
    expect(hearing.state.stage).toBe("off");
  });

  it.each([
    ["not-allowed", "refused"],
    ["network", "no-connection"],
    ["audio-capture", "no-microphone"],
    ["language-not-supported", "no-language"],
  ])("gives %s a clean way out", async (error, failure) => {
    const { turn, hearing } = await run(UA.chrome, [(r) => at(10, () => { r.onerror?.({ error }); r.onend?.(); })]);
    expect(turn).toEqual({ failure });
    expect(hearing.state).toMatchObject({ stage: "failed", failure });
  });

  it.each(["stop", "close"] as const)("never listens again after %s, also when the browser is slow to answer", async (way) => {
    // Nothing starts for twelve seconds, then the page asks whether the microphone is allowed at all.
    let tell: (state: { state: string }) => void = () => undefined;
    let asked = 0;
    vi.stubGlobal("navigator", { languages: ["en-US"], permissions: { query: () => (asked++, new Promise((r) => (tell = r))) } });
    scripts = [() => undefined, (r) => (r.onstart?.(), r.onaudiostart?.())];
    const h = createHearing({ lang: "en", recogniser: Fake, ears: env(UA.chrome) });
    const turn = h.listen();
    await vi.advanceTimersByTimeAsync(12100);
    expect(asked).toBe(1);
    h[way]();
    tell({ state: "granted" });
    await vi.advanceTimersByTimeAsync(20000);
    expect(await turn).toEqual({ stopped: true });
    expect(made).toHaveLength(1);
    expect(h.state.stage).toBe("off");
    if (way === "close") expect(await h.listen()).toEqual({ stopped: true });
    vi.unstubAllGlobals();
  });
  it("stops without a word", async () => {
    scripts = [(r) => { r.onstart?.(); r.onaudiostart?.(); }];
    const h = createHearing({ lang: "vi", recogniser: Fake, ears: env(UA.chrome) });
    const p = h.listen();
    await vi.advanceTimersByTimeAsync(100);
    h.stop();
    await expect(p).resolves.toEqual({ stopped: true });
    expect(made[0].aborted).toBe(true);
    expect(made[0].lang).toBe("vi-VN");
  });
});
