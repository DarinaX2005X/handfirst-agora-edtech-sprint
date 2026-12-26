"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useState } from "react";
import { lessonAt } from "@/data/open";
import { SKILLS } from "@/data/skills";
import type { PracticeId } from "@/practice/types";
import { Action } from "@/ui/Action";
import { Opening } from "@/ui/Opening";
import { useLang } from "@/words";
import { useSay } from "@/words/say";
import { api, reason } from "../api";
import { useDays } from "../days";
import { dayOf } from "../insight";
import { WAITING } from "../lead/seats";
import { keyPath, leadPath } from "../links";
import { mine, newKey, teach } from "../mine";
import { Bar } from "../parts/Bar";
import { Field } from "../parts/Field";
import { Month } from "../parts/Month";
import { Room } from "../parts/Room";
import type { LeadView, Refusal } from "../types";
import { useClassWords } from "../words";
import styles from "./Make.module.css";

const DAY = 86_400_000;
/** Only skills whose lesson can be opened may be asked for. */
const OPEN = SKILLS.map((s) => s.id).filter((id) => lessonAt(id));

/** A trainer writes a class, and the board in the room beside it shows what learners will read. */
export function Make() {
  const words = useClassWords();
  const t = words.make;
  const say = useSay();
  const days = useDays();
  const lang = useLang();
  const router = useRouter();
  const [now] = useState(() => Date.now());
  // The key is made once, so that a second press on the button makes no second class.
  const [key] = useState(newKey);
  const [name, setName] = useState("");
  const [lead, setLead] = useState("");
  const [day, setDay] = useState<string | null>(null);
  const [skills, setSkills] = useState<PracticeId[]>(OPEN.slice(0, 1));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<Refusal | null>(null);
  const first = useCallback(async () => WAITING, []);
  const missing = { name: !name.trim(), lead: !lead.trim(), day: !day, skills: !skills.length };

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(missing).some(Boolean)) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid='true'], [data-missing]")?.focus());
      return;
    }
    setBusy(true);
    setWhy(null);
    try {
      const v = await api.make<LeadView>({ kind: "class", key, name, lead, day: day!, skills });
      const id = v.made.toString(36);
      teach({ key, id, name: v.name, day: v.day!, ends: v.ends });
      window.scrollTo({ top: 0, behavior: "instant" });
      // A browser that keeps nothing gets the key in the address instead.
      router.push(mine().taught.some((x) => x.id === id) ? leadPath(lang, id) : keyPath(lang, key));
    } catch (e) {
      setWhy(reason(e));
      setBusy(false);
    }
  };

  return (
    <>
      <Opening />
      <Bar />
      <main className={styles.make}>
        <form className={styles.form} onSubmit={send} noValidate>
          <h1>{t.title}</h1>
          <p className={styles.line}>{t.line}</p>
          <Field label={t.name} value={name} onChange={setName} placeholder={t.nameLike} maxLength={60} autoComplete="off" wrong={tried && missing.name ? t.missing.name : null} />
          <Field label={t.lead} value={lead} onChange={setLead} placeholder={t.leadLike} maxLength={40} autoComplete="name" wrong={tried && missing.lead ? t.missing.lead : null} />
          <fieldset>
            <legend>{t.day}</legend>
            <Month label={t.day} value={day} onChange={setDay} from={dayOf(now)} to={dayOf(now + 360 * DAY)} />
            {tried && missing.day && (
              <p className={styles.wrong} role="alert" data-missing="" tabIndex={-1}>
                {t.missing.day}
              </p>
            )}
          </fieldset>
          <fieldset>
            <legend>{t.skills}</legend>
            <div className={styles.skills}>
              {OPEN.map((id) => (
                <button key={id} type="button" aria-pressed={skills.includes(id)} onClick={() => setSkills(skills.includes(id) ? skills.filter((x) => x !== id) : OPEN.filter((x) => x === id || skills.includes(x)))}>
                  {say.practice[id]}
                </button>
              ))}
            </div>
            {tried && missing.skills && (
              <p className={styles.wrong} role="alert" data-missing="" tabIndex={-1}>
                {t.missing.skills}
              </p>
            )}
          </fieldset>
          {why && (
            <p className={styles.wrong} role="alert">
              <b>{words.refused[why].title}.</b> {words.refused[why].line}
            </p>
          )}
          <Action type="submit" size="large" wide disabled={busy}>
            {busy ? t.going : t.go}
          </Action>
          <p className={styles.small}>{t.kept}</p>
        </form>
        <div className={styles.side}>
          <Room label={t.board} first={first} seats={WAITING}>
            <div className={styles.board} aria-label={t.board} role="group">
              <h2 data-like={!name.trim() || undefined}>{name.trim() || t.nameLike}</h2>
              <p>{t.before(lead.trim() || t.leadLike)}</p>
              <ul>
                {skills.map((id) => (
                  <li key={id}>{say.practice[id]}</li>
                ))}
              </ul>
              <strong key={day ?? ""}>{day ? days.long(day) : " "}</strong>
            </div>
          </Room>
        </div>
      </main>
    </>
  );
}
