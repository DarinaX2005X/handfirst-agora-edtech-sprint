import type { EmergencyId } from "@/shared/types";
import type { Truth } from "./schema";
import { arrest } from "./arrest";
import { bleeding } from "./bleeding";
import { choking } from "./choking";

/** The truths written so far. */
export const TRUTHS: Partial<Readonly<Record<EmergencyId, Truth>>> = { arrest, choking, bleeding };

export * from "./schema";
export { STATES } from "./states";
export { stateOf } from "./state-of";
export { judge, type DeedLog, type Judged, type Remark } from "./judge";
export { HAND_LINE_NAMES } from "./common";
