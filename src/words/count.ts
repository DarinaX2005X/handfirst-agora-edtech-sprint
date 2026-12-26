/** The words that follow a number on this site, and how they sound after one. */
const ONE: Record<string, string> = {
  seconds: "second",
  minutes: "minute",
  days: "day",
  weeks: "week",
  years: "year",
  pushes: "push",
  blows: "blow",
  pulls: "pull",
  people: "person",
  devices: "device",
  learners: "learner",
  tasks: "task",
};
const ACTS: Record<string, string> = { " were": " was", " are": " is", " have": " has", " lay": " lay" };
const AFTER_ONE = new RegExp(`(?<![\\d.,])1 (${Object.keys(ONE).join("|")})\\b( were| are| have| lay)?`, "g");

/** "1 seconds" becomes "1 second" and "1 pushes were" becomes "1 push was". Vietnamese has no plural and stays as it is. */
export function agree(text: string): string {
  return text.replace(AFTER_ONE, (_, word: string, act?: string) => `1 ${ONE[word]}${act ? ACTS[act] : ""}`).replace(/(?<![\d.,])1 times\b/g, "once");
}

/** The words after a number that stands in an element of its own: `unit(1, "pushes left")` is "push left". */
export function unit(n: number, words: string): string {
  return agree(`${n} ${words}`).slice(`${n} `.length);
}
