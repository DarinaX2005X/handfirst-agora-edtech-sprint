"use client";

import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { Action } from "@/ui/Action";
import { Switch } from "@/ui/Switch";
import { useLang } from "@/words";
import { nameless, ROOM, standings } from "../insight";
import { at, doorPath, halves, wide } from "../links";
import { Qr } from "../parts/Qr";
import type { LeadView } from "../types";
import { useClassWords } from "../words";
import { Bars, Beat, ends, Speeds } from "./Begin";
import { useOrigin } from "./Board";
import { Address } from "./Address";
import styles from "./Wall.module.css";

type What = "code" | "begin";

/**
 * As large as the screen, for a projector: the code to come in with, or what most of the class does not get
 * right yet and what the trainer says about it. The page behind it takes every name away for as long as this
 * is open, and here none is ever written.
 */
export function Wall({ view, onClose }: { view: LeadView; onClose: () => void }) {
  const t = useClassWords().lead;
  const dialog = useRef<HTMLDialogElement>(null);
  const begin = useMemo(() => {
    for (const p of view.skills) {
      const worst = standings(view.people, p).find((s) => s.yet && t.begin.of[s.id]);
      if (worst && worst.who.length >= ROOM) return nameless(worst);
    }
    return null;
  }, [view, t]);
  const [wish, setWish] = useState<What>("code");
  const what = begin ? wish : "code";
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
  const practised = view.people.filter((p) => p.shown.length).length;
  return (
    <dialog ref={dialog} className={styles.wall} onCancel={onClose} aria-label={t.board.wall}>
      <h2>{view.name}</h2>
      {what === "begin" && begin ? <HowWeBegin of={begin} /> : <TheCode code={view.code} invitation={view.invitation} />}
      <footer>
        {begin ? (
          <Switch
            label={t.board.what}
            value={what}
            onChange={setWish}
            options={[
              ["code", t.board.code],
              ["begin", t.board.begin],
            ]}
          />
        ) : (
          <p aria-live="polite">{view.people.length === 0 ? t.none : practised ? t.practised(practised, view.people.length) : t.joined(view.people.length)}</p>
        )}
        <Action tone="paper" onClick={onClose}>
          {t.board.close}
        </Action>
      </footer>
    </dialog>
  );
}

function TheCode({ code, invitation }: { code: string; invitation: string }) {
  const t = useClassWords().lead.board;
  const lang = useLang();
  const origin = useOrigin();
  const link = origin + doorPath(lang, invitation);
  return (
    <div className={styles.middle}>
      <div>
        <p>
          {t.open} <Address of={origin.replace(/^https?:\/\//, "") + at(lang, "/class")} /> {t.type}
        </p>
        <strong style={{ "--wide": wide(code) } as CSSProperties}>{halves(code)}</strong>
      </div>
      <Qr text={link} label={link} className={styles.qr} />
    </div>
  );
}

function HowWeBegin({ of }: { of: ReturnType<typeof nameless> }) {
  const t = useClassWords().lead.begin;
  const words = t.of[of.id]!;
  return (
    <div className={styles.begin}>
      <p>{words.aloud(of.yet > of.who.length / 2, ...ends(of))}</p>
      <div>
        {of.id === "rate" ? <Speeds of={of} /> : <Bars of={of} />}
        {of.id === "rate" && (
          <div className={styles.beat}>
            <Beat />
          </div>
        )}
      </div>
    </div>
  );
}
