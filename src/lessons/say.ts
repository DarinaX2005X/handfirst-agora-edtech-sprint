import type { SourceId } from "@/data/sources";
import type { Said, Text } from "./types";

/** English first, Vietnamese second. */
export const text = (en: string, vi: string): Text => ({ en, vi });

/** A medical sentence cannot be written without a source. */
export const said = (en: string, vi: string, ...sources: [SourceId, ...SourceId[]]): Said => ({ en, vi, sources });
