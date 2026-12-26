import { belong, mine } from "../mine";
import type { MyView } from "../types";

/** Remembers on this device that somebody belongs to a class, with everything a later practice needs to know. */
export function remember(token: string, door: string, v: MyView) {
  const known = mine().joined.find((x) => x.place === v.place);
  belong({
    ...known,
    token,
    place: v.place,
    door: v.invitation ?? (door === "me" && known ? known.door : door),
    kind: v.kind,
    name: v.name,
    lead: v.lead,
    me: v.me.name,
    ends: v.ends,
    shown: v.me.shown.map((s) => `${s.p} ${s.at}`),
  });
}
