"use client";

import { type ComponentProps, useState } from "react";
import { Action } from "@/ui/Action";
import { Copy } from "../parts/Copy";
import { useClassWords } from "../words";

/** Makes the link that a trainer keeps, and copies it as long as this page is open. It is told only once. */
export function KeptLink({ link, make, again = false, tone }: { link: string | null; make: () => Promise<void>; again?: boolean; tone: ComponentProps<typeof Action>["tone"] }) {
  const t = useClassWords().lead.keep;
  const [busy, setBusy] = useState(false);
  if (link)
    return (
      <Copy small={tone === "paper"} tone={tone} text={() => link}>
        {t.copy}
      </Copy>
    );
  return (
    <Action
      small={tone === "paper"}
      tone={tone}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await make();
        setBusy(false);
      }}
    >
      {again ? t.again : t.make}
    </Action>
  );
}
