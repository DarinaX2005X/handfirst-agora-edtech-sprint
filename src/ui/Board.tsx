"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { knock } from "@/lib/sound";
import type { HintCode, Practice, PracticeState, Reading, Rep } from "@/practice/types";
import { useDecimal, useWords } from "@/words";
import { unit } from "@/words/count";
import { useSay } from "@/words/say";
import { Beats } from "./Beats";
import styles from "./Board.module.css";
import { Pace } from "./Pace";
import { useCoach } from "./useCoach";

/** They say that all is well, or what is going on. Every other hint asks for a change. */
const CALM: (HintCode | null)[] = [null, "good-rhythm", "keep-holding", "machine-looks"];
/** These cannot wait until the last sentence has been out for a while. */
const URGENT: (HintCode | null)[] = ["stand-clear", "shock-given"];

type Props = {
  practice: Practice;
  state: PracticeState;
  picture: ReactNode;
  note?: string;
  /** Width divided by height of the picture. */
  aspect?: number;
  /** Whether pushes can be heard. The learner may turn it off. */
  sound?: boolean;
  /** Lies over the picture. */
  cover?: ReactNode;
  /** Stands on the picture all the time: that the camera is on, or that this is an example. */
  live?: string;
  /** The whole board stands between the two bars of a lesson, and the picture takes the height that is left. */
  fit?: boolean;
  /** The buttons that end the practice. */
  foot?: ReactNode;
};

/** The screen on which a practice is watched: the picture, the numbers beside it, every push below. */
export function Board({ practice, state, picture, note, aspect, sound, cover, live, fit, foot }: Props) {
  const words = useWords();
  const say = useSay();
  const decimal = useDecimal();
  const t = words.board;
  const [loud, setLoud] = useState(!!sound);
  const [reps, setReps] = useState<Rep[]>([]);
  const main = useRef<HTMLElement>(null);
  const { id, target } = practice.info;
  useEffect(
    () =>
      practice.onEvent((e) => {
        if (e.type === "step" && loud) knock(true);
        // The true list of what was done until now. It comes once the person is known.
        if (e.type === "recount") return setReps(e.reps);
        if (e.type !== "rep") return;
        setReps((all) => (e.n === 1 ? [e] : [...all, e]));
        if (loud) knock(e.quality === "good" || e.quality === "unsure");
        main.current?.animate([{ transform: "scale(1.09)" }, { transform: "scale(1)" }], { duration: 240, easing: "ease-out" });
      }),
    [practice, loud],
  );
  const running = state.stage === "doing";
  const seen = running || state.stage === "placing" || state.stage === "ready";
  const [first, ...others] = state.readings;
  const rate = state.readings.find((r) => r.id === "rate");
  const rows = others.filter((r) => r.id !== "rate");
  // "3 of 5 blows" follows the five, "1 push" follows the one.
  const counted = first && first.id !== "count" ? say.reading[first.id] : unit(target ?? Math.round(first?.value ?? 0), t.counted[id]);

  // One line over the picture: what keeps the code from seeing, or else what to do now.
  const trouble = seen ? state.trouble[0] : undefined;
  const hint = running && state.hint ? say.hint[state.hint] : null;
  const step = seen && state.step ? say.step[state.step] : state.stage === "ready" ? words.practice.ready : null;
  const alert = trouble ? say.trouble[trouble] : (hint ?? step);
  const calm = !trouble && (!hint || CALM.includes(state.hint));
  // The places for the pads are low in the picture, and they have to be seen until the shock.
  const high = state.step === "pad-one" || state.step === "pad-two" || state.step === "clear";
  // The recordings are named after whole sentences, and a hint on the screen has no full stop.
  useCoach(trouble ? say.trouble[trouble] : hint ? `${hint}.` : null, { praise: CALM.includes(state.hint), urgent: URGENT.includes(state.hint) }, loud);

  const ends = (
    <div className={styles.foot}>
      {foot}
      {sound && (
        <button type="button" aria-pressed={loud} onClick={() => setLoud(!loud)}>
          {loud ? t.soundOff : t.soundOn}
        </button>
      )}
    </div>
  );
  return (
    <div className={styles.board} data-fit={fit || undefined} data-shaped={!!aspect || undefined} data-covered={!!cover || undefined} style={{ "--aspect": aspect ?? 1.6 } as CSSProperties}>
      <div className={styles.frame}>
        <figure className={styles.picture} data-covered={!!cover || undefined} data-live={!!live || undefined}>
          {picture}
          {cover}
          {live && (
            <p className={styles.live} role="status">
              {live}
            </p>
          )}
          <p className={styles.hint} data-calm={calm || undefined} data-trouble={!!trouble || undefined} data-high={high || undefined} data-on={(!!alert && !cover) || undefined} aria-live="polite">
            {alert}
          </p>
        </figure>
      </div>
      <div className={styles.numbers}>
        <p className={styles.count}>
          <strong ref={main}>{shown(first)}</strong>
          <span>
            {target !== null && first?.id === "count" && `${words.practice.result.of} ${target} `}
            {/* "6 Pause" would read as six of them. */}
            {first?.unit === "seconds" && (
              <>
                {say.unit.seconds}
                <br />
              </>
            )}
            {counted}
          </span>
        </p>
        {(rate || !first) && <Pace rate={rate?.value == null ? null : Math.round(rate.value)} note={running ? undefined : t.waiting} />}
        <dl>
          {rows.map((r) => (
            <div key={r.id} data-stands={running && off(r) ? "off" : undefined}>
              <dt>{say.reading[r.id]}</dt>
              <dd>{running ? spoken(r, t, (v, digits) => `${decimal(v, digits)} ${say.unit.seconds}`) : t.later}</dd>
            </div>
          ))}
        </dl>
        {/* The way out stands beside the picture, where no window is too low for it. */}
        {fit && ends}
      </div>
      <div className={styles.beats}>
        {(!first || state.readings.some((r) => r.id === "count")) && <Beats reps={reps} label={t.beats} />}
        {note && <p>{note}</p>}
        {!fit && ends}
      </div>
    </div>
  );
}

function shown(r: Reading | undefined): string {
  if (!r || r.value === null) return "0";
  return `${Math.round(r.value)}`;
}

const off = (r: Reading) => (r.id === "pause" ? !!r.value : r.stands === "below" || r.stands === "above");

/** A reading beside the main number, as a word where a word says more. */
function spoken(r: Reading, t: ReturnType<typeof useWords>["board"], seconds: (value: number, digits: number) => string): string {
  if (r.id === "pause") return r.value ? seconds(r.value, 1) : t.no;
  if (r.value === null) return t.unseen;
  if (r.id === "arms") return r.stands === "below" ? t.bent : t.straight;
  if (r.id === "swing") return r.stands === "below" ? t.pat : t.blow;
  if (r.unit === "seconds") return seconds(r.value, 0);
  if (r.unit === "share") return `${Math.round(r.value * 100)}%`;
  return `${Math.round(r.value)}`;
}
