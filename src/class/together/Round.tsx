"use client";

import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { pace } from "@/lib/pace";
import { knock, wakeSound } from "@/lib/sound";
import type { FailureCode } from "@/practice/types";
import { kept } from "@/stage/keep";
import { stillWanted, useStage } from "@/stage/useStage";
import { Action } from "@/ui/Action";
import { Opening } from "@/ui/Opening";
import { useWords } from "@/words";
import { useSay } from "@/words/say";
import { Bar } from "../parts/Bar";
import { called } from "./called";
import { type Cue, Drill, type Label, type Now, type Outcome } from "./drill";
import { cameraFeed, EXAMPLE_TURN, exampleFeed, type Feed, noFeed } from "./feed";
import { orderNow } from "./orders";
import { Over } from "./Over";
import { apart } from "./plates";
import styles from "./Round.module.css";
import { Setup } from "./Setup";
import type { TeamScene } from "./TeamScene";
import { useTeamWords } from "./words";

export interface Mate {
  id: string;
  name: string;
}
type Stage =
  | { at: "setup"; why?: FailureCode | null }
  | { at: "story" | "run"; feed: Feed; drill: Drill }
  | { at: "over"; outcome: Outcome; measured: boolean; example: boolean };

/** A name plate in the page: its size, and where it is drawn now. */
interface Card {
  el: HTMLElement;
  w: number;
  h: number;
  at: { x: number; y: number } | null;
}

/** People in the example. The page says that they are made up. */
const MADE_UP = ["Hoa", "Dũng", "Ngân", "Khoa"];
const BEAT = 110;

/** One emergency around one laptop, from the names of the people to what they talk about afterwards. */
export function Round() {
  const t = useTeamWords();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<TeamScene | null>(null);
  const [stage, setStage] = useState<Stage>({ at: "setup" });
  const [people, setPeople] = useState<Mate[]>([]);
  const example = stage.at !== "setup" && (stage.at === "over" ? stage.example : stage.feed.kind === "example");
  const shown = useMemo<Mate[]>(() => {
    const team = example ? MADE_UP.map((name, i) => ({ id: `example ${i}`, name })) : people;
    const names = called(team.map((p) => p.name));
    return team.map((p, i) => ({ id: p.id, name: names[i] }));
  }, [example, people]);
  const [cards] = useState(() => new Map<string, Card>());
  const boxed = useRef({ w: 0, h: 0 });
  /** Where the panels with the buttons are. */
  const panels = useRef<{ x: number; y: number; w: number; h: number }[]>([]);
  const placed = useCallback((at: { x: number; y: number; w: number; h: number }) => void (panels.current = [at]), []);

  useStage(
    "team",
    canvas,
    async () => {
      const s = await kept("team", async () => {
        const made = new (await import("./TeamScene")).TeamScene();
        await made.load();
        return made;
      });
      s.cast(["1", "2", "3", "4", "5", "6"]);
      s.play({ jobs: { 1: "push", 2: "next", 3: "call", 4: "fetch", 5: "watch", 6: "room" }, fetch: "going", pusher: "1" }, true);
      const still = stillWanted();
      return {
        scene: s,
        states: s.states(),
        frame: (dt) => {
          s.tick(dt, still);
          const { w, h } = boxed.current;
          const all = s.cards(w, h).flatMap((c) => {
            const card = cards.get(c.id);
            return card ? [{ ...c, w: card.w, h: card.h, job: card.el.dataset.job ?? "" }] : [];
          });
          for (const c of apart(all, { w, top: h * (w < 760 ? 0.44 : 0.5), bottom: h - (w < 760 ? 118 : 88) }, [...panels.current, s.centre(w, h)], s.faces(w, h))) {
            const card = cards.get(c.id)!;
            // A plate glides to its new place instead of jumping there.
            const k = still || !card.at ? 1 : 1 - Math.exp(-dt * 11);
            card.at = { x: (card.at?.x ?? 0) + (c.x - (card.at?.x ?? 0)) * k, y: (card.at?.y ?? 0) + (c.y - (card.at?.y ?? 0)) * k };
            card.el.style.opacity = c.clear ? "" : "0";
            card.el.style.transform = `translate(${card.at.x.toFixed(1)}px, ${card.at.y.toFixed(1)}px) translate(-50%, 0)`;
          }
        },
        fit: (w, h) => {
          boxed.current = { w, h };
          const top = h * (w < 760 ? 0.44 : 0.36);
          s.frame(w, h, { x: 0, y: top, w, h: h - top - (w < 760 ? 170 : 148) });
        },
      };
    },
    setScene,
  );

  // A camera or a timer never outlives the page.
  const running = useRef<Feed | null>(null);
  useEffect(() => () => running.current?.end(), []);
  const over = useCallback((outcome: Outcome, feed: Feed) => {
    feed.end();
    running.current = null;
    setStage({ at: "over", outcome, measured: feed.kind !== "none", example: feed.kind === "example" });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  /** Only ever called by a press: this is where the camera goes on. */
  const go = (kind: Feed["kind"], team: Mate[]) => {
    wakeSound();
    const gone = (why: FailureCode | null) => {
      running.current?.end();
      running.current = null;
      setStage({ at: "setup", why });
    };
    const feed = kind === "camera" ? cameraFeed(gone) : kind === "example" ? exampleFeed() : noFeed();
    running.current = feed;
    const ids = kind === "example" ? MADE_UP.map((_, i) => `example ${i}`) : team.map((p) => p.id);
    const drill = new Drill(ids, kind === "example" ? { turn: EXAMPLE_TURN * 1000 } : {});
    if (kind === "example") drill.begin(0);
    else setPeople(team);
    setStage({ at: kind === "example" ? "run" : "story", feed, drill });
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  // A link may lead straight to the example.
  const wanted = useSyncExternalStore(
    never,
    () => location.hash === "#example",
    () => false,
  );
  const begun = useRef(false);
  useEffect(() => {
    if (!wanted || !scene || begun.current) return;
    begun.current = true;
    go("example", []);
  }, [wanted, scene]);

  const live = stage.at === "story" || stage.at === "run";
  return (
    <>
      <Opening />
      {!live && <Bar />}
      <main className={styles.round} data-live={live || undefined}>
        <canvas ref={canvas} className={styles.picture} role="img" aria-label={t.scene} data-off={live ? undefined : ""} />
        {live && scene && (
          <Live
            key={stage.feed.kind}
            stage={stage}
            scene={scene}
            people={shown}
            cards={cards}
            placed={placed}
            begin={() => setStage({ ...stage, at: "run" })}
            over={over}
            leave={() => {
              stage.feed.end();
              running.current = null;
              setStage({ at: "setup" });
            }}
          />
        )}
        {stage.at === "setup" && <Setup people={people} why={stage.why ?? null} go={go} />}
        {stage.at === "over" && (
          <Over
            outcome={stage.outcome}
            people={shown}
            measured={stage.measured}
            example={stage.example}
            again={() => {
              // Everybody moves on by one, so that each has done everything after some rounds.
              const [first, ...rest] = people;
              if (first && !stage.example) setPeople([...rest, first]);
              setStage({ at: "setup" });
            }}
          />
        )}
      </main>
    </>
  );
}

const never = () => () => undefined;

type LiveProps = {
  stage: Extract<Stage, { at: "story" | "run" }>;
  scene: TeamScene;
  people: Mate[];
  cards: Map<string, Card>;
  /** Told whenever the panels with the buttons have moved or grown. */
  placed: (at: { x: number; y: number; w: number; h: number }) => void;
  begin: () => void;
  over: (outcome: Outcome, feed: Feed) => void;
  leave: () => void;
};

/** The screen while it runs. It has to be understood from the cushion, two steps away. */
function Live({ stage, scene, people, cards, placed, begin, over, leave }: LiveProps) {
  const { feed, drill } = stage;
  const wall = useRef<HTMLDivElement>(null);
  const tasks = useRef<HTMLDivElement>(null);
  // The name plates make room for the buttons, also when an order takes two lines or a question is longer.
  useLayoutEffect(() => {
    const tell = () => {
      const from = wall.current!.getBoundingClientRect();
      const box = tasks.current!.getBoundingClientRect();
      placed({ x: box.left - from.left + box.width / 2, y: box.top - from.top, w: box.width, h: box.height });
    };
    const watch = new ResizeObserver(tell);
    watch.observe(wall.current!);
    watch.observe(tasks.current!);
    return () => watch.disconnect();
  }, [placed]);
  const t = useTeamWords();
  const words = useWords();
  const name = useCallback((id: string) => people.find((p) => p.id === id)?.name ?? "", [people]);
  const [now, setNow] = useState<Now>(() => drill.look());
  const [bars, setBars] = useState<number[]>([]);
  const [rate, setRate] = useState<number | null>(null);
  const heard = useRef<{ change: number | null; tick: number }>({ change: null, tick: 9 });

  useEffect(() => {
    scene.byItself(false);
    scene.cast(people.map((p) => p.id));
    scene.play(drill.look(), true);
    return () => {
      scene.byItself(true);
      scene.still(false);
    };
  }, [scene, people, drill]);

  // Nobody touches the laptop for minutes, and the screen has to stay on meanwhile.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let over = false;
    navigator.wakeLock?.request("screen").then(
      (l) => (over ? void l.release() : (lock = l)),
      () => undefined,
    );
    return () => {
      over = true;
      void lock?.release();
    };
  }, []);

  // The story begins only when the camera is really there.
  const eye = useSyncExternalStore(
    useCallback((changed: () => void) => feed.practice?.onState(changed) ?? (() => undefined), [feed]),
    () => feed.practice?.state.stage ?? null,
    () => null,
  );
  const blind = eye === "idle" || eye === "asking" || eye === "loading";

  // Everything that comes in goes through the drill, and the screen shows what the drill says.
  useEffect(() => {
    if (stage.at !== "run") return;
    const times: number[] = [];
    const show = () => {
      const n = drill.look();
      setNow(n);
      scene.play(n);
      scene.still(n.phase === "first" || n.still !== null);
      if (n.phase === "over") over(drill.outcome(), feed);
      return n;
    };
    const offs = [
      feed.onPush((p) => {
        drill.push(p);
        scene.pushed();
        times.push(p.at);
        setRate(pace(times.slice(-8), feed.clock()));
        setBars(drill.marks());
        show();
      }),
      feed.onRecount((all) => {
        drill.recount(all);
        setBars(drill.marks());
        show();
      }),
      feed.onCue((cue) => {
        drill.press(cue, feed.clock());
        if (cue === "shock") scene.shocked();
        show();
      }),
    ];
    const timer = setInterval(() => {
      drill.tick(feed.clock());
      const n = show();
      // Three soft knocks count down to the change, and a higher one is the change itself.
      const left = n.change === null ? 9 : Math.ceil(n.change / 1000);
      if (left <= 3 && left < heard.current.tick && feed.kind !== "none") knock(left === 0);
      heard.current.tick = n.change === null ? 9 : left;
    }, 120);
    return () => {
      clearInterval(timer);
      offs.forEach((f) => f());
    };
  }, [stage.at, drill, feed, scene, over]);

  // Without a camera the site keeps the time, and the drill believes that somebody pushes along with it.
  useEffect(() => {
    if (stage.at !== "run" || feed.kind !== "none") return;
    let n = 0;
    const began = performance.now();
    let timer: ReturnType<typeof setTimeout>;
    const beat = () => {
      n++;
      if (drill.look().phase !== "away") {
        knock(true);
        drill.push({ at: feed.clock() });
        scene.pushed();
      }
      timer = setTimeout(beat, Math.max(0, began + 3000 + (n * 60_000) / BEAT - performance.now()));
    };
    timer = setTimeout(beat, 3000);
    return () => clearTimeout(timer);
  }, [stage.at, feed, drill, scene]);

  const press = (cue: Cue) => {
    if (cue === "begin") begin();
    drill.press(cue, feed.clock());
    if (cue === "shock") scene.shocked();
    const n = drill.look();
    setNow(n);
    scene.play(n);
  };
  const story = stage.at === "story";
  const order = story ? null : orderNow(now, name, t.now, rate, words.pace.unit);
  const title = order?.title ?? t.story.title;
  const pusher = name(now.pusher);
  const caller = name(Object.keys(now.jobs).find((id) => now.jobs[id] === "call") ?? now.next);
  const fetcher = name(Object.keys(now.jobs).find((id) => now.jobs[id] === "fetch") ?? now.next);
  return (
    <div className={styles.live} data-tone={order?.tone ?? "go"}>
      <div ref={wall} className={styles.wall}>
        <div className={styles.order} aria-live="assertive">
          <h1 key={order?.title ?? "story"} data-long={title.length > 15 || undefined}>
            {title}
          </h1>
          <p>{story ? t.story.line(pusher) : order!.line}</p>
        </div>
        <div ref={tasks} className={styles.tasks}>
          {now.buttons.map((b) =>
            b.cue === "said" && now.question !== null ? (
              <div key="call" className={styles.task}>
                <div>
                  <p className={styles.nodial}>{t.now.nodial}</p>
                  <p>{t.now.asks}</p>
                </div>
                <h2 key={now.question}>{words.call.turns[now.question].ask}</h2>
                <p>{now.question === 0 ? t.now.place(name(b.by)) : t.now.say(name(b.by))}</p>
                <Action wide onClick={() => press("said")}>
                  {t.buttons.said}
                </Action>
              </div>
            ) : b.cue === "begin" ? (
              <div key="begin" className={styles.task}>
                <blockquote>{t.story.say(pusher, caller, people.length === 2 ? caller : fetcher)}</blockquote>
                <Action size="large" wide disabled={blind} onClick={() => press("begin")}>
                  {t.buttons.begin}
                </Action>
                {blind && <p className={styles.wait}>{eye === "loading" ? words.practice.loading : words.practice.asking}</p>}
              </div>
            ) : (
              <div key={b.cue} className={styles.task} data-cue={b.cue}>
                <h2>{name(b.by)}</h2>
                <Action wide tone={b.cue === "back" ? "paper" : "shirt"} onClick={() => press(b.cue)}>
                  {t.buttons[b.cue]}
                </Action>
              </div>
            ),
          )}
        </div>
      </div>
      <ul className={styles.cards}>
        {people.map((p) => (
          <NamePlate key={p.id} person={p} job={labelOf(now, p.id)} cards={cards} />
        ))}
      </ul>
      <div className={styles.foot}>
        {feed.kind === "camera" && <Eye feed={feed} />}
        <Strip bars={bars} now={now} />
        {feed.kind === "example" && <p>{t.marked}</p>}
        <Action
          small
          tone="paper"
          onClick={() => {
            // Whoever stops in the middle still sees what has been measured until then.
            if (feed.kind === "none" || drill.marks().length < 20) return leave();
            drill.stop();
            over(drill.outcome(), feed);
          }}
        >
          {t.stop}
        </Action>
      </div>
    </div>
  );
}

/** Whoever has fetched the defibrillator does something else with it once they are back. */
function labelOf(now: Now, id: string): Label {
  const job = now.jobs[id] ?? "room";
  return job !== "fetch" || now.fetch === "going" ? job : now.fetch === "laying" ? "lay" : "shock";
}

/** The name and the task of one person. The picture writes its place, so it is not drawn again for that. */
function NamePlate({ person, job, cards }: { person: Mate; job: Label; cards: Map<string, Card> }) {
  const t = useTeamWords();
  const ref = useRef<HTMLLIElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const card: Card = { el, w: el.offsetWidth, h: el.offsetHeight, at: null };
    cards.set(person.id, card);
    // The size changes with the task. It is told, so that no picture has to ask for it.
    const watch = new ResizeObserver(() => {
      card.w = el.offsetWidth;
      card.h = el.offsetHeight;
    });
    watch.observe(el);
    return () => {
      watch.disconnect();
      cards.delete(person.id);
    };
  }, [person.id, cards]);
  return (
    <li ref={ref} data-job={job}>
      <strong>{person.name}</strong>
      <span>{t.jobs[job]}</span>
    </li>
  );
}

/** Every push of the round on one line. Where nobody pushed, the line stays empty. */
function Strip({ bars, now }: { bars: number[]; now: Now }) {
  const span = Math.max(60_000, now.clock * 1.08);
  return (
    <div className={styles.strip} aria-hidden="true">
      {bars.map((at) => (
        <i key={at} style={{ "--at": at / span } as CSSProperties} />
      ))}
    </div>
  );
}

/** A small picture of what the camera sees, with what is wrong when it does not see enough. */
function Eye({ feed }: { feed: Feed }) {
  const t = useTeamWords();
  const say = useSay();
  const place = useRef<HTMLDivElement>(null);
  const practice = feed.practice!;
  const state = useSyncExternalStore(
    useCallback((changed: () => void) => practice.onState(changed), [practice]),
    () => practice.state,
    () => practice.state,
  );
  useEffect(() => {
    if (feed.video) place.current?.prepend(feed.video);
  }, [feed]);
  const trouble = state.stage === "asking" ? null : state.trouble[0];
  return (
    <figure className={styles.eye} aria-label={t.camera}>
      <div ref={place} />
      {trouble && state.stage !== "doing" && <figcaption>{say.trouble[trouble]}</figcaption>}
    </figure>
  );
}
