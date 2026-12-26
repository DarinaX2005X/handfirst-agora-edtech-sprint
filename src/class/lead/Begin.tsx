"use client";

import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { RATE } from "@/lib/pace";
import { knock, wakeSound } from "@/lib/sound";
import type { PracticeId } from "@/practice/types";
import { Action } from "@/ui/Action";
import { useSay } from "@/words/say";
import { type Stands, standings } from "../insight";
import { useNumbers } from "../numbers";
import type { Person } from "../types";
import { useClassWords } from "../words";
import styles from "./Begin.module.css";

const round = (n: number) => (n < 20 ? Math.round(n * 10) / 10 : Math.round(n));
/** The lowest and the highest number among those who do not get it right yet. */
export const ends = (s: Stands): [number, number] => {
  const values = s.who.filter((w) => w.yet).map((w) => round(w.value));
  return [Math.min(...values), Math.max(...values)];
};

/** What most of the class does not get right yet, so that the lesson can begin exactly there. */
export function Begin({ people, skills }: { people: Person[]; skills: PracticeId[] }) {
  const t = useClassWords().lead.begin;
  const say = useSay();
  const numbers = useNumbers();
  const done = useMemo(() => {
    const all = [...new Set(people.flatMap((p) => p.shown.map((s) => s.p)))];
    // The trainer's own order first, then whatever else somebody has practised.
    return [...skills.filter((p) => all.includes(p)), ...all.filter((p) => !skills.includes(p))];
  }, [people, skills]);
  const [chosen, setChosen] = useState<PracticeId | null>(null);
  const p = chosen && done.includes(chosen) ? chosen : done[0];
  const all = p ? standings(people, p) : [];
  const wrong = all.filter((s) => s.yet && t.of[s.id]);
  const first = wrong[0];
  // Whoever is too slow all the time is also out of rhythm; that is no second thing.
  const others = wrong.slice(1).filter((s) => !(s.id === "in-rhythm" && wrong.some((w) => w.id === "rate"))).slice(0, 3);
  const speed = all.find((s) => s.id === "rate");
  const shown = first ?? speed ?? all[0];
  const many = shown?.who.length ?? 0;

  const words = (s: Stands) => t.of[s.id]!.say(s.yet, s.who.length, ...ends(s));
  // Those who are farthest from it stand first.
  const middle = (RATE.min + RATE.max) / 2;
  const whom = first ? first.who.filter((w) => w.yet).sort((a, b) => (first.id === "rate" ? Math.abs(b.value - middle) - Math.abs(a.value - middle) : 0)) : [];
  const never = p ? people.filter((x) => !x.shown.some((s) => s.p === p)) : [];
  return (
    <section className={styles.begin} aria-labelledby="begin-title">
      <div className={styles.words}>
        <h2 id="begin-title">{!p ? t.nobody.title : first ? t.of[first.id]!.title : t.fine.title}</h2>
        <p>{!p ? t.nobody.line : first ? words(first) : t.fine.line(many)}</p>
        {first && (
          <blockquote className={styles.aloud}>
            <h3>{t.aloud}</h3>
            <p>{t.of[first.id]!.aloud(first.yet > first.who.length / 2, ...ends(first))}</p>
          </blockquote>
        )}
        {done.length > 1 && (
          <div className={styles.which} role="radiogroup" aria-label={t.which}>
            {done.map((x) => (
              <button key={x} type="button" role="radio" aria-checked={x === p} onClick={() => setChosen(x)}>
                {say.practice[x]}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className={styles.picture}>
        {shown?.id === "rate" || !shown ? <Speeds of={shown} /> : <Bars of={shown} />}
        <div className={styles.foot}>
          <p>{shown ? t.each : ""}</p>
          {(!shown || shown.id === "rate" || shown.id === "in-rhythm") && <Beat />}
        </div>
      </div>
      {whom.length + never.length > 0 && (
        <div className={styles.whom}>
          {whom.length > 0 && (
            <div>
              <h3>{t.whom}</h3>
              <ul>
                {whom.map((w) => (
                  <li key={w.person.id}>
                    <strong>{w.person.name}</strong> {numbers.one(first!.id, w.value)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {never.length > 0 && (
            <div data-never="">
              <h3>{t.never}</h3>
              <ul>
                {never.map((x) => (
                  <li key={x.id}>
                    <strong>{x.name}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      {others.length > 0 && (
        <div className={styles.others}>
          <h3>{t.small}</h3>
          <ul>
            {others.map((s) => (
              <li key={s.id}>{words(s)}</li>
            ))}
          </ul>
        </div>
      )}
      <p className={styles.note}>{t.note}</p>
    </section>
  );
}

const FROM = 60;
const TO = 160;
const part = (rate: number) => (Math.min(TO, Math.max(FROM, rate)) - FROM) / (TO - FROM);

/** The whole class on one scale: every learner is a bar at the speed at which they pushed. */
/** A name stands above its bar, and moves inwards where it would stick out over the edge of the picture. */
function keepIn({ currentTarget: bar }: { currentTarget: HTMLLIElement }) {
  const name = bar.querySelector("span");
  const box = bar.closest("ul")?.parentElement?.getBoundingClientRect();
  if (!name || !box) return;
  const { left, width } = bar.getBoundingClientRect();
  const middle = left + width / 2;
  const half = name.offsetWidth / 2;
  bar.style.setProperty("--shift", `${Math.max(box.left + half, Math.min(box.right - half, middle)) - middle}px`);
}

export function Speeds({ of }: { of?: Stands }) {
  const t = useClassWords().lead.begin;
  const bars = useMemo(() => {
    const levels = new Map<number, number>();
    return [...(of?.who ?? [])]
      .sort((a, b) => a.value - b.value)
      .map((w) => {
        // Speeds closer than the width of a bar stand on top of each other.
        const bin = Math.round((part(w.value) * (TO - FROM)) / 2.6);
        const level = levels.get(bin) ?? 0;
        levels.set(bin, level + 1);
        return { ...w, x: (bin * 2.6) / (TO - FROM), level };
      });
  }, [of]);
  const high = Math.max(3, ...bars.map((b) => b.level + 1));
  return (
    <div className={styles.speeds} style={{ "--high": high } as CSSProperties}>
      <div className={styles.zone} style={{ left: `${part(RATE.min) * 100}%`, right: `${(1 - part(RATE.max)) * 100}%` }} />
      <ul>
        {bars.map((b) => (
          <li
            key={b.person.id}
            style={{ left: `${b.x * 100}%`, "--level": b.level } as CSSProperties}
            data-yet={b.yet || undefined}
            tabIndex={b.person.name ? 0 : undefined}
            onPointerEnter={keepIn}
            onFocus={keepIn}
            aria-label={`${b.person.name ? `${b.person.name}, ` : ""}${Math.round(b.value)} ${t.speedUnit}`}
          >
            {b.person.name && (
              <span>
                {b.person.name} <b>{Math.round(b.value)}</b>
              </span>
            )}
          </li>
        ))}
      </ul>
      <div className={styles.axis} aria-hidden="true">
        {[60, 80, 100, 120, 140, 160].map((n) => (
          <i key={n} style={{ left: `${part(n) * 100}%` }} data-goal={n === RATE.min || n === RATE.max || undefined}>
            {n}
          </i>
        ))}
        <em>{t.speedUnit}</em>
      </div>
    </div>
  );
}

/** For everything that is either right or not yet: the learners side by side, those who need it first. */
export function Bars({ of }: { of: Stands }) {
  const t = useClassWords().lead.begin;
  const who = [...of.who].sort((a, b) => Number(b.yet) - Number(a.yet));
  return (
    <div className={styles.bars}>
      <ul>
        {who.map((w) => (
          <li
            key={w.person.id}
            data-yet={w.yet || undefined}
            tabIndex={w.person.name ? 0 : undefined}
            onPointerEnter={keepIn}
            onFocus={keepIn}
            aria-label={`${w.person.name ? `${w.person.name}, ` : ""}${w.yet ? t.yet : t.right}`}
          >
            {w.person.name && <span>{w.person.name}</span>}
          </li>
        ))}
      </ul>
      <dl>
        <div>
          <dd>{of.yet}</dd>
          <dt>{t.yet}</dt>
        </div>
        <div>
          <dd>{of.who.length - of.yet}</dd>
          <dt>{t.right}</dt>
        </div>
      </dl>
    </div>
  );
}

const BEAT = 110;

/** The right speed to hear, for the first minute of the class. */
export function Beat() {
  const t = useClassWords().lead.begin;
  const [on, setOn] = useState(false);
  const face = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!on) return;
    const began = performance.now();
    let n = 0;
    let timer: ReturnType<typeof setTimeout>;
    const beat = () => {
      n++;
      knock(true);
      face.current?.animate([{ transform: "none" }, { transform: "translateY(4px)", offset: 0.35 }, { transform: "none" }], { duration: 380, easing: "ease-out" });
      timer = setTimeout(beat, Math.max(0, began + ((n + 1) * 60_000) / BEAT - performance.now()));
    };
    timer = setTimeout(beat, 60_000 / BEAT);
    return () => clearTimeout(timer);
  }, [on]);
  return (
    <span ref={face} style={{ display: "inline-block" }}>
      <Action
        tone={on ? "shirt" : "wall"}
        small
        onClick={() => {
          wakeSound();
          setOn(!on);
        }}
        aria-pressed={on}
      >
        {on ? t.beatOff : t.beat}
      </Action>
    </span>
  );
}
