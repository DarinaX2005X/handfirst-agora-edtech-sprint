"use client";

import { type CSSProperties, useSyncExternalStore } from "react";
import { Action } from "@/ui/Action";
import { useLang } from "@/words";
import { at, doorPath, halves, wide } from "../links";
import { Copy } from "../parts/Copy";
import { Qr } from "../parts/Qr";
import { useClassWords } from "../words";
import { Address } from "./Address";
import styles from "./Board.module.css";

const never = () => () => undefined;
export const useOrigin = () => useSyncExternalStore(never, () => location.origin, () => "");

/** The board in the classroom: where to go, what to type, and the square for phones. */
export function Board({ code, invitation, onWall, large }: { code: string; invitation: string; onWall: () => void; large?: boolean }) {
  const t = useClassWords().lead.board;
  const lang = useLang();
  const origin = useOrigin();
  const link = origin + doorPath(lang, invitation);
  return (
    <div className={styles.board} data-large={large || undefined}>
      <div className={styles.words}>
        <p>
          {t.open} <Address of={origin.replace(/^https?:\/\//, "") + at(lang, "/class")} /> {t.type}
        </p>
        <strong className={styles.code} style={{ "--wide": wide(code) } as CSSProperties}>
          {halves(code)}
        </strong>
      </div>
      <Qr text={link} label={link} className={styles.qr} />
      <div className={styles.outs}>
        <Copy tone="paper" small text={() => link}>
          {t.link}
        </Copy>
        <Action tone="wall" small onClick={onWall}>
          {t.wall}
        </Action>
      </div>
    </div>
  );
}
