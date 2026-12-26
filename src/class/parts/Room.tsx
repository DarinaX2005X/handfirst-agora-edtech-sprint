"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { kept } from "@/stage/keep";
import { stillWanted, useStage } from "@/stage/useStage";
import type { ClassRoom, Seat } from "../room/ClassRoom";
import styles from "./Room.module.css";

export interface Named extends Seat {
  name: string;
  /** Said on the card while one looks at it. */
  more?: string;
}
type Card = { id: string; x: number; y: number; wide: number };

type Props = {
  /** Says for people who cannot see it what the picture shows. */
  label: string;
  /** Resolves when it is known who is in the room. The page opens only then. */
  first: () => Promise<Seat[]>;
  seats: Named[];
  /** Stands on the wall. The people begin below it. */
  children?: ReactNode;
  onPick?: (id: string) => void;
  /** Lower than the whole window. */
  low?: boolean;
};

const PEOPLE_AT_LEAST = 0.42;
/** So many fit into one row. */
const FEW = 6;

/** The room of a class with its wall, its people and a name card before each cushion. */
export function Room({ label, first, seats, children, onPick, low }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wall = useRef<HTMLDivElement>(null);
  const scene = useRef<ClassRoom | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [looked, setLooked] = useState<string | null>(null);
  const order = seats.map((s) => `${s.id} ${s.is} ${s.rate} ${s.good}`).join();
  const now = useRef(seats);
  useEffect(() => {
    now.current = seats;
  });

  const fit = useCallback((s: ClassRoom, w: number, h: number) => {
    const words = wall.current ? wall.current.offsetTop + wall.current.offsetHeight : 0;
    // The heads of the last row may reach up beside the words, never over them. On a narrow screen there is
    // nothing beside the words, so the people begin below them, however long they are.
    // Neither do a few people need more height than there is.
    const top = w < 760 || now.current.length <= FEW ? words + 8 : Math.min(words + 8, h * (1 - PEOPLE_AT_LEAST));
    const edge = w < 760 ? 0.02 : 0.05;
    s.frame(w, h, { x: w * edge, y: top, w: w * (1 - 2 * edge), h: h - top - (w < 760 ? 30 : 44) });
    setCards(s.cards());
  }, []);

  useStage(
    "class",
    canvas,
    async () => {
      const [room, people] = await Promise.all([
        kept("class room", async () => {
          const r = new (await import("../room/ClassRoom")).ClassRoom();
          await r.load();
          return r;
        }),
        first(),
      ]);
      room.fill(people, true);
      const still = stillWanted();
      return { scene: room, frame: (dt) => room.tick(dt, still), states: room.states(), fit: (w, h) => fit(room, w, h) };
    },
    (s) => {
      scene.current = s;
      s.fill(now.current);
      setCards(s.cards());
    },
  );

  useEffect(() => {
    const s = scene.current;
    if (!s) return;
    s.fill(now.current);
    setCards(s.cards());
  }, [order]);

  // The words on the wall may grow, for example with another language or a longer name.
  useEffect(() => {
    if (!wall.current) return;
    const watch = new ResizeObserver(() => {
      const c = canvas.current;
      if (scene.current && c) fit(scene.current, c.clientWidth, c.clientHeight);
    });
    watch.observe(wall.current);
    return () => watch.disconnect();
  }, [fit]);

  const look = (id: string | null) => {
    if (id === looked) return;
    scene.current?.lookAt(id);
    setLooked(id);
  };
  /** The person under the pointer: whoever is nearest to the viewer, when several stand behind each other. */
  const under = (x: number, y: number) =>
    [...cards].sort((a, b) => b.y - a.y).find((c) => Math.abs(c.x - x) < c.wide * 0.42 && y < c.y + 20 && y > c.y - c.wide * 1.15)?.id ?? null;
  const byId = new Map(seats.map((s) => [s.id, s]));
  // On a narrow screen the cards of a whole class would hide it. A tap shows one name at a time.
  const crowded = cards.length > 4 && (cards[0]?.wide ?? 0) < 84;

  return (
    <section
      className={styles.room}
      data-low={low || undefined}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const box = e.currentTarget.getBoundingClientRect();
        look(under(e.clientX - box.left, e.clientY - box.top));
      }}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse") return;
        const box = e.currentTarget.getBoundingClientRect();
        look(under(e.clientX - box.left, e.clientY - box.top));
      }}
      onPointerLeave={(e) => e.pointerType === "mouse" && look(null)}
    >
      <canvas ref={canvas} className={styles.picture} role="img" aria-label={label} />
      <div ref={wall} className={styles.wall}>
        {children}
      </div>
      <ul className={styles.cards}>
        {cards.map((c) => {
          const s = byId.get(c.id);
          if (!s?.name || (crowded && looked !== s.id)) return null;
          const style = { left: c.x, top: c.y, maxWidth: Math.max(58, c.wide * 0.98), fontSize: Math.min(18, Math.max(12.5, c.wide * 0.125)) };
          const inside = (
            <>
              <span>{s.name}</span>
              {looked === s.id && s.more && <em>{s.more}</em>}
            </>
          );
          return (
            <li key={c.id} style={style} data-looked={looked === s.id || undefined}>
              {onPick ? (
                <button type="button" onClick={() => onPick(s.id)} onFocus={() => look(s.id)} onBlur={() => look(null)}>
                  {inside}
                </button>
              ) : (
                <p>{inside}</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
