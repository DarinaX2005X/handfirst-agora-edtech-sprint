const KEY = "handfirst.team.1";

/** The best round of these people on this device, before this one. */
export function best(team: string, still: number): number | null {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, number>;
    const before = all[team] ?? null;
    if (before === null || still < before) localStorage.setItem(KEY, JSON.stringify({ ...all, [team]: still }));
    return before;
  } catch {
    return null;
  }
}

/** It stands under the names of the people, so it goes when somebody lets go of the group on this device. */
export function forgetBest() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was kept, so nothing has to go.
  }
}
