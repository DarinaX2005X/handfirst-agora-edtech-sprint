import type { Text } from "@/lessons/types";
import type { SourceId } from "./sources";

interface Place {
  id: string;
  number: string;
  source: SourceId;
  /** A second number that brings an ambulance there, and what has to be known about it. Nobody who dials it is wrong. */
  also?: { number: string; note: Text; sources: readonly SourceId[] };
}

/**
 * Numbers for an ambulance: the home market first, then the places where most people live.
 * A place is added only together with an official source.
 */
export const NUMBERS = [
  {
    id: "vn",
    // 115 goes on. Circular 42/2026/TT-BYT sends every medical call to 113 on to medical staff; the provinces have until
    // 1 July 2027 to name them, so 115 stays the first number here until the three numbers have become one.
    number: "115",
    source: "gov-vietnam",
    also: {
      number: "113",
      note: { en: "In Vietnam you can call 113 for an ambulance as well since November 2026, and one number for everything is planned.", vi: "Ở Việt Nam, từ tháng 11 năm 2026 gọi 113 cũng được cấp cứu, và sau này sẽ gộp lại còn một số chung." },
      sources: ["vietnam-113", "sggp-113"],
    },
  },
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
] as const satisfies readonly Place[];

export type Country = (typeof NUMBERS)[number]["id"];

const PLACES: readonly (Place & { id: Country })[] = NUMBERS;
export const placeOf = (country: Country) => PLACES.find((n) => n.id === country)!;
/** The country a source is about, when that is all its title says. Then the page names it in its own language. */
export const countryOf = (source: SourceId): Country | undefined => PLACES.find((n) => n.source === source && n.id !== "eu")?.id;
/** Where this number brings an ambulance. */
export const placesOf = (number: string) => PLACES.filter((n) => n.number === number || n.also?.number === number);
/** Every number that brings one somewhere. */
export const DIALLED: readonly string[] = PLACES.flatMap((n) => (n.also ? [n.number, n.also.number] : [n.number]));
