import { describe, expect, it } from "vitest";
import { SOURCES } from "@/data/sources";
import { MARKS, texts, words } from "@/lessons/texts";
import { GENERAL, SITUATIONS } from "../situations";
import { DISPATCHER, LINES, PEOPLE, type Line } from ".";

/**
 * Talk without a claim: greetings, questions about the place, comfort, answers about the call itself.
 * Whoever writes a new line has to decide: it says something about medicine or danger or tells
 * somebody what to do for a patient, then it carries a source, or it stands here.
 */
const TALK = new Set([
  "hello", "place.name", "place.home", "place.ask-somebody", "place.read", "place.right", "place.sent", "place.wrong", "place.two",
  "ask.happened", "ask.happened.again", "ask.hurt", "ask.phone.again", "self.alone", "self.age", "self.happened", "self.stay", "clear.awake",
  "calm.1", "calm.2", "calm.3", "calm.hands", "still.there", "still.there.2", "thanks", "good", "again.short",
  "people.helper", "phone.dying", "change.stopped", "end.near", "end.crew",
]);

/** What a doctor, a nurse or the crew orders. Everything else in PEOPLE is what frightened people say. */
const ORDERS = ["doctor.go-on", "doctor.swap", "crew.keep-on"];

describe("the lines of the call", () => {
  it("carry a source wherever the dispatcher claims or orders something", () => {
    for (const [id, line] of Object.entries(DISPATCHER) as [string, Line][])
      expect(Boolean(line.sources?.length), `${id}: ${line.en}`).toBe(!TALK.has(id));
    for (const id of ORDERS) expect((PEOPLE as Record<string, Line>)[id].sources?.length, id).toBeGreaterThan(0);
  });

  it("name only sources that exist, and have both languages", () => {
    for (const [id, line] of Object.entries(LINES) as [string, Line][]) {
      for (const s of line.sources ?? []) expect(SOURCES, `${id}: ${s}`).toHaveProperty(s);
      expect(line.en.trim() && line.vi.trim(), id).toBeTruthy();
      if (words(line.vi) > 3) expect(line.vi, id).toMatch(MARKS);
      expect(`${line.en}${line.vi}`, id).not.toMatch(/[—–]/);
      expect(line.vi, id).not.toMatch(/[{}]/);
    }
  });

  it("give the reasons in the situations sources that exist", () => {
    const reasons = texts({ SITUATIONS, GENERAL }).filter(({ node }) => "sources" in node);
    expect(reasons.length).toBeGreaterThan(30);
    for (const { at, node } of reasons) for (const s of node.sources as string[]) expect(SOURCES, `${at}: ${s}`).toHaveProperty(s);
  });

  it("never send a baby's helper to the belly", () => {
    for (const id of ["choke.baby", "choke.baby.chest", "choke.baby.on"] as const) expect(`${DISPATCHER[id].en} ${DISPATCHER[id].vi}`).not.toMatch(/belly|pull|bụng|giật/i);
  });
});
