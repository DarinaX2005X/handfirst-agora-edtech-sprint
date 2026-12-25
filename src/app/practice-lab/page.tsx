import type { Metadata } from "next";
import { Lab } from "./Lab";

export const metadata: Metadata = { title: "Practice lab", robots: { index: false } };

export default function Page() {
  return <Lab />;
}
