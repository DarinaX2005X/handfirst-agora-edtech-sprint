"use client";

import { createContext, useContext, useEffect, useRef } from "react";

/** What a task can do next by itself, such as showing the next example. It stands on the large button of the bar, where one always finds the way on. */
export interface Offer {
  label: string;
  go: () => void;
}
export const Bar = createContext<(offer: Offer | null) => void>(() => undefined);

export function useOffer(label: string | null, go: () => void): void {
  const tell = useContext(Bar);
  const now = useRef(go);
  useEffect(() => {
    now.current = go;
  });
  useEffect(() => {
    if (label === null) return;
    tell({ label, go: () => now.current() });
    return () => tell(null);
  }, [label, tell]);
}
