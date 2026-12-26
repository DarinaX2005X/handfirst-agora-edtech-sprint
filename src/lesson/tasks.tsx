"use client";

import { type CSSProperties, type PointerEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NUMBERS } from "@/data/numbers";
import { InsideView } from "@/landing/Inside";
import type { Task as TaskData } from "@/lessons/types";
import { pace, stand } from "@/lib/pace";
import { Action } from "@/ui/Action";
import { Pace } from "@/ui/Pace";
import { useText, useWords } from "@/words";
import { unit } from "@/words/count";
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

function Act({ task, done }: Of<"act">) {
  const say = useText();
  const room = useRoom();
  const [times, setTimes] = useState(0);
  const enough = times >= task.times;
  return (
    <>
      <div className={styles.act}>
        <Action
          tone="floor"
          size="large"
          wide
          onClick={() => {
            room?.jolt?.();
            setTimes(times + 1);
            if (times + 1 >= task.times) done();
          }}
        >
          {say(task.act)}
        </Action>
      </div>
      {enough ? <Said>{say(task.done)}</Said> : times > 0 && task.again && <Said tone="off">{say(task.again)}</Said>}
    </>
  );
}

function Dial({ task, done }: Of<"dial">) {
  const say = useText();
  const words = useWords();
  const t = words.lesson;
  const room = useRoom();
  const [number, setNumber] = useState("");
  const places = NUMBERS.filter((n) => n.number === number).map((n) => words.call.countries[n.id]);
  const lost = !places.length && number.length >= 3 && !NUMBERS.some((n) => n.number.startsWith(number));
  const type = useCallback(
    (key: string) => {
      const next = key === "<" ? number.slice(0, -1) : (number + key).slice(0, 5);
      setNumber(next);
      room?.dial?.(next);
      if (NUMBERS.some((n) => n.number === next)) done();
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
          {number} {t.ambulance} {list}. {say(task.done)}
        </Said>
      )}
      {lost && <Said tone="off">{t.unknown}</Said>}
    </>
  );
}

function Tell({ task, done }: Of<"tell">) {
  const say = useText();
  const t = useWords().lesson;
  const room = useRoom();
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<0 | 1 | null>(null);
  const now = task.rounds[round];
  useEffect(() => {
    room?.breathe?.(now.show);
  }, [room, now.show]);
  const pick = (choice: 0 | 1) => {
    setPicked(choice);
    if (round === task.rounds.length - 1) done();
  };
  if (picked === null)
    return (
      <div className={styles.pair}>
        {task.choices.map((c, i) => (
          <Action key={i} tone="floor" size="large" wide onClick={() => pick(i as 0 | 1)}>
            {say(c)}
          </Action>
        ))}
      </div>
    );
  const right = picked === now.is;
  return (
    <>
      <Said tone={right ? "good" : "off"}>{say(right ? now.right : now.wrong)}</Said>
      {round < task.rounds.length - 1 && (
        <div className={styles.act}>
          <Action
            tone="floor"
            size="large"
            wide
            onClick={() => {
              setRound(round + 1);
              setPicked(null);
            }}
          >
            {t.again}
          </Action>
        </div>
      )}
    </>
  );
}

/** Up to this distance the hands are where they belong, in centimetres. */
const NEAR = 2;

function Place({ task, done }: Of<"place">) {
  const say = useText();
  const t = useWords().lesson;
  const room = useRoom();
  const pulled = useRef(false);
  const [off, setOff] = useState<{ along: number; across: number } | null>(null);
  const right = !!off && Math.hypot(off.along, off.across) <= NEAR;
  const look = () => {
    const now = room?.off?.();
    if (!now) return;
    setOff(now);
    if (!pulled.current && Math.hypot(now.along, now.across) <= NEAR) done();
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
  const side = !!off && Math.abs(off.across) > Math.abs(off.along);
  return (
    <>
      <div
        className={styles.touch}
        role="application"
        tabIndex={0}
        aria-label={t.move}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pulled.current = true;
          pull(e);
        }}
        onPointerMove={(e) => pulled.current && pull(e)}
        onPointerUp={free}
        onPointerCancel={free}
        onKeyDown={(e) => {
          const by = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[e.key];
          if (!by || !room) return;
          e.preventDefault();
          room.move?.(by[0], by[1]);
          look();
        }}
      />
      {off && (
        <Said tone={right ? "good" : "off"}>
          {right
            ? say(task.done)
            : `${Math.round(Math.abs(side ? off.across : off.along))} ${say(side ? task.far.side : off.along > 0 ? task.far.along : task.far.back)}`}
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
    let kept = 0;
    let before = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const live = pace(times.current, now);
      setRate(live);
      if (live !== null && stand(live) === "inside") kept += (now - before) / 1000;
      else if (live === null) kept = 0;
      before = now;
      setHeld((h) => (h >= task.seconds ? h : Math.min(task.seconds, kept)));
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
        <Pace rate={rate} />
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

function Choose({ task, done }: Of<"choose">) {
  const say = useText();
  const room = useRoom();
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const pick = (i: number) => {
    const next = new Set(picked).add(i);
    setPicked(next);
    room?.picked?.(i);
    if (task.options.every((o, k) => !o.right || next.has(k))) done();
  };
  return (
    <ul className={styles.options}>
      {task.options.map((o, i) => (
        <li key={i} data-open={picked.has(i) ? (o.right ? "right" : "wrong") : undefined}>
          <button type="button" onClick={() => pick(i)} aria-expanded={picked.has(i)}>
            {say(o.text)}
          </button>
          {picked.has(i) && <p aria-live="polite">{say(o.say)}</p>}
        </li>
      ))}
    </ul>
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
  const [round, setRound] = useState(0);
  const [pressed, setPressed] = useState<boolean | null>(null);
  const now = task.rounds[round];
  const last = round === task.rounds.length - 1;
  useEffect(() => {
    room?.breathe?.(now.show);
  }, [room, now.show]);
  const decide = (press: boolean) => {
    setPressed(press);
    // Only the right press happens in the picture.
    if (press && now.press) room?.picked?.(round);
    if (last) done();
  };
  if (pressed === null)
    return (
      <div className={styles.pair}>
        <Action size="large" wide onClick={() => decide(true)}>
          {say(task.act)}
        </Action>
        <Action tone="floor" size="large" wide onClick={() => decide(false)}>
          {t.notYet}
        </Action>
      </div>
    );
  const right = pressed === now.press;
  return (
    <>
      <Said tone={right ? "good" : "off"}>{say(right ? now.right : now.wrong)}</Said>
      {!last && (
        <div className={styles.act}>
          <Action
            tone="floor"
            size="large"
            wide
            onClick={() => {
              setRound(round + 1);
              setPressed(null);
            }}
          >
            {t.goOn}
          </Action>
        </div>
      )}
    </>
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
  const pick = (i: number) => {
    if (i < found) return;
    if (i !== found) return setSlip(i);
    setSlip(null);
    setFound(found + 1);
    room?.picked?.(i);
    if (found + 1 >= n) done();
  };
  return (
    <>
      <ol className={styles.order}>
        {way.map((i) => (
          <li key={i} data-found={i < found || undefined} data-slip={slip === i || undefined}>
            <button type="button" onClick={() => pick(i)} aria-disabled={i < found || undefined}>
              <b aria-hidden="true">{i < found ? i + 1 : ""}</b>
              <span>{say(task.items[i])}</span>
            </button>
          </li>
        ))}
      </ol>
      {found >= n ? <Said>{say(task.done)}</Said> : slip !== null && <Said tone="off">{say(task.slip)}</Said>}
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
