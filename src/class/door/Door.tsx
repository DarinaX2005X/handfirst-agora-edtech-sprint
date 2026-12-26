"use client";

import { useCallback, useEffect, useState } from "react";
import { Footer } from "@/ui/Footer";
import { Opening } from "@/ui/Opening";
import { useLang } from "@/words";
import { api, No, reason } from "../api";
import { useDays } from "../days";
import { daysTo } from "../insight";
import { WAITING } from "../lead/seats";
import { at, homeOf, linkIn, placeIn } from "../links";
import { belongNoMore, type Joined, mine, newKey } from "../mine";
import { Bar } from "../parts/Bar";
import { Refused } from "../parts/Refused";
import { type Named, Room } from "../parts/Room";
import { Waking } from "../parts/Waking";
import type { Door as DoorView, MyView, Refusal, Ticket } from "../types";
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
  | { at: "in"; me: MyView; pass: string }
  /** A link for one more device was opened. Nothing is taken over before the person has said that it is theirs. */
  | { at: "asked"; whose: Ticket; link: string; held: Joined | null }
  | { at: "no"; why: Refusal }
  | { at: "left" | "forgotten" }
  | null;

/** A link for one device that opens nothing was used already, or is too old. */
const late = (e: unknown): never => {
  throw reason(e) === "nothing" ? new No("late") : e;
};

/** The own side when this device belongs to the class already, and otherwise the door. */
async function find(code: string | undefined): Promise<Is> {
  try {
    if (!code) {
      const given = linkIn(location.hash);
      if (!given) return { at: "no", why: "homeless" };
      const whose = await api.whose(given.link).catch(late);
      const held = mine().joined.find((x) => x.place === whose.place) ?? null;
      // A link of a trainer belongs on the trainer's page.
      if (whose.me === null) return { at: "no", why: "late" };
      // This device is inside already, as the same person: the link is left for the other one.
      if (held?.me === whose.me) return { at: "in", me: await api.me(held.pass), pass: held.pass };
      return { at: "asked", whose, link: given.link, held };
    }
    const home = placeIn(code);
    let member = mine().joined.find((x) => x.place === home || x.door === code);
    if (home && !member) return { at: "no", why: "homeless" };
    const door = member ? null : await api.look(code);
    member ??= mine().joined.find((x) => x.place === door!.place);
    if (member) {
      try {
        const me = await api.me(member.pass);
        refresh(member.pass, me);
        return { at: "in", me, pass: member.pass };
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
  // Made once, so that a second press lets the same device in and no other one.
  const [key] = useState(newKey);
  const [busy, setBusy] = useState(false);
  const first = useCallback(async () => {
    const x = await find(code);
    setIs(x);
    return seatsOf(x);
  }, [code]);
  const show = (x: Is) => {
    setIs(x);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  /** The link leaves the address bar as soon as this device can find the way back without it. */
  const hideKey = (v: MyView) => {
    if (!code && mine().joined.some((x) => x.place === v.place)) history.replaceState(null, "", homeOf(lang, v));
  };
  useEffect(() => {
    if (is?.at === "in") hideKey(is.me);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each place that is opened
  }, [is?.at]);
  // A link for this device may be opened in the very tab that shows this page already.
  useEffect(() => {
    if (code) return;
    const other = () => void find(undefined).then(setIs);
    addEventListener("hashchange", other);
    return () => removeEventListener("hashchange", other);
  }, [code]);
  const inside = (x: Extract<Is, { at: "in" }>) => ({
    view: x.me,
    pass: x.pass,
    onChange: (me: MyView) => {
      refresh(x.pass, me);
      setIs({ ...x, me });
    },
    onLeave: () => {
      belongNoMore(x.me.place);
      show({ at: "left" });
    },
    onForget: () => {
      belongNoMore(x.me.place);
      // Replaced, so that the way back in the browser does not lead to it either.
      history.replaceState(null, "", at(lang, x.me.kind === "family" ? "/together" : "/class"));
      show({ at: "forgotten" });
    },
  });
  const day = is?.at === "door" ? is.door.day : null;
  const far = day ? daysTo(day, now) : 0;
  return (
    <>
      <Opening />
      <Waking />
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
              <JoinForm door={is.door} code={is.code} onIn={(me, pass) => show({ at: "in", me, pass })} />
            </div>
          )}
          {is?.at === "in" && (is.me.kind === "family" ? <FamilyWall view={is.me} /> : <MineWall view={is.me} />)}
          {is?.at === "asked" && (
            <IsItYou
              whose={is.whose}
              held={is.held}
              busy={busy}
              yes={async () => {
                setBusy(true);
                try {
                  const { view, pass } = await api.enter<MyView>(is.link, key).catch(late);
                  const before = is.held?.pass;
                  remember(pass, `at-${view.place}`, view);
                  // The place this device held before keeps no key that nobody has any more.
                  if (before) void api.forget(before).catch(() => undefined);
                  show({ at: "in", me: view, pass });
                } catch (e) {
                  show({ at: "no", why: reason(e) });
                }
                setBusy(false);
              }}
              no={async () => {
                // Without the link: the own place when there is one here, and otherwise the way to the real door.
                const home = homeOf(lang, { kind: is.whose.kind, place: is.whose.place });
                history.replaceState(null, "", home);
                show(await find(`at-${is.whose.place}`));
              }}
            />
          )}
          {is?.at === "no" && <Refused why={is.why} again={async () => setIs(await find(code))} />}
          {(is?.at === "left" || is?.at === "forgotten") && (
            <div className={styles.left} role="status">
              <h1>{t.mine[is.at]}</h1>
              <p>{is.at === "left" ? t.mine.leftLine : t.mine.forgottenLine}</p>
            </div>
          )}
        </Room>
        {is?.at === "in" && (is.me.kind === "family" ? <Family {...inside(is)} /> : <Mine {...inside(is)} />)}
      </main>
      <Footer />
    </>
  );
}
