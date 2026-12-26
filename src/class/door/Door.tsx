"use client";

import { useCallback, useEffect, useState } from "react";
import { Footer } from "@/ui/Footer";
import { Opening } from "@/ui/Opening";
import { useLang } from "@/words";
import { api, reason } from "../api";
import { useDays } from "../days";
import { daysTo } from "../insight";
import { WAITING } from "../lead/seats";
import { homeOf, placeIn, tokenIn } from "../links";
import { belongNoMore, type Joined, mine } from "../mine";
import { Bar } from "../parts/Bar";
import { Refused } from "../parts/Refused";
import { type Named, Room } from "../parts/Room";
import type { Door as DoorView, MyView, Refusal } from "../types";
import { Family, familySeats, FamilyWall } from "../together/Family";
import { useTeamWords } from "../together/words";
import { useClassWords } from "../words";
import styles from "./Door.module.css";
import { IsItYou } from "./IsItYou";
import { JoinForm } from "./JoinForm";
import { refresh, remember } from "./join";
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

type Is =
  | { at: "door"; door: DoorView; code: string }
  | { at: "in"; me: MyView; token: string }
  /** A square was opened. Nothing is taken over before the person has said that it is theirs. */
  | { at: "asked"; me: MyView; token: string; held: Joined | null }
  | { at: "no"; why: Refusal }
  | { at: "left" }
  | null;

/** The own side when this device belongs to the class already, and otherwise the door. */
async function find(code: string | undefined): Promise<Is> {
  try {
    if (!code) {
      const token = tokenIn(location.hash);
      const me = await api.me(token);
      const held = mine().joined.find((x) => x.place === me.place) ?? null;
      if (held?.token === token) return { at: "in", me, token };
      return { at: "asked", me, token, held };
    }
    const home = placeIn(code);
    let member = mine().joined.find((x) => x.place === home || x.door === code);
    if (home && !member) return { at: "no", why: "homeless" };
    const door = member ? null : await api.look(code);
    member ??= mine().joined.find((x) => x.place === door!.place);
    if (member) {
      try {
        const me = await api.me(member.token);
        refresh(member.token, me);
        return { at: "in", me, token: member.token };
      } catch (e) {
        if (reason(e) !== "nothing") throw e;
        // Taken out by the trainer, or the class is gone.
        belongNoMore(member.place);
        if (home) return { at: "no", why: "nothing" };
      }
    }
    return { at: "door", door: door ?? (await api.look(code)), code };
  } catch (e) {
    return { at: "no", why: reason(e) };
  }
}

const seatsOf = (x: Is): Named[] =>
  x?.at === "in" && x.me.kind === "family" ? familySeats(x.me, Date.now()) : x?.at === "in" ? crowd(x.me.people, x.me.practised, x.me.me) : x?.at === "door" ? crowd(x.door.people, x.door.practised, null) : WAITING;

/**
 * The page behind the link of a class. Whoever comes for the first time sees who invites them and joins;
 * whoever is in it already sees their own side. Without a code it is the own page on another device.
 */
export function Door({ code }: { code?: string }) {
  const t = useClassWords();
  const family = useTeamWords().family;
  const days = useDays();
  const lang = useLang();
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
  /** The key leaves the address bar as soon as this device can find the way back without it. */
  const hideKey = (v: MyView) => {
    if (!code && mine().joined.some((x) => x.place === v.place)) history.replaceState(null, "", homeOf(lang, v));
  };
  useEffect(() => {
    if (is?.at === "in") hideKey(is.me);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each place that is opened
  }, [is?.at]);
  const inside = (x: Extract<Is, { at: "in" }>) => ({
    view: x.me,
    token: x.token,
    onChange: (me: MyView) => {
      refresh(x.token, me);
      setIs({ ...x, me });
    },
    onLeave: () => {
      belongNoMore(x.me.place);
      show({ at: "left" });
    },
  });
  const day = is?.at === "door" ? is.door.day : null;
  const far = day ? daysTo(day, now) : 0;
  return (
    <>
      <Opening />
      <Bar />
      <main>
        <Room label={is?.at === "in" && is.me.kind === "family" ? family.room : t.lead.room} first={first} seats={seatsOf(is)}>
          {is?.at === "door" && (
            <div className={styles.door}>
              <div className={styles.asks}>
                <h1>{is.door.name}</h1>
                <p>{is.door.kind === "family" ? t.door.family : far >= 0 ? t.door.asks(is.door.lead) : t.door.asksAfter(is.door.lead)}</p>
                {day && <p>{far >= 0 ? t.lead.on(days.long(day), far) : t.lead.was(days.long(day), -far)}</p>}
                <p>{t.door.inside(is.door.people)}</p>
              </div>
              <JoinForm door={is.door} code={is.code} onIn={(me, token) => show({ at: "in", me, token })} />
            </div>
          )}
          {is?.at === "in" && (is.me.kind === "family" ? <FamilyWall view={is.me} /> : <MineWall view={is.me} />)}
          {is?.at === "asked" && (
            <IsItYou
              view={is.me}
              held={is.held}
              yes={() => {
                remember(is.token, `at-${is.me.place}`, is.me);
                show({ at: "in", me: is.me, token: is.token });
              }}
              no={async () => {
                // Without the key: the own place when there is one here, and otherwise the way to the real door.
                history.replaceState(null, "", homeOf(lang, is.me));
                show(await find(`at-${is.me.place}`));
              }}
            />
          )}
          {is?.at === "no" && <Refused why={is.why} again={async () => setIs(await find(code))} />}
          {is?.at === "left" && (
            <div className={styles.left} role="status">
              <h1>{t.mine.left}</h1>
              <p>{t.mine.leftLine}</p>
            </div>
          )}
        </Room>
        {is?.at === "in" && (is.me.kind === "family" ? <Family {...inside(is)} /> : <Mine {...inside(is)} />)}
      </main>
      <Footer />
    </>
  );
}
