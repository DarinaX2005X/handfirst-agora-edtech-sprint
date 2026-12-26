import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Lab } from "./Lab";

export const metadata: Metadata = { title: "Practice lab", robots: { index: false } };

const HERE = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/** A workshop for trying the practices, not a page for visitors: open on this computer, elsewhere only by a setting. */
export default async function Page() {
  const host = (await headers()).get("host") ?? "";
  const open = process.env.HANDFIRST_LAB === "open" || (!process.env.VERCEL && HERE.test(host));
  if (!open) notFound();
  return <Lab />;
}
