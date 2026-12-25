"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { build } from "@/stage/arrival";
import { ActionLink } from "@/ui/Action";
import { useWords } from "@/words";
import styles from "./Game.module.css";

const MOMENTS = ["evening", "fall", "people"] as const;
type Moment = (typeof MOMENTS)[number];
/** An ordinary evening long enough to look around, and one second in which it ends. */
const LASTS = { evening: 2600, fall: 1250 };

/** The moment the game is about, told with three pictures of the game itself. */
export function Game() {
  const t = useWords().game;
  const root = useRef<HTMLElement>(null);
  // Without scripts, and for whoever wants no movement, the last picture and all the words stand there.
  const [moment, setMoment] = useState<Moment>("people");
  const [round, setRound] = useState(0);

  useEffect(() => {
    const pictures = [...root.current!.querySelectorAll("img")];
    build("game", async (step) => {
      for (const [i, picture] of pictures.entries()) {
        await picture.decode().catch(() => undefined);
        step((i + 1) / pictures.length);
      }
    });
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    let told = false;
    const stop = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    const watch = new IntersectionObserver(
      (all) => {
        const e = all.at(-1)!;
        if (e.intersectionRatio > 0.55 && !told) {
          told = true;
          timers = [
            setTimeout(() => setMoment("fall"), LASTS.evening),
            setTimeout(() => setMoment("people"), LASTS.evening + LASTS.fall),
          ];
        } else if (!e.isIntersecting) {
          // Out of sight the evening begins anew.
          stop();
          told = false;
          setMoment("evening");
        }
      },
      { threshold: [0, 0.56] },
    );
    watch.observe(el);
    return () => {
      stop();
      watch.disconnect();
    };
  }, [round]);

  return (
    <section id="game" ref={root} className={styles.game} data-moment={moment} aria-labelledby="game-title">
      <div className={styles.street} role="img" aria-label={t.scene}>
        {MOMENTS.map((m) => (
          <Image key={m} src={`/game/stills/${m}.webp`} alt="" fill sizes="100vw" loading="eager" data-picture={m} />
        ))}
      </div>
      <div className={styles.words}>
        <h2 id="game-title">
          {t.before} <span>{t.after}</span>
        </h2>
        <div className={styles.then}>
          <p>{t.line}</p>
          <p className={styles.ways}>
            <ActionLink href="/game" size="large">
              {t.play}
            </ActionLink>
            <button
              type="button"
              onClick={() => {
                setMoment("evening");
                setRound(round + 1);
              }}
            >
              {t.again}
            </button>
          </p>
        </div>
      </div>
    </section>
  );
}
