import type { SourceId } from "./sources";

/**
 * Numbers for an ambulance: the home market first, then the places where most people live.
 * A place is added only together with an official source.
 */
export const NUMBERS = [
  { id: "vn", number: "115", source: "gov-vietnam" },
  { id: "in", number: "112", source: "gov-india" },
  { id: "cn", number: "120", source: "gov-china" },
  { id: "us", number: "911", source: "gov-usa" },
  { id: "eu", number: "112", source: "eu-112" },
  { id: "id", number: "118", source: "gov-indonesia" },
  { id: "pk", number: "1122", source: "gov-pakistan" },
  { id: "ng", number: "112", source: "gov-nigeria" },
  { id: "br", number: "192", source: "gov-brazil" },
  { id: "bd", number: "999", source: "gov-bangladesh" },
  { id: "ru", number: "112", source: "gov-russia" },
  { id: "mx", number: "911", source: "gov-mexico" },
] as const satisfies { id: string; number: string; source: SourceId }[];

export type Country = (typeof NUMBERS)[number]["id"];
