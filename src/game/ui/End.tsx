"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { lessonAt } from "@/data/open";
import { Action } from "@/ui/Action";
import { SourceLine } from "@/ui/SourceLine";
import { useText } from "@/words";
import { Way } from "@/words/way";
import type { LookBack } from "../play/lookback";
import type { Entry } from "../play/types";
import { DONE } from "./acts";
import styles from "./End.module.css";
import { UI } from "./words";

const fillText = (sentence: string, n: string) => sentence.replace("{n}", n);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const VERDICT = { "too-late": UI.late, "too-early": UI.early, useless: UI.useless, harmful: UI.harmful, missed: UI.missed } as const;

export function End({ back, again, harder, choose }: { back: LookBack; again: () => void; harder: (() => void) | null; choose: () => void }) {
  const text = useText();
  const { run } = back;
  const band = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true);
  const [now, setNow] = useState(-1);
  const [flying, setFlying] = useState(true);
  const flight = useRef<HTMLParagraphElement>(null);
  const sum = useMemo(() => run.account(), [run]);
  const long = back.to - back.from;
  const part = (at: number) => ((run.fallAt + at - back.from) / long) * 100;

  // Blood that moved, moment by moment. Every push of the hands is a step in it.
  const area = useMemo(() => {
    const f = run.stage.film;
    const n = 420;
    let d = "M0 100";
    for (let i = 0; i <= n; i++) {
      const a = Math.floor((i / n) * (f.length - 1));
      d += `L${((i / n) * 1000).toFixed(1)} ${(100 - Math.min(1, f.flow[a]) * 96).toFixed(1)}`;
    }
    return `${d}L1000 100Z`;
  }, [run]);

  // The same seconds as in the numbers above: until the first push, and between two pushes.
  const gaps = useMemo(() => {
    if (run.emergency !== "cardiac-arrest") return [];
    const { ours, pauses } = run.hands, first = ours[0]?.at;
    const all = [...(first === undefined ? [] : [{ from: run.fallAt, to: first, seconds: Math.floor(first - run.fallAt) }]), ...pauses];
    // What is too narrow for its number is seen without one.
    return all.filter((g) => g.seconds > 5 && (g.to - g.from) / long > 0.055).map((g) => ({ ...g, from: g.from - run.fallAt, to: g.to - run.fallAt }));
  }, [run, long]);

  const entries = useMemo(() => {
    const seen = new Set<string>();
    return run.log.filter((e) => {
      const key = `${e.act} ${Math.round(e.at / 4)}`;
      if ((!DONE[e.act] && !e.label) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [run]);

  useEffect(() => back.stopAt(entries), [back, entries]);

  useEffect(() => {
    const el = band.current;
    if (!el) return;
    let request = 0;
    let shown = -2;
    const follow = () => {
      request = requestAnimationFrame(follow);
      head.current?.style.setProperty("transform", `translateX(${(((back.at - back.from) / long) * el.clientWidth).toFixed(1)}px)`);
      setPlaying(back.playing);
      setFlying(back.rewinding > 0);
      // While time flies backwards, its number stands over the street.
      if (flight.current && back.rewinding) flight.current.textContent = clock(Math.max(0, back.at - run.fallAt));
      let i = entries.length - 1;
      while (i >= 0 && run.fallAt + entries[i].at > back.at + 0.05) i--;
      if (i !== shown) setNow((shown = i));
    };
    follow();
    return () => cancelAnimationFrame(request);
  }, [back, long, entries, run]);

  const see = (e: Entry) => {
    back.seek(run.fallAt + e.at - 0.25);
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
  // At the moment of the own call one hears how it can be said.
  const told = c?.act === "call-ambulance" && c.verdict !== "missed" ? (run.call?.told ?? null) : null;
  const m = sum.most;
  const lesson = m ? lessonAt(m.skill) : null;
  return (
    <div className={styles.end} data-flying={flying || undefined} data-rolling={playing || undefined}>
      <p ref={flight} className={styles.flight} aria-hidden="true" />
      <section className={styles.result}>
        <h1>{text(sum.title)}</h1>
        <p>{text(sum.line)}</p>
        <dl>
          {sum.figures.map((f) => (
            <div key={f.label.en}>
              <dd>{f.value}</dd>
              <dt>{text(f.label)}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section className={styles.most} data-good={!m || undefined}>
        <h2>{text(m ? UI.most : UI.nothing)}</h2>
        {m && <h3>{text(m.what)}</h3>}
        {/* They stand above the long text, so that they do not move when it comes. */}
        <div className={styles.ways}>
          {harder && !m ? <Action small onClick={harder}>{text(UI.harder)}</Action> : <Action small onClick={again}>{text(UI.again)}</Action>}
          <Action small tone="paper" onClick={choose}>{text(UI.other)}</Action>
        </div>
        {m ? (
          <>
            <p>{text(m.missed)}</p>
            <SourceLine of={m.missed.sources} />
            {lesson && <Way className={styles.lesson} href={lesson}>{text(UI.lesson)}</Way>}
          </>
        ) : (
          <p>{text(UI.nothingLine)}</p>
        )}
      </section>

      <section className={styles.way}>
        <div className={styles.caption} key={now} aria-live="polite">
          <h2>
            <b>{clock(c ? c.at : 0)}</b>
            {text(c ? (c.label ?? DONE[c.act]!) : sum.opening)}
            {c && c.verdict !== "right" && <i>{text(VERDICT[c.verdict])}</i>}
          </h2>
          {told ? (
            <p>
              {told.after !== null && `${fillText(text(UI.knewAfter), String(told.after))} `}
              {text(UI.oneWay)} <q>{told.better}</q>
            </p>
          ) : (
            c?.why && <p>{text(c.why)}</p>
          )}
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
                  aria-label={`${clock(e.at)} ${text(e.label ?? DONE[e.act]!)}`}
                  title={text(e.label ?? DONE[e.act]!)}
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
                  {Math.round(g.seconds)} {text(UI.seconds)}
                </span>
              ))}
              <div ref={head} className={styles.head} />
            </div>
          </div>
        </div>
        <p className={styles.legend}>{text(sum.band)}</p>
      </section>
    </div>
  );
}
