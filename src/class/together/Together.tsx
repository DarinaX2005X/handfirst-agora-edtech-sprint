"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import type { SourceId } from "@/data/sources";
import { kept } from "@/stage/keep";
import { stillWanted, useStage } from "@/stage/useStage";
import { Action, ActionLink } from "@/ui/Action";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { Opening } from "@/ui/Opening";
import { SourceLine } from "@/ui/SourceLine";
import { useLang } from "@/words";
import { api, reason } from "../api";
import { ByCode } from "../ByCode";
import { remember } from "../door/join";
import { Groups } from "../Groups";
import { homeOf } from "../links";
import { newKey } from "../mine";
import { Field } from "../parts/Field";
import { Waking } from "../parts/Waking";
import type { MyView, Refusal } from "../types";
import { useClassWords } from "../words";
import type { Job } from "./drill";
import type { TeamScene } from "./TeamScene";
import styles from "./Together.module.css";
import { useTeamWords } from "./words";

/** Where the three sentences about a team come from, in their order. */
const SOURCES: SourceId[][] = [["sja-cpr", "msd-cpr"], ["skds-street"], ["rcuk-bls"]];

/** What training together is, a team that shows it, and the way to a group of one's own. */
export function Together() {
  const t = useTeamWords();
  return (
    <>
      <Opening />
      <Waking />
      <Header />
      <main>
        <section className={styles.first}>
          <TeamPicture label={t.scene} />
          <div className={styles.words}>
            <h1>{t.title}</h1>
            <div>
              <p>{t.line}</p>
              <div className={styles.go}>
                <ActionLink href="/together/round">{t.start}</ActionLink>
                <ActionLink href="/together/round#example" tone="paper">
                  {t.example}
                </ActionLink>
              </div>
              <ByCode />
            </div>
          </div>
        </section>
        <Groups />
        <section className={styles.why} aria-labelledby="why">
          <h2 id="why">{t.why.title}</h2>
          <dl>
            {t.why.list.map((x, i) => (
              <div key={x.what}>
                <dt>{x.what}</dt>
                <dd>
                  {x.why}
                  <SourceLine of={SOURCES[i]} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <MakeFamily />
      </main>
      <Footer />
    </>
  );
}

/** Four people who change over again and again, so that one sees how it is done. */
function TeamPicture({ label }: { label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const team = ["a", "b", "c", "d"];
  useStage("team", canvas, async () => {
    const s = await kept("team", async () => {
      const made = new (await import("./TeamScene")).TeamScene() as TeamScene;
      await made.load();
      return made;
    });
    const still = stillWanted();
    const jobs = (k: number): Record<string, Job> => ({ [team[k % 2]]: "push", [team[(k + 1) % 2]]: "next", c: "call", d: "watch" });
    s.byItself(true);
    s.still(false);
    const begin = () => {
      s.cast(team);
      s.play({ jobs: jobs(0), fetch: "going", pusher: team[0] }, true);
    };
    begin();
    let k = 0;
    let since = 0;
    return {
      scene: s,
      // All six are drawn once out of sight, also those whom only the next page needs.
      states: [() => s.cast(["1", "2", "3", "4", "5", "6"]), ...s.states(), begin],
      frame: (dt) => {
        since += dt;
        if (!still && since > 7) {
          since = 0;
          k++;
          s.play({ jobs: jobs(k), fetch: "going", pusher: team[k % 2] });
        }
        s.tick(dt, still);
      },
      fit: (w, h) => {
        const top = h * (w < 860 ? 0.5 : 0.38);
        s.frame(w, h, { x: 0, y: top, w, h: h - top - 24 });
      },
    };
  });
  return <canvas ref={canvas} role="img" aria-label={label} />;
}

/** Two names are enough for a group. The invitation is made at once. */
function MakeFamily() {
  const t = useTeamWords().family;
  const refused = useClassWords().refused;
  const promise = useClassWords().door.promiseFamily;
  const lang = useLang();
  const router = useRouter();
  const [key] = useState(newKey);
  const [name, setName] = useState("");
  const [me, setMe] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<Refusal | null>(null);
  // Whoever comes back with the browser finds a form that can be used again.
  useEffect(() => () => setBusy(false), []);
  const send = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!name.trim() || !me.trim()) return;
    setBusy(true);
    setWhy(null);
    try {
      const { view: v, pass } = await api.make<MyView>({ kind: "family", key, name, me });
      remember(pass, v.invitation!, v);
      window.scrollTo({ top: 0, behavior: "instant" });
      router.push(homeOf(lang, v));
    } catch (e) {
      setWhy(reason(e));
      setBusy(false);
    }
  };
  return (
    <section className={styles.make} aria-labelledby="make">
      <div>
        <h2 id="make">{t.make}</h2>
        <p>{t.line}</p>
        <p>
          {promise.leave} {promise.child}
        </p>
      </div>
      <form onSubmit={send} noValidate>
        <Field label={t.name} value={name} onChange={setName} placeholder={t.nameLike} maxLength={60} autoComplete="off" wrong={tried && !name.trim() ? t.missing : null} />
        <Field label={t.me} value={me} onChange={setMe} placeholder={t.meLike} maxLength={30} autoComplete="nickname" wrong={tried && name.trim() && !me.trim() ? t.missing : null} />
        {why && (
          <p className={styles.wrong} role="alert">
            <b>{refused[why].title}.</b> {refused[why].line}
          </p>
        )}
        <Action type="submit" size="large" wide disabled={busy}>
          {t.go}
        </Action>
      </form>
    </section>
  );
}
