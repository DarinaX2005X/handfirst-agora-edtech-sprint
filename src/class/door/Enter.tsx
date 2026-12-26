"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useId, useState } from "react";
import { Action } from "@/ui/Action";
import { Footer } from "@/ui/Footer";
import { Opening } from "@/ui/Opening";
import { useLang } from "@/words";
import { api, reason } from "../api";
import { Groups } from "../Groups";
import { WAITING } from "../lead/seats";
import { doorPath, halves, typed } from "../links";
import { Bar } from "../parts/Bar";
import { Room } from "../parts/Room";
import { Waking } from "../parts/Waking";
import type { Refusal } from "../types";
import { useClassWords } from "../words";
import styles from "./Enter.module.css";

/** Whoever sees the code on the board types it here. */
export function Enter() {
  const words = useClassWords();
  const t = words.door;
  const lang = useLang();
  const router = useRouter();
  const id = useId();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<Refusal | null>(null);
  const first = useCallback(async () => WAITING, []);
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (code.length < 8) return;
    setBusy(true);
    setWhy(null);
    try {
      await api.look(code);
      window.scrollTo({ top: 0, behavior: "instant" });
      router.push(doorPath(lang, code));
    } catch (e) {
      setWhy(reason(e));
      setBusy(false);
    }
  };
  return (
    <>
      <Opening />
      <Waking />
      <Bar />
      <main className={styles.enter}>
        <Room label={t.title} first={first} seats={WAITING}>
          <form className={styles.form} onSubmit={send}>
            <h1>{t.title}</h1>
            <label htmlFor={id}>{t.line}</label>
            <input
              id={id}
              value={code.length > 4 ? halves(code) : code}
              onChange={(e) => {
                setCode(typed(e.target.value));
                setWhy(null);
              }}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="K7MP 4XQD"
              aria-invalid={!!why}
              aria-describedby={why ? `${id}-wrong` : undefined}
            />
            {why && (
              <p id={`${id}-wrong`} className={styles.wrong} role="alert">
                <b>{words.refused[why].title}.</b> {words.refused[why].line}
              </p>
            )}
            <Action type="submit" size="large" disabled={busy || code.length < 8}>
              {t.go}
            </Action>
          </form>
        </Room>
        <Groups />
      </main>
      <Footer />
    </>
  );
}
