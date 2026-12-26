"use client";

import { useEffect, useRef } from "react";
import { Action } from "@/ui/Action";
import { useLang } from "@/words";
import { at, doorPath, halves } from "../links";
import { Qr } from "../parts/Qr";
import type { LeadView } from "../types";
import { useClassWords } from "../words";
import { useOrigin } from "./Board";
import styles from "./Wall.module.css";

/** The code as large as the screen, for a projector. No name of a learner is ever on it. */
export function Wall({ view, onClose }: { view: LeadView; onClose: () => void }) {
  const t = useClassWords().lead;
  const lang = useLang();
  const origin = useOrigin();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    d.showModal();
    d.requestFullscreen?.().catch(() => undefined);
    return () => {
      if (document.fullscreenElement) void document.exitFullscreen();
      d.close();
    };
  }, []);
  const link = origin + doorPath(lang, view.invitation);
  const practised = view.people.filter((p) => p.shown.length).length;
  return (
    <dialog ref={dialog} className={styles.wall} onCancel={onClose} aria-label={t.board.wall}>
      <h2>{view.name}</h2>
      <div className={styles.middle}>
        <div>
          <p>
            {t.board.open} <b>{origin.replace(/^https?:\/\//, "") + at(lang, "/class")}</b> {t.board.type}
          </p>
          <strong>{halves(view.code)}</strong>
        </div>
        <Qr text={link} label={link} className={styles.qr} />
      </div>
      <footer>
        <p aria-live="polite">{view.people.length === 0 ? t.none : practised ? t.practised(practised, view.people.length) : t.joined(view.people.length)}</p>
        <Action tone="paper" onClick={onClose}>
          {t.board.close}
        </Action>
      </footer>
    </dialog>
  );
}
