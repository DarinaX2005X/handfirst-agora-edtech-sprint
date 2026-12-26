"use client";

import { useCallback, useState } from "react";
import { Footer } from "@/ui/Footer";
import { Opening } from "@/ui/Opening";
import { api, reason } from "../api";
import { useDays } from "../days";
import { daysTo } from "../insight";
import { WAITING } from "../lead/seats";
import { tokenIn } from "../links";
import { belongNoMore, mine } from "../mine";
import { Bar } from "../parts/Bar";
import { Refused } from "../parts/Refused";
import { type Named, Room } from "../parts/Room";
import type { Door as DoorView, MyView, Refusal } from "../types";
import { useClassWords } from "../words";
import styles from "./Door.module.css";
import { JoinForm } from "./JoinForm";
import { remember } from "./join";
import { Mine, MineWall } from "./Mine";

/** Everybody in the class without a name, and this learner in the middle of the first row. */
function crowd(people: number, practised: number, me: MyView["me"] | null): Named[] {
  const pushing = !!me?.shown.length;
  const others = me ? people - 1 : people;
  const all: Named[] = Array.from({ length: others }, (_, i) => ({
    id: `somebody ${i}`,
    name: "",
    is: i < practised - Number(pushing) ? "pushing" : "away",
    rate: 104 + ((i * 5) % 13),
    good: true,
  }));
  const self: Named = me ? { id: me.id, name: me.name, is: pushing ? "pushing" : "away", rate: null, good: true } : WAITING[0];
  all.splice(Math.min(3, Math.floor((all.length + 1) / 2)), 0, self);
  return all;
}

type Is = { at: "door"; door: DoorView; code: string } | { at: "in"; me: MyView; token: string } | { at: "no"; why: Refusal } | { at: "left" } | null;

/** The own side when this device belongs to the class already, and otherwise the door. */
async function find(code: string | undefined): Promise<Is> {
  try {
    if (!code) {
      const token = tokenIn(location.hash);
      const me = await api.me(token);
      remember(token, "me", me);
      return { at: "in", me, token };
    }
    let member = mine().joined.find((x) => x.door === code);
    const door = member ? null : await api.look(code);
    member ??= mine().joined.find((x) => x.place === door!.place);
    if (member) {
      try {
        const me = await api.me(member.token);
        remember(member.token, code, me);
        return { at: "in", me, token: member.token };
      } catch (e) {
        if (reason(e) !== "nothing") throw e;
        // Taken out by the trainer, or the class is gone.
        belongNoMore(member.place);
      }
    }
    return { at: "door", door: door ?? (await api.look(code)), code };
  } catch (e) {
    return { at: "no", why: reason(e) };
  }
}

const seatsOf = (x: Is): Named[] =>
  x?.at === "in" ? crowd(x.me.people, x.me.practised, x.me.me) : x?.at === "door" ? crowd(x.door.people, x.door.practised, null) : WAITING;

/**
 * The page behind the link of a class. Whoever comes for the first time sees who invites them and joins;
 * whoever is in it already sees their own side. Without a code it is the own page on another device.
 */
export function Door({ code }: { code?: string }) {
  const t = useClassWords();
  const days = useDays();
  const [is, setIs] = useState<Is>(null);
  const [now] = useState(() => Date.now());
  const first = useCallback(async () => {
    const x = await find(code);
    setIs(x);
    return seatsOf(x);
  }, [code]);
  const show = (x: Is) => {
    setIs(x);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const day = is?.at === "door" ? is.door.day : null;
  const far = day ? daysTo(day, now) : 0;
  return (
    <>
      <Opening />
      <Bar />
      <main>
        <Room label={t.lead.room} first={first} seats={seatsOf(is)}>
          {is?.at === "door" && (
            <div className={styles.door}>
              <div className={styles.asks}>
                <h1>{is.door.name}</h1>
                <p>{far >= 0 ? t.door.asks(is.door.lead) : t.door.asksAfter(is.door.lead)}</p>
                {day && <p>{far >= 0 ? t.lead.on(days.long(day), far) : t.lead.was(days.long(day), -far)}</p>}
                <p>{t.door.inside(is.door.people)}</p>
              </div>
              <JoinForm door={is.door} code={is.code} onIn={(me, token) => show({ at: "in", me, token })} />
            </div>
          )}
          {is?.at === "in" && <MineWall view={is.me} />}
          {is?.at === "no" && <Refused why={is.why} again={async () => setIs(await find(code))} />}
          {is?.at === "left" && (
            <div className={styles.left} role="status">
              <h1>{t.mine.left}</h1>
              <p>{t.mine.leftLine}</p>
            </div>
          )}
        </Room>
        {is?.at === "in" && (
          <Mine
            view={is.me}
            token={is.token}
            door={code ?? "me"}
            onChange={(me) => {
              remember(is.token, code ?? "me", me);
              setIs({ ...is, me });
            }}
            onLeave={() => {
              belongNoMore(is.me.place);
              show({ at: "left" });
            }}
          />
        )}
      </main>
      <Footer />
    </>
  );
}
