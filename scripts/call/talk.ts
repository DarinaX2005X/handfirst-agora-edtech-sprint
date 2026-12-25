import { createCall } from "@/call";
import type { Lang } from "@/call";

// tsx scripts/call/talk.ts en father "first sentence" "second" ...     plays a call in the terminal
// a line "#1" takes the first of the offered choices, "." is silence
const [lang, id, ...lines] = process.argv.slice(2) as [Lang, string, ...string[]];
const call = createCall({ lang, situation: id === "free" ? null : id });
call.onEvent((e) => {
  if (e.type === "dispatcher") console.log(`  D  ${e.utterance.text}`);
  if (e.type === "scene") console.log(`  *  ${e.text}`);
});
call.start();
// "good", "weak" or "bad" alone plays the whole call with such choices
if (["good", "weak", "bad"].includes(lines[0])) {
  for (let i = 0; i < 30 && !call.state.mayHangUp; i++) {
    const offered = (call as unknown as { offered: { worth: string }[] }).offered;
    const n = Math.max(0, offered.findIndex((c) => c.worth === lines[0]));
    if (!call.state.choices[n]) break;
    console.log(`  L  [${call.state.choices[n].text}]`);
    await call.choose(call.state.choices[n].id);
  }
  lines.length = 0;
}
for (const l of lines) {
  if (l === ".") {
    console.log("  L  (silence)");
    call.quiet();
    continue;
  }
  if (l.startsWith("#")) {
    const c = call.state.choices[Number(l.slice(1)) - 1];
    if (!c) continue;
    console.log(`  L  [${c.text}]`);
    await call.choose(c.id);
  } else {
    console.log(`  L  ${l}`);
    await call.say(l);
  }
}
console.log("choices:", call.state.choices.map((c) => c.text));
console.log("facts:", call.state.facts.map((f) => `${f.fact}: ${f.short}`));
call.hangUp();
call.hangUp();
console.log(JSON.stringify(call.state.review, null, 1));
