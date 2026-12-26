"use client";

import { type FormEvent, useState } from "react";
import { Action } from "@/ui/Action";
import { api, reason } from "../api";
import { newKey } from "../mine";
import { Field } from "../parts/Field";
import type { Door, MyView, Refusal } from "../types";
import { useClassWords } from "../words";
import styles from "./JoinForm.module.css";
import { remember } from "./join";

/**
 * A whole room comes in at the same moment, and the server lets them in a few at a time. Nobody has to press
 * again for that.
 */
async function patient<T>(work: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await work();
    } catch (e) {
      if (reason(e) !== "often" || i === 3) throw e;
      await new Promise((go) => setTimeout(go, 6000 + Math.random() * 6000));
    }
  }
}

/** The name, and before it is sent, what others will see and what they never will. */
export function JoinForm({ door, code, onIn }: { door: Door; code: string; onIn: (v: MyView, pass: string) => void }) {
  const words = useClassWords();
  const t = words.door;
  // Made once, so that a second press does not bring the same person in twice.
  const [key] = useState(newKey);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<Refusal | null>(door.full ? "full" : null);
  const family = door.kind === "family";
  const p = family ? t.promiseFamily : t.promise;
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setWhy(null);
    try {
      const { view, pass } = await patient(() => api.join(code, key, name));
      remember(pass, code, view);
      onIn(view, pass);
    } catch (e) {
      setWhy(reason(e));
      setBusy(false);
    }
  };
  return (
    <form className={styles.join} onSubmit={send}>
      <div className={styles.name}>
        <Field label={family ? t.nameFamily : t.name} value={name} onChange={setName} placeholder={t.nameLike} maxLength={30} autoComplete="nickname" required />
        <Action type="submit" size="large" wide disabled={busy || !name.trim() || why === "full"}>
          {t.join}
        </Action>
        {why && (
          <p className={styles.wrong} role="alert">
            <b>{words.refused[why].title}.</b> {words.refused[why].line}
          </p>
        )}
      </div>
      <div className={styles.promise}>
        <h2>{p.title}</h2>
        <ul>
          {p.list.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p>
          {p.never} {p.leave} {p.child}
        </p>
      </div>
    </form>
  );
}
