"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { at } from "./address";
import { useLang } from "./index";

/** A link inside the site that stays in the language of the page. Written like a Link: <Way href="/call">. */
export function Way({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  return <Link href={at(useLang(), href)} {...rest} />;
}
