import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement, type FunctionComponent, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { Speaks } from "@/words";
import { calendar } from "./calendar";
import { Board } from "./lead/Board";
import { Later } from "./lead/Later";
import { Sheet } from "./lead/Sheet";
import { nameless, standings } from "./insight";
import { Speeds } from "./lead/Begin";
import { Wall } from "./lead/Wall";
import { doorPath, familyPath, homeOf, keptPath, leadPath, linkIn, oncePath } from "./links";
import { fileStore } from "./server/file";
import * as g from "./server/groups";
import { answer } from "./server/guard";
import { setStore } from "./server/store";
import { join, lead, leadPass, make, me, myChange, myPass } from "./server/trial";
import type { LeadView, MyView, Person } from "./types";

/**
 * A class and a place in it are opened by keys and by nothing else. So a key may never be in anything that
 * is copied, printed, downloaded, sent to others, written into a log, or stands in an address, because a
 * browser keeps a history of those. Two links let a device in: one works once, the other one the trainer
 * keeps. Both are made by a press and hold no key of a device.
 */
const TRAINER = "T0trainerTrainerTraine";
const LEARNER = "L0learnerLearnerLearne";
const FAMILY = "F0familyFamilyFamilyFa";
const KEYS = [TRAINER, LEARNER, FAMILY];
const clean = (what: string, text: string) => {
  expect(text.length, `${what} is not empty`).toBeGreaterThan(10);
  for (const key of KEYS) expect(text.includes(key), `a key in: ${what}`).toBe(false);
};

let folder = "";
let trainer: LeadView;
let learner: MyView;
let family: MyView;
const day = new Date(Date.now() - 50 * 86_400_000).toISOString().slice(0, 10);

beforeAll(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "handfirst-leaks-"));
  setStore(fileStore(folder));
  const made = (await make({ kind: "class", key: TRAINER, name: "Tuesday", lead: "Hạnh", day, skills: ["compressions"] })) as LeadView;
  const { view } = await join(made.invitation, { key: LEARNER, name: "Tuấn" });
  learner = await myChange(`${view.place}.${LEARNER}`, { show: [{ p: "compressions", at: Date.now() - 1000, way: "camera", v: { rate: 92 } }] });
  trainer = await lead(TRAINER);
  family = (await make({ kind: "family", key: FAMILY, name: "Home", me: "Lan" })) as MyView;
});
afterAll(async () => {
  setStore(null);
  await rm(folder, { recursive: true, force: true });
});

it("holds for everything the server answers", async () => {
  clean("the trainer's view", JSON.stringify(trainer));
  clean("the learner's view", JSON.stringify(learner));
  clean("the family's view", JSON.stringify(family));
  clean("the learner's view, read again", JSON.stringify(await me(`${learner.place}.${LEARNER}`)));
});

it("holds for the calendar file and the links in it", () => {
  for (const view of [learner, family])
    for (const lang of ["en", "vi"] as const) {
      const page = `https://example.org${homeOf(lang, view)}`;
      clean("calendar", calendar("Title", "Text", page, Date.now()).replace(/\r\n /g, ""));
      expect(page).not.toContain("#");
    }
  clean("the trainer's address bar", leadPath("vi", trainer.made.toString(36)));
  clean("link of a class", doorPath("en", trainer.invitation));
  clean("invitation of a family", familyPath("vi", family.invitation!));
});

it("holds for the links that let another device in", async () => {
  const pass = await leadPass(TRAINER);
  const { link } = await g.keepLink(pass);
  clean("the link that a trainer keeps", keptPath("en", link));
  for (const [whose, own] of [["lead", pass], ["me", await myPass(`${learner.place}.${LEARNER}`)], ["me", await myPass(`${family.place}.${FAMILY}`)]] as const) {
    const path = oncePath("vi", whose, (await g.newTicket(own)).ticket);
    clean("a link for one device", path);
    expect(linkIn(path.slice(path.indexOf("#")))?.once).toBe(true);
  }
  const path = keptPath("vi", link);
  expect(linkIn(path.slice(path.indexOf("#")))).toEqual({ link, once: false });
});

it("holds for the message, the sheet, the board and the wall of the classroom", () => {
  const now = Date.now();
  const change = async () => undefined;
  const parts: [string, ReactNode][] = [
    ["message after the class", createElement(Later, { view: trainer, over: true, now, change })],
    ["message before the class", createElement(Later, { view: trainer, over: false, now, change })],
    ["sheet", createElement(Sheet, { view: trainer, now })],
    ["board", createElement(Board, { code: trainer.code, invitation: trainer.invitation, onWall: change })],
    ["wall", createElement(Wall, { view: trainer, onClose: change })],
  ];
  for (const lang of ["en", "vi"] as const)
    for (const [what, part] of parts) clean(what, renderToStaticMarkup(createElement(Speaks as FunctionComponent<{ lang: "en" | "vi"; children?: ReactNode }>, { lang }, part)));
});

it("holds for what the server writes into its log", async () => {
  const said: string[] = [];
  const log = vi.spyOn(console, "error").mockImplementation((...all) => void said.push(all.map(String).join(" ")));
  setStore({
    get: async () => { throw new Error("The store answered 500: no reason"); },
    put: async () => false,
    drop: async () => undefined,
    count: async () => 1,
  });
  const said1 = await (await answer(() => lead(TRAINER))).text();
  const said2 = await (await answer(() => me(`${learner.place}.${LEARNER}`))).text();
  setStore(fileStore(folder));
  log.mockRestore();
  expect(said).toHaveLength(2);
  clean("log", said.join("\n"));
  clean("answers", said1 + said2);
});

it("writes no name on the wall of the room, not for the eye and not for a screen reader", () => {
  const names = ["Hoa", "Dũng", "Ngân", "Khoa", "Trâm"];
  const people = names.map((name, i): Person => ({ id: `person-${i}`, name, since: 0, shown: i < 4 ? [{ p: "compressions", at: Date.now(), way: "camera", v: { rate: 88 + i } }] : [] }));
  const view = { ...trainer, people };
  const wall = renderToStaticMarkup(createElement(Wall, { view, onClose: () => undefined }));
  const scale = renderToStaticMarkup(createElement(Speeds, { of: nameless(standings(people, "compressions")[0]) }));
  expect(scale).toContain("88");
  // With names the same scale does say them, so the test would notice.
  expect(renderToStaticMarkup(createElement(Speeds, { of: standings(people, "compressions")[0] }))).toContain("Hoa");
  for (const text of [wall, scale]) for (const known of [...names, "person-"]) expect(text).not.toContain(known);
});
