const LONG = 16;
const signs = (text: string) => [...text].length;

function short(name: string): string {
  if (signs(name) <= LONG) return name;
  let out = "";
  for (const word of name.split(" ")) {
    const more = out ? `${out} ${word}` : word;
    if (signs(more) >= LONG) break;
    out = more;
  }
  return `${out || [...name].slice(0, LONG - 1).join("")}…`;
}

/**
 * The names as they stand on the wall while a team works: short enough to be read from two metres and to
 * leave the people in sight. Two people who would be called the same get their last name instead, because
 * nobody may wonder who is meant.
 */
export function called(names: readonly string[]): string[] {
  const all = names.map(short);
  const once = (list: string[], x: string) => list.filter((y) => y === x).length === 1;
  const last = names.map((n) => n.split(" ").at(-1)!);
  return names.map((name, i) => {
    if (all[i] === name || once(all, all[i])) return all[i];
    return signs(last[i]) <= LONG && once(last, last[i]) && !all.includes(last[i]) ? last[i] : name;
  });
}
