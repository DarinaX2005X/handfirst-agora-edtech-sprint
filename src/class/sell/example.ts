import type { Person, Shown } from "../types";

export type Moment = "week" | "eve" | "later";

const DAY = 86_400_000;
const NAMES = ["Hoa", "Dũng", "Ngân", "Khoa", "Trâm", "Vinh", "Oanh", "Thắng", "Quyên", "Tín", "Hiền", "Lộc", "Phượng", "Đạt", "Xuân", "Nghĩa", "Loan", "Hùng", "Bích", "Tâm"];
const RATES = [92, 108, 88, 95, 113, 90, 104, 94, 86, 117, 93, 91, 106, 89, 96, 111, 94];

const push = (at: number, rate: number): Shown => ({
  p: "compressions",
  at,
  way: "camera",
  v: { count: 60 + (rate % 13) * 3, rate, "longest-pause": rate === 95 || rate === 111 ? 2.6 : 0.6, "straight-arms": 165 },
});

/** Twenty people who do not exist, at three moments of a class. The page says that they are an example. */
export function example(moment: Moment, now: number): { people: Person[]; day: string } {
  const day = new Date(now + (moment === "week" ? 7 : moment === "eve" ? 1 : -92) * DAY);
  const people = NAMES.map((name, i): Person => {
    const shown: Shown[] = [];
    if (moment === "week" && [1, 4, 9, 12].includes(i)) shown.push(push(now - DAY, RATES[i]));
    if (moment === "eve" && i < RATES.length) shown.push(push(now - (1 + (i % 5)) * DAY, RATES[i]));
    if (moment === "later" && i < 19) shown.push(push(now - (i % 5 < 2 ? 50 + i : 4 + i) * DAY, i % 4 === 0 ? 95 : 102 + (i % 9) * 2));
    return { id: `example ${i}`, name, since: now, shown };
  });
  return { people, day: `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}` };
}
