"use client";

import { type CSSProperties, type PointerEvent, type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { DIALLED, placesOf } from "@/data/numbers";
import { InsideView } from "@/landing/Inside";
import type { Task as TaskData } from "@/lessons/types";
import { pace, stand } from "@/lib/pace";
import { stillWanted } from "@/stage/useStage";
import { Action } from "@/ui/Action";
import { Pace } from "@/ui/Pace";
import { useText, useWords } from "@/words";
import { unit } from "@/words/count";
import { useOffer } from "./bar";
import { useRoom } from "./room";
import styles from "./tasks.module.css";

type Of<K extends TaskData["kind"]> = { task: Extract<TaskData, { kind: K }>; done: () => void };

/** What the learner does in a step. */
export function Task({ task, picture, done }: { task: TaskData; picture: string; done: () => void }) {
  const room = useRoom();
  switch (task.kind) {
    case "look":
      return <Look task={task} done={done} />;
    case "act":
      // Where the picture lets something be carried, the hands of the learner carry it.
      return room?.carry && picture.endsWith("-pads") ? <Bring task={task} done={done} /> : <Act task={task} done={done} />;
    case "dial":
      return <Dial task={task} done={done} />;
    case "tell":
      return <Tell task={task} done={done} />;
    case "place":
      return <Place task={task} done={done} />;
    case "depth":
      return <Depth task={task} done={done} />;
    case "pace":
      return <Speed task={task} done={done} />;
    case "strike":
      return <Strike task={task} done={done} />;
    case "hold":
      return <Hold task={task} done={done} />;
    case "choose":
      return <Choose task={task} done={done} />;
    case "react":
      return <Moment task={task} done={done} />;
    case "order":
      return <Order task={task} done={done} />;
    default:
      return null;
  }
}

/** The answer to what the learner has just done. */
export function Said({ children, tone = "good" }: { children: ReactNode; tone?: "good" | "off" }) {
  const box = useRef<HTMLParagraphElement>(null);
  // In a low window the answer may lie below the edge.
  useEffect(() => {
    box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);
  return (
    <p ref={box} className={styles.said} data-tone={tone} aria-live="polite">
      {children}
    </p>
  );
}

function Look({ done }: Of<"look">) {
  useEffect(done, [done]);
  return null;
}

/** One second of blowing and the chest sinking again, in milliseconds. */
const BREATH = 1700;

function Act({ task, done }: Of<"act">) {
  const say = useText();
  const room = useRoom();
  const [times, setTimes] = useState(0);
  const [hurried, setHurried] = useState(false);
  const last = useRef(-1e9);
  const enough = times >= task.times;
  return (
    <>
      <div className={styles.act}>
        <Action
          tone="floor"
          size="large"
          wide
          onClick={() => {
            const now = performance.now();
            if (task.quick && !enough) {
              if (now - last.current < BREATH) return setHurried(true);
              last.current = now;
              setHurried(false);
            }
            room?.jolt?.();
            setTimes(times + 1);
            if (times + 1 >= task.times) done();
          }}
        >
          {say(task.act)}
        </Action>
      </div>
      {enough ? (
        <Said>{say(task.done)}</Said>
      ) : hurried ? (
        <Said tone="off">{say(task.quick!)}</Said>
      ) : (
        // A breath that has gone in is a success. That nobody answers is not.
        times > 0 && task.again && <Said tone={task.quick ? "good" : "off"}>{`${say(task.again)}${task.quick ? ` ${times} / ${task.times}` : ""}`}</Said>
      )}
    </>
  );
}

function Dial({ task, done }: Of<"dial">) {
  const say = useText();
  const words = useWords();
  const t = words.lesson;
  const room = useRoom();
  const [number, setNumber] = useState("");
  const found = placesOf(number);
  const places = found.map((n) => words.call.countries[n.id]);
  /** The second number of a place brings its own sentence. */
  const note = found.find((n) => n.also?.number === number)?.also?.note;
  const lost = !places.length && number.length >= 3 && !DIALLED.some((n) => n.startsWith(number));
  const type = useCallback(
    (key: string) => {
      const next = key === "<" ? number.slice(0, -1) : (number + key).slice(0, 5);
      setNumber(next);
      room?.dial?.(next);
      if (DIALLED.includes(next)) done();
    },
    [number, room, done],
  );
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) type(e.key);
      if (e.key === "Backspace") type("<");
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [type]);
  const known = places.length > 0;
  const list = places.length > 1 ? `${places.slice(0, -1).join(", ")} ${t.and} ${places[places.length - 1]}` : places[0];
  return (
    <>
      <div className={styles.dial} data-known={known || undefined}>
        <output aria-live="polite">{number || " "}</output>
        {known && (
          <button type="button" className={styles.redial} onClick={() => type("<")}>
            {t.erase}
          </button>
        )}
        <div className={styles.keys} inert={known}>
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((k) => (
            <button key={k} type="button" onClick={() => type(k)}>
              {k}
            </button>
          ))}
          <span>{t.safe}</span>
          <button type="button" onClick={() => type("0")}>
            0
          </button>
          <button type="button" className={styles.erase} onClick={() => type("<")}>
            {t.erase}
          </button>
        </div>
      </div>
      {known && (
        <Said>
          {note ? say(note) : `${number} ${t.ambulance} ${list}.`} {say(task.done)}
        </Said>
      )}
      {lost && <Said tone="off">{t.unknown}</Said>}
    </>
  );
}

/** The rounds that are still to come. Whoever was answered wrongly comes again at the end, until it is right. */
function useRounds(n: number, done: () => void) {
  const [ahead, setAhead] = useState(() => Array.from({ length: n }, (_, i) => i));
  const [again, setAgain] = useState<ReadonlySet<number>>(new Set());
  return {
    round: ahead[0],
    /** After a wrong answer this one goes to the end, unless it is the only one left. */
    returns: (right: boolean) => !right && ahead.length > 1,
    /** This one is seen for the second time. */
    before: again.has(ahead[0]),
    /** Something is left after an answer that was right, or this one after an answer that was not. */
    more: (right: boolean) => ahead.length > 1 || !right,
    /** Only this one is left, and it was answered wrongly. */
    alone: (right: boolean) => ahead.length === 1 && !right,
    answered: (right: boolean) => {
      if (right && ahead.length === 1) done();
    },
    next: (right: boolean) => {
      if (!right) setAgain(new Set(again).add(ahead[0]));
      setAhead(right ? ahead.slice(1) : [...ahead.slice(1), ahead[0]]);
    },
  };
}

/** Which of the examples this is, so that one knows how many are still to come. */
function Which({ round, all, before }: { round: number; all: number; before: boolean }) {
  const t = useWords().lesson;
  if (all < 2) return null;
  return <p className={styles.which}>{(before ? t.exampleAgain : t.example).replace("{n}", `${round + 1}`).replace("{all}", `${all}`)}</p>;
}

/** Shown when a new example begins: its answers come into sight, and the keyboard goes along. */
function useFresh(round: number, asking: boolean) {
  const box = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (!asking) return;
    if (first.current) {
      first.current = false;
      return;
    }
    box.current?.querySelector("button")?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [round, asking]);
  return box;
}

function Tell({ task, done }: Of<"tell">) {
  const say = useText();
  const t = useWords().lesson;
  const room = useRoom();
  const all = task.rounds.length;
  const rounds = useRounds(all, done);
  const [picked, setPicked] = useState<0 | 1 | null>(null);
  const now = task.rounds[rounds.round];
  useEffect(() => {
    room?.breathe?.(now.show);
  }, [room, now.show]);
  const pick = (choice: 0 | 1) => {
    setPicked(choice);
    rounds.answered(choice === now.is);
  };
  const right = picked === now.is;
  const box = useFresh(rounds.round, picked === null);
  useOffer(picked !== null && rounds.more(right) ? (rounds.alone(right) ? t.onceMore : t.again) : null, () => {
    rounds.next(right);
    setPicked(null);
  });
  return (
    <div ref={box}>
      <Which round={rounds.round} all={all} before={rounds.before} />
      {picked === null ? (
        <div className={styles.pair}>
          {task.choices.map((c, i) => (
            <Action key={i} tone="floor" size="large" wide onClick={() => pick(i as 0 | 1)}>
              {say(c)}
            </Action>
          ))}
        </div>
      ) : (
        <Said tone={right ? "good" : "off"}>
          {say(right ? now.right : now.wrong)} {rounds.returns(right) && t.comesBack}
        </Said>
      )}
    </div>
  );
}

/** Up to this distance the hands are where they belong, in centimetres. */
const NEAR = 2;
const isNear = (off: { along: number; across: number }, near: Of<"place">["task"]["near"]) =>
  near ? off.along <= near.along && off.along >= -near.back && Math.abs(off.across) <= near.side : Math.hypot(off.along, off.across) <= NEAR;

function Place({ task, done }: Of<"place">) {
  const say = useText();
  const t = useWords().lesson;
  const room = useRoom();
  const pulled = useRef(false);
  /** Found once, the hands settle on the right place and stay there. */
  const [settled, setSettled] = useState(false);
  const [off, setOff] = useState<{ along: number; across: number } | null>(null);
  const right = !!off && isNear(off, task.near);
  const look = () => {
    const now = room?.off?.();
    if (!now) return;
    if (pulled.current || !isNear(now, task.near)) return setOff(now);
    room?.snap?.();
    setOff({ along: 0, across: 0 });
    setSettled(true);
    done();
  };
  const pull = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    room?.reach?.((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
    look();
  };
  const free = () => {
    pulled.current = false;
    look();
  };
  // Told is the direction in which it is further from right, not only further.
  const side = !!off && (task.near ? Math.abs(off.across) / task.near.side > (off.along > 0 ? off.along / task.near.along : -off.along / task.near.back) : Math.abs(off.across) > Math.abs(off.along));
  return (
    <>
      <div
        className={styles.touch}
        role="application"
        tabIndex={0}
        aria-label={t.move}
        aria-disabled={settled || undefined}
        onPointerDown={(e) => {
          if (settled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          pulled.current = true;
          pull(e);
        }}
        onPointerMove={(e) => pulled.current && pull(e)}
        onPointerUp={() => pulled.current && free()}
        onPointerCancel={() => pulled.current && free()}
        onKeyDown={(e) => {
          if (settled) return;
          const by = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[e.key];
          if (!by || !room) return;
          e.preventDefault();
          room.move?.(by[0], by[1]);
          look();
        }}
      />
      {!settled && <p className={styles.arrows}>{t.arrows}</p>}
      {off && (
        <Said tone={right ? "good" : "off"}>
          {right
            ? say(task.done)
            : `${Math.max(1, Math.round(Math.abs(side ? off.across : off.along)))} ${say(side ? task.far.side : off.along > 0 ? task.far.along : task.far.back)}`}
        </Said>
      )}
    </>
  );
}

function Depth({ task, done }: Of<"depth">) {
  const say = useText();
  const [good, setGood] = useState(0);
  const [last, setLast] = useState<"shallow" | "deep" | "good" | null>(null);
  const push = (deepest: number) => {
    const how = deepest < 4.95 ? "shallow" : deepest > 6.05 ? "deep" : "good";
    setLast(how);
    if (how !== "good") return;
    setGood(good + 1);
    if (good + 1 >= task.times) done();
  };
  return (
    <>
      <div className={styles.inside}>
        <InsideView onDepth={push} lesson />
      </div>
      {last && (
        <Said tone={last === "good" ? "good" : "off"}>
          {last === "good" && good >= task.times ? say(task.done) : last === "good" ? `${say(task.good)} ${good} / ${task.times}` : say(task[last])}
        </Said>
      )}
    </>
  );
}

function Speed({ task, done }: Of<"pace">) {
  const say = useText();
  const words = useWords();
  const room = useRoom();
  const times = useRef<number[]>([]);
  const [rate, setRate] = useState<number | null>(null);
  const [held, setHeld] = useState(0);
  /** The speed at which the time was held. It stays on the scale when the hands rest. */
  const [kept, setKept] = useState<number | null>(null);
  const over = held >= task.seconds;

  const down = useCallback(() => {
    if (!room?.push?.()) return;
    navigator.vibrate?.(12);
    const now = performance.now();
    times.current.push(now);
    setRate(pace(times.current, now));
  }, [room]);
  const up = useCallback(() => room?.release?.(), [room]);

  useEffect(() => {
    let time = 0;
    let before = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const live = pace(times.current, now);
      setRate(live);
      if (live !== null && stand(live) === "inside") time += (now - before) / 1000;
      else if (live === null) time = 0;
      if (time >= task.seconds) setKept((k) => k ?? live);
      before = now;
      setHeld((h) => (h >= task.seconds ? h : Math.min(task.seconds, time)));
    }, 150);
    const press = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || (e.target as HTMLElement).closest("button, a, summary")) return;
      e.preventDefault();
      down();
    };
    const release = (e: KeyboardEvent) => e.code === "Space" && up();
    addEventListener("keydown", press);
    addEventListener("keyup", release);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      clearInterval(timer);
      up();
      removeEventListener("keydown", press);
      removeEventListener("keyup", release);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, [down, up, task.seconds]);
  useEffect(() => {
    if (over) done();
  }, [over, done]);

  return (
    <>
      <div className={styles.touch} data-press="" onPointerDown={down} />
      <div className={styles.speed}>
        <Pace rate={kept ?? rate} />
        <div className={styles.held} style={{ "--part": held / task.seconds } as CSSProperties}>
          <i />
          <span>
            {Math.floor(held)} {unit(Math.floor(held), words.lesson.seconds)}
          </span>
        </div>
        {/* The answer takes the place of the button, so that nothing moves and nothing sinks below the bar. */}
        {over ? (
          <Said>{say(task.done)}</Said>
        ) : (
          <Action
            tone="paper"
            size="large"
            wide
            onPointerDown={down}
            onKeyDown={(e) => {
              if ((e.code === "Space" || e.code === "Enter") && !e.repeat) down();
            }}
            onKeyUp={up}
          >
            {words.hero.push}
          </Action>
        )}
      </div>
    </>
  );
}

/** So long somebody sees what a wrong answer looks like, in milliseconds. */
const LOOK = 2000;

function Choose({ task, done }: Of<"choose">) {
  const say = useText();
  const t = useWords().lesson;
  const room = useRoom();
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const right = useRef<number | null>(null);
  const back = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [last, setLast] = useState<number | null>(null);
  useEffect(() => () => clearTimeout(back.current), []);
  const pick = (i: number) => {
    const next = new Set(picked).add(i);
    setPicked(next);
    setLast(i);
    room?.picked?.(i);
    // Whoever looks at a wrong answer after the right one does not leave with the wrong picture.
    clearTimeout(back.current);
    if (task.options[i].right) right.current = i;
    else if (right.current !== null) back.current = setTimeout(() => room?.picked?.(right.current!), LOOK);
    if (task.options.every((o, k) => !o.right || next.has(k))) done();
  };
  const rights = task.options.filter((o) => o.right).length;
  return (
    <>
      {(rights === 2 || rights === 3) && <p className={styles.rights}>{t.rights[rights]}</p>}
      <ul className={styles.options}>
        {task.options.map((o, i) => (
          <li key={i} data-open={picked.has(i) ? (o.right ? "right" : "wrong") : undefined}>
            <button type="button" onClick={() => pick(i)} aria-pressed={picked.has(i)}>
              <span>{say(o.text)}</span>
              {/* Its room is kept from the start. Otherwise the words would break anew and push the next answer down. */}
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {picked.has(i) && <path d={o.right ? "M4.5 12.8l5 5L19.5 7" : "M6 6l12 12M18 6L6 18"} />}
              </svg>
            </button>
          </li>
        ))}
      </ul>
      {/* Below all answers, so that none of them moves away from under the finger. */}
      {last !== null && (
        <Said key={last} tone={task.options[last].right ? "good" : "off"}>
          {say(task.options[last].say)}
        </Said>
      )}
    </>
  );
}

/** The learner carries things to their place on the body, one after the other. */
function Bring({ task, done }: Of<"act">) {
  const say = useText();
  const t = useWords().lesson;
  const carry = useRoom()!.carry!;
  const held = useRef(false);
  const [there, setThere] = useState(0);
  const [far, setFar] = useState<number | null>(null);
  const over = there >= task.times;
  const placed = () => {
    setFar(null);
    setThere(there + 1);
    if (there + 1 >= task.times) done();
  };
  const pull = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    carry.to((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
  };
  const drop = () => {
    if (!held.current) return;
    held.current = false;
    const miss = carry.drop();
    if (miss === null) placed();
    else setFar(miss);
  };
  return (
    <>
      {!over && (
        <div
          className={styles.touch}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            held.current = true;
            pull(e);
          }}
          onPointerMove={(e) => held.current && pull(e)}
          onPointerUp={drop}
          onPointerCancel={drop}
        />
      )}
      {over ? (
        <Said>{say(task.done)}</Said>
      ) : (
        <>
          <Said tone={far === null && there > 0 ? "good" : "off"}>
            {far !== null ? t.padMissed.replace("{n}", `${far}`) : there > 0 && task.again ? say(task.again) : t.pullPad}
          </Said>
          {/* For whoever does not use a pointer. */}
          <div className={styles.act}>
            <Action
              tone="floor"
              wide
              onClick={() => {
                carry.put();
                placed();
              }}
            >
              {say(task.act)}
            </Action>
          </div>
        </>
      )}
    </>
  );
}

/** Act now, or hold back? The picture shows whether the moment has come. */
function Moment({ task, done }: Of<"react">) {
  const say = useText();
  const t = useWords().lesson;
  const room = useRoom();
  const all = task.rounds.length;
  const rounds = useRounds(all, done);
  const [pressed, setPressed] = useState<boolean | null>(null);
  const now = task.rounds[rounds.round];
  useEffect(() => {
    room?.breathe?.(now.show);
  }, [room, now.show]);
  const decide = (press: boolean) => {
    setPressed(press);
    // Only the right press happens in the picture.
    if (press && now.press) room?.picked?.(rounds.round);
    rounds.answered(press === now.press);
  };
  const right = pressed === now.press;
  const box = useFresh(rounds.round, pressed === null);
  useOffer(pressed !== null && rounds.more(right) ? (rounds.alone(right) ? t.onceMore : t.again) : null, () => {
    rounds.next(right);
    setPressed(null);
  });
  return (
    <div ref={box}>
      <Which round={rounds.round} all={all} before={rounds.before} />
      {pressed === null ? (
        <div className={styles.pair}>
          <Action size="large" wide onClick={() => decide(true)}>
            {say(task.act)}
          </Action>
          <Action tone="floor" size="large" wide onClick={() => decide(false)}>
            {t.notYet}
          </Action>
        </div>
      ) : (
        <Said tone={right ? "good" : "off"}>
          {say(right ? now.right : now.wrong)} {rounds.returns(right) && t.comesBack}
        </Said>
      )}
    </div>
  );
}

/** Always the same mixture, so that the server and the browser show the same. */
const mixed = (n: number) =>
  Array.from({ length: n }, (_, i) => i).sort((a, b) => (((a + 2) * 37) % 11) - (((b + 2) * 37) % 11));

/** The steps lie there mixed up. Each right one happens at once in the picture. */
function Order({ task, done }: Of<"order">) {
  const say = useText();
  const room = useRoom();
  const n = task.items.length;
  const [found, setFound] = useState(0);
  const [slip, setSlip] = useState<number | null>(null);
  const way = useMemo(() => mixed(n), [n]);
  const list = useRef<HTMLOListElement>(null);
  /** Where every step stood before all of them went to their places, and which one had the keyboard. */
  const before = useRef<{ tops: Map<Element, number>; held: Element | null }>({ tops: new Map(), held: null });
  const all = found >= n;
  // Found once, the round is read from top to bottom: each step glides to its real place.
  useLayoutEffect(() => {
    if (!all || !list.current) return;
    const { tops, held } = before.current;
    if (held instanceof HTMLElement && list.current.contains(held)) held.focus({ preventScroll: true });
    if (stillWanted()) return;
    for (const li of list.current.children) {
      const off = (tops.get(li) ?? 0) - (li as HTMLElement).offsetTop;
      if (tops.has(li) && off) li.animate([{ transform: `translateY(${off}px)` }, { transform: "none" }], { duration: 640, delay: 240, easing: "cubic-bezier(0.3, 1.15, 0.4, 1)", fill: "backwards" });
    }
  }, [all]);
  const pick = (i: number) => {
    if (i < found) return;
    if (i !== found) return setSlip(i);
    setSlip(null);
    before.current = { tops: new Map([...(list.current?.children ?? [])].map((li) => [li, (li as HTMLElement).offsetTop])), held: document.activeElement };
    setFound(found + 1);
    room?.picked?.(i);
    if (found + 1 >= n) done();
  };
  return (
    <>
      <ol className={styles.order} ref={list}>
        {(all ? way.map((_, i) => i) : way).map((i) => (
          <li key={i} data-found={i < found || undefined} data-slip={slip === i || undefined}>
            <button type="button" onClick={() => pick(i)} aria-disabled={i < found || undefined}>
              <b aria-hidden="true">{i < found ? i + 1 : ""}</b>
              <span>{say(task.items[i])}</span>
            </button>
          </li>
        ))}
      </ol>
      {all ? <Said>{say(task.done)}</Said> : slip !== null && <Said tone="off">{say(task.slip)}</Said>}
    </>
  );
}

/** Press, and do not let go. Whoever lets go begins again, as in the body. */
function Hold({ task, done }: Of<"hold">) {
  const say = useText();
  const words = useWords();
  const room = useRoom();
  const [held, setHeld] = useState(0);
  const [down, setDown] = useState(false);
  const [slipped, setSlipped] = useState(false);
  const over = held >= task.seconds;

  const press = useCallback(() => {
    if (room?.push && !room.push()) return;
    navigator.vibrate?.(18);
    setDown(true);
    setSlipped(false);
  }, [room]);
  const letGo = useCallback(() => {
    setDown((was) => {
      if (was) setHeld((h) => (h >= task.seconds ? h : 0));
      return false;
    });
    // Once it is held long enough, the hands stay on the wound in the picture.
    if (!over) room?.release?.();
  }, [room, task.seconds, over]);

  useEffect(() => {
    if (!down) return;
    const began = performance.now();
    const timer = setInterval(() => setHeld((h) => Math.max(h, Math.min(task.seconds, (performance.now() - began) / 1000))), 100);
    return () => clearInterval(timer);
  }, [down, task.seconds]);
  useEffect(() => {
    if (over) done();
  }, [over, done]);
  useEffect(() => {
    const space = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || (e.target as HTMLElement).closest("button, a, summary")) return;
      e.preventDefault();
      press();
    };
    const up = () => {
      if (down && !over) setSlipped(true);
      letGo();
    };
    const spaceUp = (e: KeyboardEvent) => (e.code === "Space" || e.code === "Enter") && up();
    addEventListener("keydown", space);
    addEventListener("keyup", spaceUp);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    addEventListener("blur", up);
    return () => {
      removeEventListener("keydown", space);
      removeEventListener("keyup", spaceUp);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      removeEventListener("blur", up);
    };
  }, [press, letGo, down, over]);
  // Leaving the step takes the hands away as well.
  useEffect(() => () => room?.release?.(), [room]);

  return (
    <>
      <div className={styles.touch} data-press="" onPointerDown={press} />
      <div className={styles.speed}>
        <div className={styles.held} style={{ "--part": held / task.seconds } as CSSProperties}>
          <i />
          <span>
            {Math.floor(held)} {unit(Math.floor(held), words.lesson.seconds)}
          </span>
        </div>
        {/* The answer takes the place of the button, so that nothing moves and nothing sinks below the bar. */}
        {over ? (
          <Said>{say(task.done)}</Said>
        ) : (
          <Action
            tone="paper"
            size="large"
            wide
            aria-pressed={down}
            onPointerDown={press}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if ((e.code === "Space" || e.code === "Enter") && !e.repeat) press();
            }}
          >
            {say(task.act)}
          </Action>
        )}
      </div>
      {slipped && !down && !over && <Said tone="off">{say(task.let)}</Said>}
    </>
  );
}

/** A swing back and a hit need at least this long, in milliseconds. */
const SWING = 850;

/** Separate blows or pulls, each with its own swing. One that comes too quickly does not count. */
function Strike({ task, done }: Of<"strike">) {
  const say = useText();
  const room = useRoom();
  const [count, setCount] = useState(0);
  const [quick, setQuick] = useState(false);
  const last = useRef(-1e9);
  const over = count >= task.times;
  const hit = useCallback(() => {
    const now = performance.now();
    if (over) return;
    if (now - last.current < SWING) return setQuick(true);
    last.current = now;
    setQuick(false);
    room?.push?.();
    room?.release?.();
    setCount(count + 1);
    if (count + 1 >= task.times) done();
  }, [room, count, over, task.times, done]);
  useEffect(() => {
    const space = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || (e.target as HTMLElement).closest("button, a, summary")) return;
      e.preventDefault();
      hit();
    };
    addEventListener("keydown", space);
    return () => removeEventListener("keydown", space);
  }, [hit]);
  return (
    <>
      <div className={styles.touch} data-press="" onPointerDown={hit} />
      <div className={styles.speed}>
        <ol className={styles.blows} aria-label={`${count} / ${task.times}`}>
          {Array.from({ length: task.times }, (_, i) => (
            <li key={i} data-done={i < count || undefined}>
              {i + 1}
            </li>
          ))}
        </ol>
        {/* The answer takes the place of the button, so that nothing moves and nothing sinks below the bar. */}
        {over ? (
          <Said>{say(task.done)}</Said>
        ) : (
          <Action tone="paper" size="large" wide onClick={hit}>
            {say(task.act)}
          </Action>
        )}
      </div>
      {quick && !over && <Said tone="off">{say(task.fast)}</Said>}
    </>
  );
}
