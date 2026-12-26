import { beforeAll, describe, expect, it, vi } from "vitest";
import { loadManifest, recordingOf, wordsId } from ".";

const HELP = { en: "Help! He is not breathing!", vi: "Cứu với! Anh ấy không thở!" };

describe("finding a recording", () => {
  beforeAll(async () => {
    const made: Record<string, unknown> = {
      "/voice/en.json": { "shout/help": [wordsId(HELP.en, "en"), 1500], "call/help": [`${wordsId(HELP.en, "en")}-2`, 1700] },
      "/voice/vi.json": { "shout/help": [wordsId(HELP.vi, "vi"), 1600] },
    };
    vi.stubGlobal("fetch", async (url: string) => ({ ok: true, json: async () => made[url] }));
    await Promise.all([loadManifest("en"), loadManifest("vi")]);
  });

  it("works by the key and by the words alone", () => {
    const id = wordsId(HELP.en, "en");
    expect(recordingOf(HELP.en, "en", "shout/help")?.file).toBe(`en/${id}.mp3`);
    expect(recordingOf(HELP.en, "en")?.file).toBe(`en/${id}.mp3`);
    expect(recordingOf(HELP.vi, "vi")?.ms).toBe(1600);
    expect(recordingOf(null, "en", "shout/help")?.ms).toBe(1500);
  });

  it("keeps two people apart who say the same words", () => {
    expect(recordingOf(HELP.en, "en", "call/help")?.file).toMatch(/-2\.mp3$/);
    expect(recordingOf(HELP.en, "en", "call/help")?.ms).toBe(1700);
  });

  it("stays silent when somebody has changed the sentence since", () => {
    expect(recordingOf("Help! She is not breathing!", "en", "shout/help")).toBeNull();
    expect(recordingOf(HELP.vi, "en")).toBeNull();
  });

  it("does not care how the tone marks are written", () => {
    expect(wordsId(HELP.vi.normalize("NFD"), "vi")).toBe(wordsId(HELP.vi, "vi"));
    // The same numbers stand in tools/voice/speak.py.
    expect([wordsId("Ép tim", "vi"), wordsId("Push", "en")]).toMatchInlineSnapshot(`
      [
        "j2ant7",
        "1sxxcra",
      ]
    `);
  });
});
