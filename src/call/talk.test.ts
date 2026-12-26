import { describe, expect, it, vi } from "vitest";
import type { Voice } from "@/voice";
import type { Hearing, HearingState } from "./hearing";
import { look } from "./hearing/where";
import { createTalk } from "./talk";

const mute: Voice = { muted: true, busy: false, unlock() {}, play: async () => true, stop() {}, has: () => false, ready: async () => {} };
const chrome = look({ userAgent: "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/142.0.0.0 Safari/537.36", secure: true, recognition: true });

function ear() {
  const state: HearingState = { stage: "off", voice: false, words: "", failure: null };
  return { ears: chrome, state, prepare: vi.fn(async () => chrome), listen: vi.fn(() => new Promise<never>(() => {})), finish: vi.fn(), stop: vi.fn(), close: vi.fn(), onState: () => () => {} } satisfies Hearing;
}
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("a talk", () => {
  it("asks the browser nothing until somebody wants to speak", async () => {
    const hearing = ear();
    const talk = createTalk({ lang: "en", situation: "father", voice: mute, hearing });
    talk.start();
    await pause(250);
    expect(hearing.prepare).not.toHaveBeenCalled();
    expect(hearing.listen).not.toHaveBeenCalled();
    // The careful sentence stands there from the beginning.
    expect(talk.notice).toContain("Google");
    talk.speak(true);
    await pause(250);
    expect(hearing.prepare).toHaveBeenCalledTimes(1);
    expect(hearing.listen).toHaveBeenCalledTimes(1);
    talk.close();
    expect(hearing.close).toHaveBeenCalled();
  });

  it("listens after the first sentence when it was asked for aloud, and stops when the learner hangs up", async () => {
    const hearing = ear();
    const talk = createTalk({ lang: "en", situation: "father", aloud: true, voice: mute, hearing });
    expect(hearing.prepare).not.toHaveBeenCalled();
    talk.start();
    await pause(250);
    expect(hearing.listen).toHaveBeenCalledTimes(1);
    talk.hangUp();
    talk.hangUp();
    const stops = hearing.stop.mock.calls.length;
    expect(stops).toBeGreaterThan(0);
    await pause(250);
    expect(talk.call.state.stage).toBe("ended");
    expect(talk.state.turn).toBe("nobody");
    expect(hearing.listen.mock.calls.length).toBeLessThanOrEqual(2);
  });
});
