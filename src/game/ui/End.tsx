"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { LessonId } from "@/lessons/types";
import { Action } from "@/ui/Action";
import { SourceLine } from "@/ui/SourceLine";
import { useText } from "@/words";
import type { LookBack } from "../play/lookback";
import type { Entry } from "../play/types";
import { DONE } from "./acts";
import styles from "./End.module.css";
import { UI } from "./words";

/** Where a skill is taught. */
const LESSONS: Record<LessonId, string> = {
  compressions: "cardiac-arrest",
  "defibrillator-round": "defibrillator",
  "child-compressions": "child-compressions",
  "baby-compressions": "baby-compressions",
  "wound-pressure": "bleeding",
  "back-blows": "back-blows",
  "abdominal-thrusts": "abdominal-thrusts",
  "baby-choking": "choking-baby",
  "recovery-position": "onto-the-side",
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const VERDICT = { "too-late": UI.late, "too-early": UI.early, useless: UI.useless, harmful: UI.harmful, missed: UI.missed } as const;

export function End({ back, again, harder, choose }: { back: LookBack; again: () => void; harder: (() => void) | null; choose: () => void }) {
  const text = useText();
  const { run } = back;
  const band = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true);
  const [now, setNow] = useState(-1);
  const sum = useMemo(() => run.account(), [run]);
  const long = back.to - back.from;
  const part = (at: number) => ((run.fallAt + at - back.from) / long) * 100;

  // Blood that moved, moment by moment. Every push of the hands is a step in it.
  const { area, gaps } = useMemo(() => {
    const f = run.stage.film;
    const n = 420;
    let d = "M0 100";
    for (let i = 0; i <= n; i++) {
      const a = Math.floor((i / n) * (f.length - 1));
      d += `L${((i / n) * 1000).toFixed(1)} ${(100 - Math.min(1, f.flow[a]) * 96).toFixed(1)}`;
    }
    const empty: { from: number; to: number }[] = [];
    let since = -1;
    for (let i = 0; i < f.length; i++) {
      const still = f.flow[i] < 0.06;
      if (still && since < 0) since = f.times[i];
      if ((!still || i === f.length - 1) && since >= 0) {
        if (f.times[i] - since > 5) empty.push({ from: since - run.fallAt, to: f.times[i] - run.fallAt });
        since = -1;
      }
    }
    return { area: `${d}L1000 100Z`, gaps: empty };
  }, [run]);

  const entries = useMemo(() => {
    const seen = new Set<string>();
    return run.log.filter((e) => {
      const key = `${e.act} ${Math.round(e.at / 4)}`;
      if (!DONE[e.act] || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [run]);

  useEffect(() => {
    const el = band.current;
    if (!el) return;
    let request = 0;
    let shown = -2;
    const follow = () => {
      request = requestAnimationFrame(follow);
      head.current?.style.setProperty("transform", `translateX(${(((back.at - back.from) / long) * el.clientWidth).toFixed(1)}px)`);
      setPlaying(back.playing);
      let i = entries.length - 1;
      while (i >= 0 && run.fallAt + entries[i].at > back.at + 0.05) i--;
      if (i !== shown) setNow((shown = i));
    };
    follow();
    return () => cancelAnimationFrame(request);
  }, [back, long, entries, run]);

  const see = (e: Entry) => {
    back.seek(run.fallAt + e.at - 0.4);
    back.play(true);
  };
  const scrub = (e: React.PointerEvent) => {
    if (e.type === "pointermove" && !(e.buttons & 1)) return;
    const box = e.currentTarget.getBoundingClientRect();
    back.move(back.from + ((e.clientX - box.left) / box.width) * long);
    back.play(false);
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
  };

  const c = now < 0 ? null : entries[now];
  const m = sum.missing;
  const good = run.result === "beats";
  return (
    <div className={styles.end}>
      <section className={styles.result}>
        <h1>{text(good ? UI.beats : UI.going)}</h1>
        <p>{text(good ? UI.beatsLine : UI.goingLine)}</p>
        <dl>
          <div>
            <dd>{sum.first === null ? "–" : clock(sum.first)}</dd>
            <dt>{text(UI.untilPush)}</dt>
          </div>
          <div>
            <dd>{sum.pushes}</dd>
            <dt>{text(UI.pushes)}</dt>
          </div>
          <div>
            <dd>{Math.round(sum.speed * 100)}%</dd>
            <dt>{text(UI.rightSpeed)}</dt>
          </div>
          <div>
            <dd>
              {Math.round(sum.longest)} {text(UI.seconds)}
            </dd>
            <dt>{text(UI.pause)}</dt>
          </div>
        </dl>
      </section>

      <section className={styles.most} data-good={!m || undefined}>
        <h2>{text(m ? UI.most : UI.nothing)}</h2>
        {m ? (
          <>
            <h3>{text(m.what)}</h3>
            <p>{text(m.missed)}</p>
            <SourceLine of={m.missed.sources} />
            <Link className={styles.lesson} href={`/lessons/${LESSONS[m.skill]}`}>{text(UI.lesson)}</Link>
          </>
        ) : (
          <p>{text(UI.nothingLine)}</p>
        )}
        <div className={styles.ways}>
          {harder && !m ? <Action small onClick={harder}>{text(UI.harder)}</Action> : <Action small onClick={again}>{text(UI.again)}</Action>}
          <Action small tone="paper" onClick={choose}>{text(UI.other)}</Action>
        </div>
      </section>

      <section className={styles.way}>
        <div className={styles.caption} key={now} aria-live="polite">
          <h2>
            <b>{clock(c ? c.at : 0)}</b>
            {text(c ? DONE[c.act]! : UI.falls)}
            {c && c.verdict !== "right" && <i>{text(VERDICT[c.verdict])}</i>}
          </h2>
          {c?.why && <p>{text(c.why)}</p>}
        </div>
        <div className={styles.line}>
          <button
            type="button"
            className={styles.play}
            aria-label={text(playing ? UI.hold : UI.play)}
            onClick={() => {
              back.play();
              setPlaying(back.playing);
            }}
          >
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              {playing ? <path fill="currentColor" d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path fill="currentColor" d="M7 4l13 8-13 8z" />}
            </svg>
          </button>
          <div className={styles.track}>
            <div className={styles.knobs}>
              {entries.map((e, i) => (
                <button
                  key={i}
                  type="button"
                  data-verdict={e.verdict}
                  aria-pressed={now === i}
                  aria-label={`${clock(e.at)} ${text(DONE[e.act]!)}`}
                  title={text(DONE[e.act]!)}
                  style={{ left: `${part(e.at)}%` }}
                  onClick={() => see(e)}
                />
              ))}
            </div>
            <div
              ref={band}
              className={styles.band}
              role="slider"
              tabIndex={0}
              aria-label={text(UI.scrub)}
              aria-valuemin={0}
              aria-valuemax={Math.round(long)}
              aria-valuenow={Math.max(0, Math.round(c?.at ?? 0))}
              onPointerDown={scrub}
              onPointerMove={scrub}
              onKeyDown={(e) => {
                const step = e.key === "ArrowRight" ? 3 : e.key === "ArrowLeft" ? -3 : 0;
                if (step) back.move(back.at + step);
              }}
            >
              <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
                <path d={area} />
              </svg>
              {gaps.map((g) => (
                <span key={g.from} className={styles.gap} style={{ left: `${part(g.from)}%`, width: `${part(g.to) - part(g.from)}%` }}>
                  {Math.round(g.to - g.from)} {text(UI.seconds)}
                </span>
              ))}
              <div ref={head} className={styles.head} />
            </div>
          </div>
        </div>
        <p className={styles.legend}>{text(UI.band)}</p>
      </section>
    </div>
  );
}
