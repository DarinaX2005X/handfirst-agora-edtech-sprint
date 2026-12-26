import { amendJoined, belong, type Joined } from "../mine";
import type { MyView } from "../types";

const about = (v: MyView) => ({ kind: v.kind, name: v.name, lead: v.lead, me: v.me.name, ends: v.ends, shown: v.me.shown.map((s) => `${s.p} ${s.at}`) });

/** Somebody has joined, or has said that a place is theirs: from now on this device holds the key to it. */
export const remember = (token: string, door: string, v: MyView) => belong({ ...about(v), token, place: v.place, door } satisfies Joined);

/** News about a place that this device holds already. When it was left meanwhile, nothing comes back. */
export const refresh = (token: string, v: MyView) => amendJoined(token, about(v));
