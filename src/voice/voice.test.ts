import { beforeAll, describe, expect, it, vi } from "vitest";
import { loadManifest, recordingOf, wordsId } from ".";

const HELP = { en: "Help! He is not breathing!", vi: "Cứu với! Anh ấy không thở!" };

describe("finding a recording", () => {
  beforeAll(async () => {
    const manifest = { lines: { "shout/help": { en: { file: "a.mp3", ms: 1500, of: wordsId(HELP.en, "en") }, vi: { file: "b.mp3", ms: 1600, of: wordsId(HELP.vi, "vi") } } } };
    vi.stubGlobal("fetch", async () => ({ ok: true, json: async () => manifest }));
    await loadManifest();
  });

  it("works by the key and by the words alone", () => {
    expect(recordingOf(HELP.en, "en", "shout/help")?.file).toBe("a.mp3");
    expect(recordingOf(HELP.vi, "vi")?.file).toBe("b.mp3");
    expect(recordingOf(null, "en", "shout/help")?.ms).toBe(1500);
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
