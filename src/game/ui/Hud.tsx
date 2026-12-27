"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { FAILURE_WORDS } from "@/call";
import { useText } from "@/words";
import type { Call } from "../play/call";
import type { Run } from "../play/run";
import type { Option, PhoneView, Text, View } from "../play/types";
import { A, C, W } from "../play/words";
import { RATE } from "../sim/hands";
import styles from "./Game.module.css";
import type { Digits } from "./digits";
import { UI } from "./words";

/** Everything that hangs in the world, so that the loop can carry it along without asking React. */
export type Hung = Map<HTMLElement, { at: readonly [number, number, number] | null; who?: string }>;

function useHung(hung: RefObject<Hung>, at: readonly [number, number, number] | null, who?: string) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const map = hung.current;
    const el = ref.current;
    if (!el || !map) return;
    map.set(el, { at, who });
    return () => void map.delete(el);
  });
  return ref;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function Slab({ option, digit }: { option: Option; digit: number | null }) {
  const text = useText();
  return (
    <button type="button" className={styles.slab} data-next={option.next || undefined} onClick={option.run}>
      {digit !== null && <kbd aria-hidden="true">{digit}</kbd>}
      {text(option.label)}
    </button>
  );
}

function InWorld({ options, digits, hung, said }: { options: Option[]; digits: Digits; hung: RefObject<Hung>; said?: View["bubbles"][number] }) {
  const text = useText();
  const ref = useHung(hung, options[0].at!);
  return (
    <div ref={ref} className={styles.anchor} data-slabs="">
      {/* What one says yes or no to stands above it, and both come and go together. */}
      {said && (
        <p className={styles.said} aria-live="polite">
          {said.name && <b>{text(said.name)}</b>}
          {text(said.text)}
        </p>
      )}
      {options.map((o) => (
        <Slab key={o.id} option={o} digit={digits.of(o.id)} />
      ))}
    </div>
  );
}

function Voice({ bubble, hung }: { bubble: View["bubbles"][number]; hung: RefObject<Hung> }) {
  const text = useText();
  const ref = useHung(hung, null, bubble.who);
  return (
    <div ref={ref} className={styles.voice} data-tone={bubble.tone} aria-live="polite">
      <span key={bubble.id}>
        {bubble.name && <b>{text(bubble.name)}</b>}
        {text(bubble.text)}
      </span>
    </div>
  );
}

/** The speed of the pushes, right above the hands. The eye does not have to leave the chest. */
function Rhythm({ push, easy, at, hung }: { push: NonNullable<View["push"]>; easy: boolean; at: readonly [number, number, number]; hung: RefObject<Hung> }) {
  const text = useText();
  const ref = useHung(hung, at);
  const from = 60, to = 160;
  const where = push.rate === null ? 0.5 : Math.min(1, Math.max(0, (push.rate - from) / (to - from)));
  const stand = push.rate === null ? "none" : push.rate >= RATE.min - 3 && push.rate <= RATE.max + 4 ? "in" : "off";
  const good = push.note === W.good || push.note === W.begin;
  return (
    <div ref={ref} className={styles.rhythm} data-other={push.other || undefined}>
      <div className={styles.beat}>
        <strong>{push.rate ?? "–"}</strong>
        <div className={styles.scale} data-stand={stand} style={{ "--at": where } as React.CSSProperties}>
          <u />
          {easy && !push.other && push.count < 40 && <i className={styles.pulse} />}
          <b />
          <span style={{ left: "40%" }}>{RATE.min}</span>
          <span style={{ left: "60%" }}>{RATE.max}</span>
        </div>
      </div>
      {push.note && !push.other && <p data-good={good || undefined} aria-live="polite">{text(push.note)}</p>}
    </div>
  );
}

/** What is said when the hands do it right; everything else asks for a change. */
const GOOD = new Set<Text>([C.firm, C.hit, C.pull, A.holds, A.lean]);

/** Blows and pulls: how high the hand is, and how many of the five have been given. */
function Strike({ strike, hung }: { strike: NonNullable<View["strike"]>; hung: RefObject<Hung> }) {
  const text = useText();
  const ref = useHung(hung, strike.at);
  const good = GOOD.has(strike.note);
  return (
    <div ref={ref} className={styles.rhythm}>
      <div className={styles.fives}>
        {strike.kind !== "hold" && [1, 2, 3, 4, 5].map((n) => (
          <i key={n} data-on={n <= strike.n || undefined} />
        ))}
        <span style={{ "--power": strike.power } as React.CSSProperties} />
      </div>
      <p data-good={good || undefined} aria-live="polite">{text(strike.note)}</p>
    </div>
  );
}

function Phone({ phone, run, folds }: { phone: PhoneView; run: Run; folds: boolean }) {
  const text = useText();
  const call = run.call!;
  const heard = phone.speaker || phone.held;
  const [open, setOpen] = useState(false);
  // On a narrow screen it lies over him. While one kneels there, one line of it is enough until one wants to answer.
  if (folds && !open && phone.stage === "talk") {
    const news = phone.answers.find((a) => a.news);
    return (
      <section id={PANEL} className={styles.folded} aria-label={text(UI.phoneTitle)}>
        {heard && news && <button type="button" className={styles.news} onClick={news.run}>{text(news.label)}</button>}
        <button type="button" className={styles.unfold} onClick={() => (heard ? setOpen(true) : call.setSpeaker())}>
          <span>{heard ? (phone.says[phone.saying] ?? phone.says.at(-1) ?? "…") : text(UI.listening)}</span>
          <b>{text(heard ? UI.answer : UI.speakerOn)}</b>
        </button>
      </section>
    );
  }
  return (
    <section id={PANEL} className={styles.phone} aria-label={text(UI.phoneTitle)}>
      {phone.stage === "dial" ? (
        <>
          <p>{phone.line ? text(phone.line) : text(UI.dial)}</p>
          <p className={styles.digits} aria-live="polite">{phone.digits}</p>
          <div className={styles.pad}>
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <button key={d} type="button" onClick={() => call.press(d)}>{d}</button>
            ))}
            <button type="button" data-small="" onClick={() => call.wipe()}>{text(UI.wipe)}</button>
            <button type="button" onClick={() => call.press("0")}>0</button>
            <button type="button" data-call="" onClick={() => call.dial()}>{text(UI.dialButton)}</button>
          </div>
        </>
      ) : (
        <>
          <div className={styles.says} data-far={!heard || undefined} aria-live="polite">
            {phone.stage === "ringing" ? "…" : !heard ? text(UI.listening) : phone.says.length ? <Said phone={phone} /> : phone.line && text(phone.line)}
          </div>
          {heard && phone.stage === "talk" && (
            <>
              <Answers phone={phone} then={() => setOpen(false)} />
              <Own phone={phone} call={call} />
            </>
          )}
        </>
      )}
      <div className={styles.foot}>
        {phone.stage !== "dial" && (phone.speaker ? <span>{text(UI.speakerIsOn)}</span> : <button type="button" data-next="" onClick={() => call.setSpeaker()}>{text(UI.speakerOn)}</button>)}
        {phone.held ? <button type="button" onClick={() => run.putPhoneAway()}>{text(UI.putAway)}</button> : folds && <button type="button" onClick={() => setOpen(false)}>{text(UI.fold)}</button>}
      </div>
    </section>
  );
}

/** What the dispatcher says, with the sentence in front that is being spoken. A long instruction scrolls along with his voice. */
function Said({ phone }: { phone: PhoneView }) {
  const now = useRef<HTMLSpanElement>(null);
  const { says, saying } = phone;
  useEffect(() => {
    const el = now.current, box = el?.parentElement?.parentElement;
    if (el && box) box.scrollTo({ top: el.offsetTop - 12, behavior: "smooth" });
  }, [saying, says.length]);
  return (
    <p>
      {says.map((s, i) => (
        <span key={i} ref={i === saying ? now : undefined} data-now={i === saying || saying < 0 || undefined}>{s} </span>
      ))}
    </p>
  );
}

/** Numbers look like the plate over a door, names of streets stand two in a row, and sentences below one another. */
function Answers({ phone, then }: { phone: PhoneView; then?: () => void }) {
  const text = useText();
  const { asks, answers } = phone;
  const news = answers.find((a) => a.news), rest = answers.filter((a) => !a.news);
  if (!answers.length) return null;
  return (
    <>
      {/* It has nothing to do with his question, so it does not stand among the answers. */}
      {news && <button type="button" className={styles.news} onClick={() => (news.run(), then?.())}>{text(news.label)}</button>}
      <div className={styles.answers} data-asks={asks === "number" || asks === "street" || asks === "age" ? asks : undefined}>
        {rest.map((a) => (
          <button key={a.label.en} type="button" onClick={() => (a.run(), then?.())}>{text(a.label)}</button>
        ))}
      </div>
    </>
  );
}

/** The own words, typed or spoken. The browser's note about the microphone comes before the microphone. */
function Own({ phone, call }: { phone: PhoneView; call: Call }) {
  const text = useText();
  const [words, setWords] = useState("");
  const [asked, setAsked] = useState(false);
  const { ear } = phone;
  const speak = () => {
    setAsked(false);
    call.listen(true);
  };
  if (ear.on)
    return (
      <div className={styles.ear} data-open={ear.open || undefined}>
        <p aria-live="polite">{ear.words || text(ear.open ? UI.speakNow : UI.waitTurn)}</p>
        <button type="button" onClick={() => call.listen(false)}>{text(UI.stopSpeaking)}</button>
      </div>
    );
  if (asked)
    return (
      <div className={styles.ear}>
        <p>{ear.notice}</p>
        <button type="button" onClick={speak}>{text(UI.speak)}</button>
      </div>
    );
  return (
    <form
      className={styles.own}
      onSubmit={(e) => {
        e.preventDefault();
        call.tell(words);
        setWords("");
      }}
    >
      <input value={words} onChange={(e) => setWords(e.target.value)} placeholder={text(UI.ownWords)} aria-label={text(UI.ownWords)} maxLength={200} autoComplete="off" enterKeyHint="send" />
      {words.trim() ? <button type="submit">{text(UI.say)}</button> : <button type="button" onClick={() => setAsked(true)}>{text(UI.speak)}</button>}
      {ear.failure && <p>{text(FAILURE_WORDS[ear.failure])}</p>}
    </form>
  );
}

/** As long as the microphone is on, this stands on the screen, whatever else is shown. */
function Microphone({ call }: { call: Call }) {
  const text = useText();
  return (
    <div role="status">
      <button type="button" className={styles.microphone} onClick={() => call.listen(false)}>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <rect x="8.5" y="2" width="7" height="12.5" rx="3.5" fill="currentColor" />
          <path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        <span>{text(UI.microphoneOn)}</span> <b>{text(UI.turnOff)}</b>
      </button>
    </div>
  );
}

/** With both hands on the chest the call is a voice from the ground. On speaker one can still answer it. */
function Line({ phone, run }: { phone: PhoneView; run: Run }) {
  const text = useText();
  if (!phone.line) return null;
  return (
    <div id={LINE} className={styles.afar}>
      <p key={`${phone.line.en} ${phone.saying}`} className={styles.fromFar} aria-live="polite">
        {!phone.speaker ? text(UI.listening) : (phone.says[phone.saying] ?? phone.says.at(-1) ?? text(phone.line))}
      </p>
      {!phone.speaker && <button type="button" className={styles.news} onClick={() => run.call?.setSpeaker()}>{text(UI.speakerOn)}</button>}
      {phone.speaker && phone.stage === "talk" && <Answers phone={phone} />}
      {phone.speaker && phone.ear.on && <p className={styles.heard}>{phone.ear.words || text(phone.ear.open ? UI.speakNow : UI.waitTurn)}</p>}
    </div>
  );
}

/** What stands at the upper edge. The words in the picture keep out of its way. */
export const HEAD = "game-head";
/** The phone. What hangs in the picture does not go under it. */
export const PANEL = "game-phone";
/** The same while the hands are busy: only the sentence and the answers. */
export const LINE = "game-line";

/** Buttons as they stand on the screen: those of one person together, and the rest in the tray. */
export function inOrder(options: Option[]) {
  const groups: Option[][] = [];
  for (const o of options) {
    if (!o.at) continue;
    const g = o.person ? groups.find((x) => x[0].person === o.person) : undefined;
    if (g) g.push(o);
    else groups.push([o]);
  }
  const tray = options.filter((o) => !o.at);
  return { groups, tray, all: [...groups.flat(), ...tray] };
}

export function Hud({ run, view, hung, digits }: { run: Run; view: View; hung: RefObject<Hung>; digits: Digits }) {
  const text = useText();
  const { groups, tray, all } = inOrder(view.options);
  // The same view always gives the same numbers, so it does no harm to be drawn twice.
  digits.update(all.map((o) => o.id), view.question?.since ?? null, view.now);
  const mine = view.bubbles.find((b) => b.who === "me");
  const pushing = (!!view.push && !view.push.other) || !!view.strike;
  const listens = !!view.phone?.ear.on && !!run.call;
  const { x, z, yaw } = run.frame;
  // On a narrow screen it stands above the buttons, however many there are.
  const line = view.phone && pushing ? <Line phone={view.phone} run={run} /> : null;
  const replies = view.options.find((o) => o.id === "reply")?.person;
  const asks = replies ? view.bubbles.find((b) => b.who === replies) : undefined;
  const folds = view.kneels && !run.stage.wide && view.phone?.stage === "talk";
  // Just beyond the hands, over the far side of the chest.
  const over = [x + Math.sin(yaw) * 0.42, 0.24, z + Math.cos(yaw) * 0.42] as const;
  return (
    <div className={styles.over} data-pushing={pushing || undefined} data-listens={listens || undefined} data-phone={!view.phone ? undefined : pushing ? "afar" : folds ? "folds" : view.phone.held ? "held" : "laid"} data-reads={(view.phone?.held && ["street", "number", "near"].includes(view.phone.asks ?? "")) || undefined}>
      {listens && <Microphone call={run.call!} />}
      {view.push && <Rhythm push={view.push} easy={run.level === "easy"} at={over} hung={hung} />}
      {view.strike && <Strike strike={view.strike} hung={hung} />}
      {view.clock !== null && (
        <p className={styles.time} style={{ position: "absolute", right: "var(--edge)", top: 18 }}>
          <strong>{clock(view.clock)}</strong>
          {text(view.since)}
        </p>
      )}
      <div id={HEAD} className={styles.head}>
        {view.guide && <p key={view.guide.en} className={styles.guide} aria-live="polite">{text(view.guide)}</p>}
        {view.question && (
          <section className={styles.question} data-tall={view.question.tall || undefined}>
            <h2>{text(view.question.title)}</h2>
            {view.question.line && <p>{text(view.question.line)}</p>}
            <div>
              {view.question.answers.map((a, i) => (
                <button key={a.label.en} type="button" className={styles.slab} onClick={a.run}>
                  <kbd aria-hidden="true">{i + 1}</kbd>
                  {text(a.label)}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
      {view.bubbles.filter((b) => b.who !== "me" && b.who !== "phone" && b !== asks).map((b) => <Voice key={b.who} bubble={b} hung={hung} />)}
      {groups.map((g) => <InWorld key={g[0].person ?? g[0].id} options={g} digits={digits} hung={hung} said={g.some((o) => o.id === "reply") ? asks : undefined} />)}
      <div className={styles.bottom}>
        {!run.stage.wide && line}
        {mine && <p key={mine.id} className={styles.mine}>{text(mine.text)}</p>}
        {view.doing && (
          <p className={styles.doing} key={view.doing.from}>
            <i style={{ animationDuration: `${view.doing.seconds}s` }} />
            <span>{text(view.doing.label)}</span>
          </p>
        )}
        {!view.question && tray.length > 0 && (
          <div className={styles.tray}>
            {tray.map((o) => <Slab key={o.id} option={o} digit={digits.of(o.id)} />)}
          </div>
        )}
      </div>
      {run.stage.wide && line}
      {/* Laid down it begins small again. */}
      {view.phone && !pushing && <Phone key={view.phone.held ? "held" : "laid"} phone={view.phone} run={run} folds={folds} />}
    </div>
  );
}
