import type { SourceId } from "./sources";

/** Emergency numbers for an ambulance. A country is added only together with a source. */
export const NUMBERS = [
  { id: "vn", number: "115", source: "gov-vietnam" },
  { id: "eu", number: "112", source: "eu-112" },
  { id: "uk", number: "999", source: "nhs-call" },
  { id: "kz", number: "103", source: "gov-kazakhstan" },
] as const satisfies { id: string; number: string; source: SourceId }[];

export type Country = (typeof NUMBERS)[number]["id"];
