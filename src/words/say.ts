"use client";

import { sayVi } from "@/lessons/practice-vi";
import { say } from "@/practice/words";
import { useLang } from "./index";

/** The words for every code of the practices, in the language of the page. */
export function useSay() {
  return useLang() === "vi" ? sayVi : say;
}
