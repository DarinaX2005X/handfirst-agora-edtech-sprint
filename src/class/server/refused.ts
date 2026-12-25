import type { Refusal } from "../types";

/** A request that comes to nothing, with the reason the visitor is told. */
export class Refused extends Error {
  constructor(readonly why: Refusal) {
    super(why);
  }
}
