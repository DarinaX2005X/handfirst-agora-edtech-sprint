import { PRACTICES } from "@/practice/info";
import type { Lesson, Said, Task, Text } from "./types";

/** Words a minute, for somebody who reads on a screen and looks at a picture in between. */
const READS = 200;
/** Seconds to get the cushion, read what it needs and stand the device up, before the practice begins. */
const PREPARES = 60;

const words = (...texts: (Text | Said | undefined)[]) => texts.reduce((n, t) => n + (t ? t.en.split(/\s+/).length : 0), 0);

/** What one reads in a task, and the seconds one is busy with it besides. */
function busy(task: Task): { read: number; seconds: number } {
  switch (task.kind) {
    case "look":
      return { read: 0, seconds: 3 };
    case "act":
      return { read: words(task.act, task.done), seconds: 3 * task.times };
    case "dial":
      return { read: words(task.done), seconds: 5 };
    case "tell":
      return { read: task.rounds.reduce((n, r) => n + words(r.right), 0), seconds: 7 * task.rounds.length };
    case "react":
      return { read: task.rounds.reduce((n, r) => n + words(r.right), 0), seconds: 5 * task.rounds.length };
    case "place":
      return { read: words(task.done), seconds: 10 };
    case "depth":
      return { read: words(task.done), seconds: 4 * task.times };
    case "pace":
      return { read: words(task.done), seconds: 2 * task.seconds };
    case "hold":
      return { read: words(task.done), seconds: task.seconds + 3 };
    case "strike":
      return { read: words(task.done), seconds: 2 * task.times };
    case "choose":
      return { read: task.options.reduce((n, o) => n + words(o.text) + (o.right ? words(o.say) : 0), 0), seconds: 4 };
    case "order":
      return { read: words(...task.items, task.done), seconds: 3 * task.items.length };
  }
}

/** About how long a lesson takes, its practice at the end included: calculated from its own words and tasks, in whole minutes. */
export function minutes(lesson: Lesson): number {
  let read = 0;
  let does = 0;
  for (const s of lesson.steps) {
    const b = busy(s.task);
    read += words(s.title, s.line, s.must) + b.read;
    does += b.seconds;
  }
  const practice = (PRACTICES as Record<string, { length: number | null } | undefined>)[lesson.id];
  if (practice) does += PREPARES + (practice.length ?? 30_000) / 1000;
  return Math.max(1, Math.round(read / READS + does / 60));
}
