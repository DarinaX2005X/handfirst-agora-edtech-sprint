import type { Now } from "./drill";
import type { TeamWords } from "./words";

export type Tone = "go" | "still" | "away";
export interface Order {
  /** One thing, large enough to be read from the cushion. */
  title: string;
  line?: string;
  tone: Tone;
}

/** The one thing to say now. What cannot wait comes first. */
export function orderNow(now: Now, name: (id: string) => string, t: TeamWords["now"], rate: number | null, unit: string): Order {
  const pusher = name(now.pusher);
  const next = name(now.next);
  const fetcher = name(Object.keys(now.jobs).find((id) => now.jobs[id] === "fetch") ?? now.next);
  if (now.phase === "first") return { title: t.first(pusher), line: undefined, tone: "still" };
  if (now.phase === "away") return now.buttons.length ? { title: t.shock(fetcher), line: t.awayLine(fetcher), tone: "away" } : { title: t.away, line: t.awayLine(fetcher), tone: "away" };
  if (now.change === 0) return { title: t.change(next), tone: now.still ? "still" : "go" };
  if (now.still !== null) return now.shocked ? { title: t.after(pusher), tone: "still" } : { title: t.stands, line: t.first(pusher), tone: "still" };
  if (now.change !== null && now.change <= 3200) return { title: t.count(pusher), tone: "go" };
  if (now.fetch === "laying") return { title: t.lay(fetcher), line: t.layLine(pusher), tone: "go" };
  if (now.change !== null) return { title: t.ready(next), line: t.readyLine, tone: "go" };
  if (now.wait) return { title: t.alone(pusher, name(now.wait)), tone: "go" };
  const line = rate === null ? undefined : rate < 97 ? t.faster : rate > 123 ? t.slower : `${rate} ${unit}`;
  return { title: t.pushing(pusher), line, tone: "go" };
}
