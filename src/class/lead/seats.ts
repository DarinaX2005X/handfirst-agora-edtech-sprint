import { daysTo, latest, measured, MONTH, notYet } from "../insight";
import type { Named } from "../parts/Room";
import type { Person } from "../types";

const DAY = 86_400_000;

/** Nobody is in the room yet, and one cushion waits. */
export const WAITING: Named[] = [{ id: "nobody", name: "", is: "away", rate: null, good: true }];

/** How somebody sits in the room: pushing, sitting back when the last practice is long ago, or not there yet. */
export function seatOf(person: Person, day: string | null, now: number): Named {
  const last = latest(person);
  const over = day !== null && daysTo(day, now) < 0;
  const judged = [...person.shown].sort((a, b) => b.at - a.at).find(measured);
  const rate = [...person.shown].sort((a, b) => b.at - a.at).find((s) => s.v.rate !== undefined)?.v.rate ?? null;
  return {
    id: person.id,
    name: person.name,
    is: !last ? "away" : over && now - last.at > MONTH * DAY ? "resting" : "pushing",
    rate,
    good: judged ? notYet(judged).length === 0 : last ? null : true,
  };
}
