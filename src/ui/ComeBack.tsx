"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { comesBack, keep, left } from "@/lib/left";

/** So long the place is held while the page builds itself up, in milliseconds. */
const HOLD = 2600;

/** The way back in the browser shows the page one left, at the place where one left it. */
export function ComeBack() {
  const path = usePathname();
  const router = useRouter();
  const shown = useRef(path);
  /** Set between the press on "back" and the moment in which the old page stands there again. */
  const going = useRef<{ y: number } | null>(null);
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => {
    const note = () => {
      if (!going.current && !stop.current) keep("y", scrollY);
    };
    const back = (e: PopStateEvent) => {
      comesBack();
      stop.current?.();
      if (location.pathname === shown.current) return;
      going.current = { y: left<number>("y") ?? 0 };
      // An entry that a plain link has made is unknown to the router, and it would change nothing but the address.
      if (!e.state) router.replace(location.href, { scroll: false });
    };
    addEventListener("scroll", note, { passive: true });
    addEventListener("popstate", back);
    return () => {
      removeEventListener("scroll", note);
      removeEventListener("popstate", back);
    };
  }, [router]);

  useLayoutEffect(() => {
    const again = shown.current === path ? undefined : going.current;
    shown.current = path;
    going.current = null;
    if (again) stop.current = hold(again.y, () => (stop.current = null));
  }, [path]);
  // A page that is loaded again, or to which one returns from another site.
  useEffect(() => {
    const y = left<number>("y");
    if (y) stop.current = hold(y, () => (stop.current = null));
    return () => stop.current?.();
  }, []);
  return null;
}

/** The page grows while it is built. Until it is high enough, and as long as the visitor does nothing, the place is held. */
function hold(y: number, over: () => void): () => void {
  const until = performance.now() + HOLD;
  const signs = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
  let frame = 0;
  const end = () => {
    cancelAnimationFrame(frame);
    for (const s of signs) removeEventListener(s, end);
    over();
  };
  const step = () => {
    if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: "instant" });
    if (performance.now() > until) return end();
    frame = requestAnimationFrame(step);
  };
  for (const s of signs) addEventListener(s, end, { passive: true });
  step();
  return end;
}
