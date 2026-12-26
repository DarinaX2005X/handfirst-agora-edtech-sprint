/** Plays an emergency with true answers and prints it: npx tsx scripts/call/play.ts <en|vi> <situation> [seed] */
import { createCall } from "@/call";
import type { Choice } from "@/call";
const [lang, id, seedy] = [process.argv[2] as "en" | "vi", process.argv[3], Number(process.argv[4] ?? 1)];
(async () => {
  let seed = seedy > 1e6 ? seedy : (seedy * 7919 * 104729) % 2147483647;
  const call = createCall({ lang, situation: id, now: () => 0, random: () => (seed = (seed * 16807) % 2147483647) / 2147483647 });
  call.onEvent((e) => { if (e.type === "dispatcher") console.log("  D ", e.utterance.text); if (e.type === "scene") console.log("  *", e.text); });
  call.start();
  for (let i = 0; i < 40 && !call.state.mayHangUp; i++) {
    const { offered } = call as unknown as { offered: Choice[] };
    const says = (r: RegExp) => offered.findIndex((c) => c.worth === "good" && r.test(c.text.en));
    const n = [call.state.choices.findIndex((c) => c.news), says(/doing it|Nothing has changed/), says(/^(?!I do not know yet|I look at the sign)/), says(/I do not know yet/), 0].find((k) => k >= 0)!;
    console.log(`  ? ${call.state.asks}: ${call.state.choices.map((c, k) => (k === n ? "[" + c.text + "]" : c.text)).join(" | ")}`);
    await call.choose(call.state.choices[n].id);
  }
  call.hangUp(); if (call.state.stage !== "ended") call.hangUp();
  const r = call.state.review!; console.log(JSON.stringify({ place: r.place, cost: r.cost, weakest: r.weakest, facts: r.facts }, null, 0));
})();
