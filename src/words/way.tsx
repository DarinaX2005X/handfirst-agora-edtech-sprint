"use client";

import Link from "next/link";
import { type ComponentProps, useSyncExternalStore } from "react";
import { onStanding, stands } from "@/lib/stands";
import { at } from "./address";
import { useLang } from "./index";

/** True once the page stands. For what belongs far below and may come after the first look. */
export const useStanding = () => useSyncExternalStore(onStanding, stands, () => false);

/**
 * A link inside the site that stays in the language of the page. Written like a Link: <Way href="/call">.
 * The page behind it is fetched ahead, but only when this one stands: until then the network belongs to it alone.
 */
export function Way({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const ready = useStanding();
  return <Link href={at(useLang(), href)} prefetch={ready ? undefined : false} {...rest} />;
}
