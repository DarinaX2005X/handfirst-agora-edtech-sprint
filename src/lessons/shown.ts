import type { FindingId, PracticeId, PracticeResult } from "@/practice/types";
import { agree } from "@/words/count";
import type { Text } from "./types";

/**
 * What somebody else has done in an example, in two lines and in the third person: what was right, and what the
 * learner can do better. He has only watched, so nothing here praises or corrects him.
 */
const PUSHED: readonly PracticeId[] = ["compressions", "child-compressions", "baby-compressions"];

/** Whole numbers for counts, speeds and long times, one digit behind the comma for short times. */
const round = (v: number) => (v < 10 ? Math.round(v * 10) / 10 : Math.round(v));
const both = (en: string, vi: string, numbers: Record<string, number> = {}): Text => {
  const fill = (s: string, comma: string) => Object.entries(numbers).reduce((t, [k, v]) => t.replaceAll(`{${k}}`, `${round(v)}`.replace(".", comma)), s);
  return { en: agree(fill(en, ".")), vi: fill(vi, ",") };
};
const join = (a: Text, b: Text): Text => ({ en: `${a.en} ${b.en}`, vi: `${a.vi} ${b.vi}` });

export function shown(result: PracticeResult): Text[] {
  const find = (id: FindingId) => result.findings.find((f) => f.id === id);
  const v = (id: FindingId) => find(id)?.value ?? null;
  const is = (id: FindingId, verdict: "good" | "not-yet") => find(id)?.verdict === verdict;
  const n = Math.round(v("count") ?? result.reps.length);

  if (PUSHED.includes(result.practice) || (result.practice === "defibrillator-round" && v("time-to-shock") === null)) {
    const rate = v("rate"), pause = v("longest-pause");
    const how: [string, string] = is("straight-arms", "good") ? [", with straight arms", ", hai tay thẳng"] : result.practice === "child-compressions" && v("hands") === 1 ? [" with one hand", " bằng một tay"] : ["", ""];
    // Only who stayed in the rhythm has kept a speed.
    const first =
      rate !== null && !is("in-rhythm", "not-yet")
        ? both(`She kept {rate} pushes a minute${how[0]}.`, `Chị ấy giữ {rate} lần mỗi phút${how[1]}.`, { rate })
        : both(`She pushed {n} times${how[0]}.`, `Chị ấy ép {n} lần${how[1]}.`, { n });
    const second: Text[] = [];
    if (is("in-rhythm", "not-yet")) {
      const off = (q: string) => result.reps.filter((r) => r.quality === q).length;
      second.push(off("too-fast") >= off("too-slow") ? both("For a while she was too fast.", "Có lúc chị ấy ép nhanh quá.") : both("For a while she was too slow.", "Có lúc chị ấy ép chậm quá."));
    }
    if (is("longest-pause", "not-yet") && pause) second.push(both("Once she rested for {pause} seconds.", "Có lần chị ấy ngưng tới {pause} giây.", { pause }));
    if (!second.length && pause === 0) second.push(both("She did not stop once.", "Chị ấy không ngưng lần nào."));
    return second.length ? [first, second.reduce(join)] : [first];
  }

  if (result.practice === "defibrillator-round") {
    const shock = v("time-to-shock")!, again = v("restart");
    const first = both("The shock came {shock} seconds after her last push.", "Ép lần cuối xong {shock} giây thì có cú sốc.", { shock });
    return [
      again ? join(first, both("{again} seconds later she pushed again.", "Sốc xong {again} giây thì chị ấy ép lại.", { again })) : first,
      ...(is("hands-off", "not-yet")
        ? [both("Her hands were still on the cushion when the shock was due.", "Tới lúc sốc mà tay chị ấy vẫn còn trên gối.")]
        : is("pad-places", "good")
          ? [both("Both pads were in the right places.", "Hai miếng dán đều đúng chỗ.")]
          : []),
    ];
  }

  if (result.practice === "wound-pressure") {
    const s = v("held-time") ?? result.lasted / 1000, left = v("lifted");
    return [
      is("hands", "good") ? both("She pressed with both hands for {s} seconds.", "Chị ấy đè bằng hai tay được {s} giây.", { s }) : both("She pressed for {s} seconds.", "Chị ấy đè được {s} giây.", { s }),
      ...(left === null
        ? []
        : left === 0
          ? [both("Her hands did not leave the place once.", "Tay chị ấy không rời chỗ đó lần nào.")]
          : [left === 1 ? both("Once her hands left the place.", "Có một lần tay chị ấy rời ra.") : both("Her hands left the place {left} times.", "Tay chị ấy rời ra {left} lần.", { left })]),
    ];
  }

  const swung = v("swung"), pats = swung === null ? 0 : n - swung;
  return [
    both("She gave {n} blows, each one by itself.", "Chị ấy vỗ {n} cái, cái nào ra cái đó.", { n }),
    ...(swung === null
      ? []
      : pats <= 0
        ? [both("Each one came with a real swing.", "Cái nào cũng vung tay thật.")]
        : [pats === 1 ? both("One of them was only a pat.", "Trong đó có một cái chỉ là vỗ nhẹ.") : both("{pats} of them were only pats.", "Trong đó có {pats} cái chỉ là vỗ nhẹ.", { pats })]),
  ];
}
