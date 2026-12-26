import { preload } from "react-dom";
import { FIGURES } from "./figures.version";

export type FigureName = "lan" | "minh" | "minh-bare" | "nam" | "mai" | "heart" | "brain";

/**
 * Asks for the figures of a page together with the page itself, so that none waits for the turn of its section.
 * They are large, so the code with which the page begins goes first.
 */
export function early(...names: FigureName[]) {
  for (const name of names) preload(`/figures/${name}.bin?v=${FIGURES}`, { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });
}
