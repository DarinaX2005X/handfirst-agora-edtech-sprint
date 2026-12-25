"use client";

import type { PracticeResult } from "@/practice/types";

/** After a practice: whether this result may be shown to the class or the family. Nothing for people who are in none. */
export function Offer({ result }: { result: PracticeResult }) {
  void result;
  return null;
}
