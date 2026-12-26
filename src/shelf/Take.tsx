"use client";

import qrcode from "qrcode-generator";
import { useRef, useState } from "react";
import type { Card } from "@/data/shelf";
import { fitting, hashOf, type Known, pack } from "@/lib/carry";
import { keptMarks } from "@/lib/learned";
import { runs } from "@/lib/runs";
import { stays } from "@/lib/steps";
import { Action } from "@/ui/Action";
import { useLang, useWords } from "@/words";
import { at } from "@/words/address";
import styles from "./Take.module.css";

export const stepsOf = (cards: Card[]) => Object.fromEntries(cards.map((c) => [c.id, c.steps.map((s) => s.id)]));
export const known = (): Known => ({ marks: keptMarks(), runs: runs(), stays: stays() });

/** Everything somebody has learned as a code and as a link. It stands behind the #, so it passes through no server. */
export function Take({ cards, className }: { cards: Card[]; className: string }) {
  const t = useWords().shelf.take;
  const lang = useLang();
  const sheet = useRef<HTMLDialogElement>(null);
  const [made, setMade] = useState<{ link: string; code: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const open = () => {
    const here = location.origin + at(lang, "/lessons");
    const steps = stepsOf(cards);
    const all = known();
    setMade({ link: here + hashOf(pack(all, steps)), code: here + hashOf(fitting(all, steps)) });
    setCopied(false);
    sheet.current?.showModal();
  };
  const copy = async () => {
    if (!made) return;
    try {
      await navigator.clipboard.writeText(made.link);
    } catch {
      // Older browsers copy only what is selected in a field.
      const field = document.createElement("textarea");
      field.value = made.link;
      sheet.current?.append(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    setCopied(true);
  };
  return (
    <>
      <button type="button" className={className} onClick={open}>
        {t.open}
      </button>
      {/* A press beside the page of paper closes it. */}
      <dialog ref={sheet} className={styles.sheet} aria-labelledby="take-title" onClick={(e) => e.target === e.currentTarget && sheet.current?.close()}>
        <div>
          <h2 id="take-title">{t.title}</h2>
          <p>{t.line}</p>
          {made && <Code text={made.code} label={t.label} />}
          <div className={styles.outs}>
            <Action onClick={() => void copy()}>{copied ? t.copied : t.copy}</Action>
            <Action tone="floor" onClick={() => sheet.current?.close()}>
              {t.close}
            </Action>
          </div>
        </div>
      </dialog>
    </>
  );
}

function Code({ text, label }: { text: string; label: string }) {
  const code = qrcode(0, "L");
  code.addData(text);
  code.make();
  const n = code.getModuleCount();
  let path = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
  return (
    <svg className={styles.code} viewBox={`-4 -4 ${n + 8} ${n + 8}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect x="-4" y="-4" width={n + 8} height={n + 8} fill="#fff" />
      <path d={path} fill="#1d0510" />
    </svg>
  );
}
