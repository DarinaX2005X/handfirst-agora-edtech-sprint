"use client";

import { type ComponentProps, useRef, useState } from "react";
import { Action } from "@/ui/Action";
import { useClassWords } from "../words";

/** Without https a browser keeps the clipboard to itself, so there the old way has to do. */
async function put(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const done = document.execCommand("copy");
    area.remove();
    return done;
  }
}

type Props = Omit<ComponentProps<typeof Action>, "onClick"> & { text: () => string; onDone?: () => void };

/** A button that copies, and says at its own place that it has. */
export function Copy({ text, onDone, children, ...rest }: Props) {
  const t = useClassWords();
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  return (
    <Action
      {...rest}
      onClick={async () => {
        if (!(await put(text()))) return;
        setDone(true);
        onDone?.();
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setDone(false), 2200);
      }}
    >
      {/* Both texts keep their place, so the button does not change its width. */}
      <span style={{ display: "inline-grid", justifyItems: "center" }}>
        <span style={{ gridArea: "1 / 1", visibility: done ? "hidden" : undefined }}>{children}</span>
        <span style={{ gridArea: "1 / 1", visibility: done ? undefined : "hidden" }} aria-live="polite">
          {done ? t.copied : " "}
        </span>
      </span>
    </Action>
  );
}
