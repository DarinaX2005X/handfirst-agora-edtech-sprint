"use client";

import { useEffect, useRef, useState } from "react";
import { type Card, pageOf } from "@/data/shelf";
import { CAST, ROOMS } from "@/lesson/rooms";
import type { Topic } from "@/lessons/checks/types";
import type { LessonId } from "@/lessons/types";
import type { Standing } from "@/lib/standing";
import { early } from "@/stage/early";
import { kept } from "@/stage/keep";
import { stillWanted, useStage } from "@/stage/useStage";
import { Action, ActionLink } from "@/ui/Action";
import { useText, useWords } from "@/words";
import { agree } from "@/words/count";
import { driver, LIVE } from "./living";
import styles from "./Now.module.css";
import { OneCheck } from "./OneCheck";

type Props = {
  /** Null as long as the browser has not been asked. */
  state: Standing | null;
  cards: Card[];
  /** The skill that is being asked about. */
  topic: Topic | null;
  stay: (topic: Topic) => void;
  pick: (topic: Topic) => void;
  day: (days: number) => string;
  met: string[];
};

/** What the page is about at this moment: the lesson it speaks of, and the picture of it. */
function subject(state: Standing | null, topic: Topic | null): { lesson: LessonId | "call"; picture?: string } {
  if (topic) return { lesson: topic };
  const now = state?.now;
  if (now?.kind === "due") return { lesson: now.topic };
  if (now?.kind === "middle") {
    const { picture } = now.card.steps[now.at];
    return { lesson: now.card.id, picture: picture === "inside" ? undefined : picture };
  }
  if (now?.kind === "next") return { lesson: now.card.id };
  // Somebody new, and somebody who has done everything: the heart, with another view of it than on its card.
  return { lesson: "compressions", picture: "goon" };
}

/** The one thing for now, beside the one living picture of the page. */
export function Now({ state, cards, topic, stay, pick, day, met }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const about = subject(state, topic);
  const wish = useRef(about);
  useEffect(() => {
    wish.current = about;
  });
  // Everybody of the room is asked for at once, and not only when its turn has come.
  const asked = useRef(false);
  useEffect(() => {
    if (!state || asked.current) return;
    asked.current = true;
    early(...(CAST[about.lesson === "call" ? "compressions" : about.lesson] ?? []).filter((f) => f !== "heart" && f !== "brain"));
  }, [state, about.lesson]);
  const [living, setLiving] = useState<LessonId | null>(null);
  const [round, setRound] = useState(0);
  useStage("shelf", canvas, async () => {
    await document.fonts.load("800 60px 'Phudu Variable'");
    // The room is the one of the lesson itself, so opening the lesson from here takes no time.
    const { lesson, picture } = wish.current;
    const id = lesson === "call" ? "compressions" : lesson;
    const scene = await kept(`lesson ${id}`, async () => {
      const s = await ROOMS[id]!();
      await s.load();
      return s;
    });
    const live = LIVE[id];
    const begin = () => {
      scene.show(picture ?? live.picture, true);
      if (live.holds && !picture) scene.push?.();
    };
    setLiving(id);
    let part = 1;
    const frame = driver(scene, stillWanted(), () => part);
    return {
      scene,
      frame,
      fit: (w, h) => {
        part = w / h;
      },
      states: [begin],
      partly: true,
    };
  });
  const shown = living === about.lesson;
  return (
    <section className={styles.now} data-now="">
      <div className={styles.words}>
        {!state ? null : topic && state.fresh[topic].last !== null ? (
          <Asked key={`${topic}-${round}`} topic={topic} met={met} stay={() => stay(topic)} more={() => setRound(round + 1)} />
        ) : (
          <Todo state={state} cards={cards} pick={pick} day={day} />
        )}
      </div>
      <div className={styles.view} data-still={!shown || undefined}>
        <canvas ref={canvas} aria-hidden="true" data-off={shown ? undefined : ""} />
        {living && !shown && (
          // A finished picture of the skill one has chosen: another room would have to be built first.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/shelf/${about.lesson}.webp`} alt="" width={640} height={560} />
        )}
      </div>
    </section>
  );
}

function Asked(props: { topic: Topic; met: string[]; stay: () => void; more: () => void }) {
  const t = useWords().progress;
  return <OneCheck {...props} name={t.names[props.topic]} />;
}

function Todo({ state, cards, pick, day }: Pick<Props, "cards" | "pick" | "day"> & { state: Standing }) {
  const words = useWords();
  const text = useText();
  const t = words.shelf;
  const p = words.progress;
  const { now } = state;
  const first = state.asked[0];
  if (now.kind === "middle") {
    const { card, at, left } = now;
    const line = left === null ? t.stopped.replace("{n}", `${at + 1}`).replace("{all}", `${card.steps.length}`) : agree(t.leftLine.replace("{n}", `${left}`));
    return (
      <>
        <h2>{left === null ? t.goOn : t.leftTitle}</h2>
        <p>{line.replace("{name}", p.names[card.id]).replace("{step}", text(card.steps[at].name))}</p>
        <div>
          <ActionLink href={card.href}>{t.on}</ActionLink>
        </div>
      </>
    );
  }
  if (now.kind === "next") {
    const { card } = now;
    return (
      <>
        <h2>{t.when[card.id]}</h2>
        <p>{t.next.replace("{name}", p.names[card.id]).replace("{minutes}", t.minutes.replace("{n}", `${card.minutes}`))}</p>
        <div>
          <ActionLink href={card.href}>{p.openLesson}</ActionLink>
        </div>
      </>
    );
  }
  if (now.kind === "rest" && first)
    return (
      <>
        <h2>{t.allDone}</h2>
        <p>{p.freshLine.replace("{when}", day(first.next)).replace("{name}", p.names[first.topic])}</p>
        <div className={styles.outs}>
          <ActionLink href="/game">{t.play}</ActionLink>
          <Action tone="floor" onClick={() => pick(first.topic)}>
            {p.askNow}
          </Action>
        </div>
      </>
    );
  return (
    <>
      <h2>{t.beginTitle}</h2>
      <p>{t.begin}</p>
      <div>
        <ActionLink href={cards[0]?.href ?? pageOf("compressions")}>{t.start}</ActionLink>
      </div>
    </>
  );
}
