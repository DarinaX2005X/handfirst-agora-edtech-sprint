/**
 * Calls made of sentences in any order: nobody speaks like this, but whatever comes, the dispatcher must not
 * break down and must not say what never fits. `npx tsx scripts/call/storm.ts en 400`
 */
import { readFileSync } from "node:fs";
import { createCall } from "../../src/call";
import type { Lang } from "../../src/call/types";

const lang = (process.argv[2] ?? "en") as Lang;
const calls = Number(process.argv[3] ?? 300);
const dir = "src/call/understand/sentences/";
// Never the ones that are kept aside.
const texts = ["build", "own", "more"].flatMap((f) => readFileSync(`${dir}${f}-${lang}.jsonl`, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).text as string));
let seed = 7;
const random = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const PUSH = /^heart\.(2|3|4|baby|baby\.lay|child|count|on|swap)$/;
const found = new Map<string, string[]>();
const note = (kind: string, log: string[]) => found.set(kind, [...(found.get(kind) ?? []), log.slice(-6).join("\n")]);

for (let i = 0; i < calls; i++) {
  const call = createCall({ lang, situation: null, now: () => 0 });
  const log: string[] = [];
  let lines: string[] = [];
  let last = "";
  let same = 0;
  call.onEvent((e) => {
    if (e.type !== "dispatcher") return;
    lines = e.utterance.parts.flatMap((p) => ("id" in p ? [p.id as string] : []));
    log.push(`  D  ${e.utterance.text}`);
    same = e.utterance.text === last ? same + 1 : 0;
    last = e.utterance.text;
  });
  call.start();
  try {
    await call.say(lang === "en" ? "44 park road" : "số 16 đường lê lợi quận 1");
    for (let k = 0; k < 8 && !call.state.mayHangUp; k++) {
      const text = texts[Math.floor(random() * texts.length)];
      log.push(`  L  ${text}`);
      await call.say(text);
      const m = (call as unknown as { mind: { known: Record<string, { value: unknown } | undefined>; plan: string | null; self: boolean } }).mind;
      const awake = m.known.awake?.value;
      const breath = m.known.breathing?.value;
      if (!lines.length) note("says nothing", log);
      if (lines.some((l) => PUSH.test(l)) && awake === "yes") note("pushes on somebody who is awake", log);
      if (lines.some((l) => PUSH.test(l)) && breath === "normal") note("pushes on somebody who breathes normally", log);
      if (lines.some((l) => /^side\.(1|baby|pregnant)$/.test(l)) && (breath === "none" || breath === "odd")) note("rolls somebody who does not breathe", log);
      if (lines.some((l) => /^choke\.(back|pull|child|baby)/.test(l)) && awake === "no") note("hits somebody who has passed out", log);
      if (lines.some((l) => PUSH.test(l) || l.startsWith("ask.awake")) && m.self) note("speaks to the caller as if somebody else was ill", log);
      if (lines.includes("may.drink.yes") && awake === "no") note("gives a drink to somebody who is not awake", log);
      if (lines.length > 6) note("says too much at once", log);
      if (same >= 2) note("the same words three times", log);
    }
  } catch (e) {
    note(`breaks: ${(e as Error).message}`, log);
  }
}
for (const [kind, list] of found) console.log(`${kind}: ${list.length}\n${list.slice(0, 2).join("\n  --\n")}\n`);
console.log(`${lang}: ${calls} calls, ${[...found.values()].reduce((n, l) => n + l.length, 0)} findings`);
