import type { Review } from "@/call/review";
import type { FactId } from "@/call/types";

/** Without these three nobody can be helped over the phone. */
const NEEDED: FactId[] = ["place", "awake", "breathing"];

/**
 * Whether the ambulance could really help: it knew the place, and neither waking nor breathing was told wrongly
 * or never. Where nobody is ill the operator does not ask for them, and then they do not count.
 */
export function helped(review: Review): boolean {
  if (review.placeAfter === null) return false;
  return review.facts.every((f) => f.right !== false && !(f.when === "never" && NEEDED.includes(f.fact)));
}
