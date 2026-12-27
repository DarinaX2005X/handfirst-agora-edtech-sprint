"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { build } from "@/stage/arrival";
import { kept } from "@/stage/keep";
import { Action } from "@/ui/Action";
import { Mark } from "@/ui/Mark";
import { Opening } from "@/ui/Opening";
import { LangSwitch } from "@/ui/LangSwitch";
import { useLang, useText, useWords } from "@/words";
import { Way } from "@/words/way";
import { BONE } from "../people/rig";
import { lisbon } from "../places/lisbon";
import type { Place } from "../places/place";
import { saigon } from "../places/saigon";
import { LookBack } from "../play/lookback";
import { Accident } from "../play/accident";
import { Arrest } from "../play/arrest";
import { Choking } from "../play/choking";
import { giveVoices, isMuted, leaveStreet, listen, loadDispatcher, loadVoices, mute, prepareSounds, wakeSounds } from "../play/heard";
import type { Run } from "../play/run";
import { Theatre } from "../play/theatre";
import type { Level } from "../play/types";
import { End } from "./End";
import styles from "./Game.module.css";
import { Digits } from "./digits";
import { HEAD, LINE, PANEL, Hud, type Hung } from "./Hud";
import { Pace } from "./pace";
import { UI } from "./words";

/** The most pixels one picture may have; fewer when the device cannot keep up. */
const BUDGET = 1_400_000;
const LEVELS = ["easy", "medium", "hard"] as const;
const nothing = () => () => undefined;

/** The places one can go to, the first one chosen. Both stand ready when the opening ends. */
const PLACES: readonly Place[] = [saigon, lisbon];

/** Every level is another emergency. What it is stands nowhere before it happens. */
function open(stage: Theatre, level: Level): Run {
  if (level === "medium") return new Choking(stage, level);
  return level === "hard" ? new Accident(stage, level) : new Arrest(stage, level);
}

export function Game() {
  const text = useText();
  const lang = useLang();
  const words = useWords();
  const spoken = useRef(lang);
  useEffect(() => {
    if (spoken.current !== lang) void loadVoices(lang).then(() => loadDispatcher(lang));
    spoken.current = lang;
  }, [lang]);
  const frame = useRef<HTMLDivElement>(null);
  const hung = useRef<Hung>(new Map());
  const [stages, setStages] = useState<Theatre[]>([]);
  const [stage, setStage] = useState<Theatre | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const live = useRef<Run | null>(null);
  const [back, setBack] = useState<LookBack | null>(null);
  const seen = useRef<LookBack | null>(null);
  const [digits] = useState(() => new Digits());
  const [level, setLevel] = useState<Level>("easy");
  const [strained, setStrained] = useState(false);
  const view = useSyncExternalStore(run?.subscribe ?? nothing, () => run?.view ?? null, () => null);

  useEffect(() => {
    let gone = false;
    build("game", async (step) => {
      const made: Theatre[] = [];
      // The voices of this language come at the same time as everything else.
      const voices = loadVoices(spoken.current);
      for (const [i, place] of PLACES.entries()) {
        const part = (share: number) => step((i + share) / PLACES.length);
        made.push(
          await kept(`game ${place.id}`, async () => {
            const t = await Theatre.open(place, part);
            prepareSounds();
            await t.warm(part);
            return t;
          }),
        );
      }
      // A slow line may not hold up the street for long: a voice that is not there yet is read.
      await Promise.race([voices, new Promise((done) => setTimeout(done, 2500))]);
      void loadDispatcher(spoken.current);
      if (gone) return;
      // Whoever comes back to the page finds the street as it was in the beginning, not as the last run has left it.
      for (const s of made) s.reset();
      setStages(made);
      setStage(made[0]);
    });
    return () => {
      gone = true;
    };
  }, []);

  useEffect(
    () => () => {
      live.current?.end();
      leaveStreet();
    },
    [],
  );

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || location.search.includes("measure")) Object.assign(window, { run, stage });
  }, [run, stage]);

  // The loop: one step of the run, one picture, and everything that hangs in the world follows.
  useEffect(() => {
    const box = frame.current;
    if (!stage || !box) return;
    const { studio } = stage.picture;
    const canvas = studio.canvas;
    if (location.search.includes("clock")) stage.picture.measure();
    const home = canvas.parentElement;
    const style = canvas.style.cssText;
    box.append(canvas);
    const pace = new Pace(drawnByProcessor(stage));
    let last = performance.now(), request = 0, asked = true, told = false;
    // Out of sight no pictures are drawn, and coming back is not slowness.
    const back = () => void (last = performance.now());
    document.addEventListener("visibilitychange", back);
    let w = 0, h = 0;
    const size = () => {
      asked = false;
      w = box.clientWidth;
      h = box.clientHeight;
      const most = location.search.includes("fine") ? 4_000_000 : BUDGET * pace.share;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(most / (w * h)));
      stage.picture.size(w * ratio, h * ratio);
      stage.light = pace.light;
      stage.wide = w / h > 1.1;
      stage.fingers = matchMedia("(pointer: coarse)").matches;
      canvas.style.cssText = `position:absolute;left:0;top:0;max-width:none;width:${(studio.size.w * w) / stage.picture.width}px;height:${(studio.size.h * h) / stage.picture.height}px`;
    };
    const shape = new ResizeObserver(() => (asked = true));
    shape.observe(box);
    const times = ((window as unknown as { times?: number[] }).times ??= []);
    const loop = (now: number) => {
      request = requestAnimationFrame(loop);
      const gap = now - last;
      if (gap < 12) return;
      last = now;
      if (process.env.NODE_ENV !== "production" || location.search.includes("measure")) times.push(gap);
      if (asked) size();
      const r = live.current;
      const dt = Math.min(0.05, gap / 1000);
      if (seen.current) seen.current.update(Math.min(0.3, gap / 1000));
      else if (!r) stage.idle(dt);
      else
        try {
          r.advance(gap / 1000);
        } catch (error) {
          // A run that breaks goes out through the same door as every other one, back to the entrance.
          r.end();
          live.current = null;
          setRun(null);
          stage.reset();
          reportError(error);
        }
      hang(stage, hung.current, w, h);
      if (r) listen(stage, dt);
      if (pace.step(gap, now)) asked = true;
      if (pace.strained && !told) {
        told = true;
        setStrained(true);
      }
    };
    request = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(request);
      shape.disconnect();
      document.removeEventListener("visibilitychange", back);
      canvas.style.cssText = style;
      if (home) home.append(canvas);
      else canvas.remove();
    };
  }, [stage]);

  const start = useCallback(
    (at: Level) => {
      if (!stage) return;
      seen.current = null;
      setBack(null);
      setLevel(at);
      live.current?.end();
      const next = open(stage, at);
      next.lang = lang;
      wakeSounds(lang);
      giveVoices(next);
      live.current = next;
      setRun(next);
      frame.current?.focus();
    },
    [stage, lang],
  );
  const leave = () => {
    live.current?.end();
    leaveStreet();
    seen.current = null;
    live.current = null;
    setBack(null);
    setRun(null);
    stage?.reset();
  };

  const over = view?.phase === "over";
  useEffect(() => {
    if (!over || !run || seen.current) return;
    seen.current = new LookBack(run);
    setBack(seen.current);
  }, [over, run]);

  /* Looking, walking and pushing with the mouse, the finger and the keys. */
  const drag = useRef<{ id: number; x: number; y: number; moved: number } | null>(null);
  const pushing = (view?.push && !view.push.other) || view?.strike;

  const down = (e: React.PointerEvent) => {
    const r = live.current;
    if (!r || e.button > 0) return;
    if (r.pushes) {
      r.press(true);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const r = live.current;
    const box = frame.current!;
    if (e.pointerType === "mouse") stage?.eyes.glance((e.clientX / box.clientWidth) * 2 - 1, 1 - (e.clientY / box.clientHeight) * 2);
    const d = drag.current;
    if (!r || !d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.moved += Math.abs(dx) + Math.abs(dy);
    d.x = e.clientX;
    d.y = e.clientY;
    const k = 2.4 / box.clientHeight;
    if (d.moved > 6) r.stage.eyes.turn(dx * k * -1, dy * k * -1);
  };
  const up = (e: React.PointerEvent) => {
    const r = live.current;
    if (!r) return;
    r.press(false);
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved > 6) return;
    const box = frame.current!;
    const sx = e.clientX / box.clientWidth, sy = e.clientY / box.clientHeight;
    const who = touched(r.stage, sx, sy, box.clientWidth / box.clientHeight);
    if (who && r.phase !== "before") {
      r.select(who === r.selected ? null : who);
      return;
    }
    r.select(null);
    const p = r.stage.groundAt(sx, sy);
    if (p) r.walkTo(p[0], p[1]);
  };

  useEffect(() => {
    if (!run) return;
    const held = new Set<string>();
    const steer = () => {
      const on = (...k: string[]) => (k.some((x) => held.has(x)) ? 1 : 0);
      run.steer(on("KeyD") - on("KeyA"), on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown"));
      run.stage.eyes.spin = on("ArrowRight") - on("ArrowLeft");
    };
    const press = (e: KeyboardEvent) => {
      // Whoever writes a sentence does not walk.
      if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
      if (e.code === "Space") {
        if (run.pushes) {
          e.preventDefault();
          if (!e.repeat) run.press(true);
        }
        return;
      }
      if (e.repeat) return;
      const digit = /^(Digit|Numpad)(\d)$/.exec(e.code)?.[2];
      if (digit) {
        const v = run.view;
        if (run.call?.stage === "dial" && v.phone?.held) run.call.press(digit);
        else if (v.question) {
          if (digits.ready(run.now)) v.question.answers[+digit - 1]?.run();
        } else {
          const id = digits.id(+digit, run.now);
          v.options.find((o) => o.id === id)?.run();
        }
        return;
      }
      // Whoever has typed the number ends it with the enter key. On a button that key belongs to the button.
      if (/Enter$/.test(e.code) && run.call?.stage === "dial" && run.view.phone?.held && !(e.target instanceof HTMLButtonElement)) run.call.dial();
      if (e.code === "Backspace" && run.call?.stage === "dial") run.call.wipe();
      if (/^(Key[WASD]|Arrow)/.test(e.code)) {
        if (e.code.startsWith("Arrow")) e.preventDefault();
        held.add(e.code);
        steer();
      }
    };
    const release = (e: KeyboardEvent) => {
      if (e.code === "Space") run.press(false);
      held.delete(e.code);
      steer();
    };
    const lost = () => {
      held.clear();
      run.press(false);
      steer();
    };
    addEventListener("keydown", press);
    addEventListener("keyup", release);
    addEventListener("blur", lost);
    return () => {
      removeEventListener("keydown", press);
      removeEventListener("keyup", release);
      removeEventListener("blur", lost);
    };
  }, [run, digits]);

  return (
    <main className={styles.game}>
      <div
        ref={frame}
        className={styles.stage}
        data-push={pushing || undefined}
        tabIndex={0}
        role="application"
        aria-label={text(UI.scene)}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          drag.current = null;
          live.current?.press(false);
        }}
      />
      {run && view && !over && <Hud run={run} view={view} hung={hung} digits={digits} />}
      {back && <End back={back} again={() => start(level)} harder={level === "hard" ? null : () => start(level === "easy" ? "medium" : "hard")} choose={leave} />}
      {!run && stage && (
        <div className={styles.entrance}>
          <section className={styles.card}>
            <div className={styles.name}>
              <h1>{text(UI.title)}</h1>
              <LangSwitch />
            </div>
            <p>{text(UI.line)}</p>
            {stages.length > 1 && (
              <div className={styles.places} role="radiogroup" aria-label={text(UI.where)}>
                {stages.map((t) => (
                  <button key={t.place.id} type="button" role="radio" aria-checked={t === stage} onClick={() => setStage(t)}>
                    <b>{text(UI[t.place.id])}</b>
                    <span>{text(UI[`${t.place.id}Line`])}</span>
                  </button>
                ))}
              </div>
            )}
            <div className={styles.levels} role="radiogroup" aria-label={text(UI.level)}>
              {LEVELS.map((l) => (
                <button key={l} type="button" role="radio" aria-checked={level === l} onClick={() => setLevel(l)}>
                  <b>{text(UI[l])}</b>
                  <span>{text(UI[`${l}Line`])}</span>
                </button>
              ))}
            </div>
            <Action wide onClick={() => start(level)}>{text(UI.start)}</Action>
          </section>
        </div>
      )}
      {strained && (
        <div className={styles.strained} data-entrance={!run} role="status">
          <p>{text(UI.strained)}</p>
          <button type="button" onClick={() => setStrained(false)}>{text(UI.goOn)}</button>
        </div>
      )}
      <div className={styles.top} style={{ pointerEvents: "none" }}>
        {/* Out of a run one comes back to the choice of place and level, and from there to the site. */}
        {run ? (
          <button type="button" className={styles.home} style={{ pointerEvents: "auto" }} onClick={leave}>
            <Mark size={26} />
            {text(UI.leave)}
          </button>
        ) : (
          <Way href="/" className={styles.home} style={{ pointerEvents: "auto" }}>
            <Mark size={26} />
            {text(UI.leave)}
          </Way>
        )}
        {run && <Sound />}
        {(!run || over) && <Way href="/lessons" className={styles.home} data-plain="" style={{ pointerEvents: "auto" }}>{words.shelf.header}</Way>}
      </div>
      <Opening />
    </main>
  );
}

/** Everything one hears can be switched off, at any moment. */
/** Whether the browser has to draw without the graphics card, as Chrome does when it cannot reach one. */
function drawnByProcessor(stage: Theatre): boolean {
  const gl = stage.picture.renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

function Sound() {
  const text = useText();
  const [off, setOff] = useState(isMuted());
  return (
    <button
      type="button"
      className={styles.sound}
      aria-label={text(off ? UI.soundOn : UI.soundOff)}
      title={text(off ? UI.soundOn : UI.soundOff)}
      onClick={() => {
        mute(!off);
        setOff(!off);
      }}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 9.5v5h3.8l5.2 4.2V5.3L7.3 9.5z" fill="currentColor" />
        <path d={off ? "M16.5 9.5l5 5M21.5 9.5l-5 5" : "M16 9.2a4 4 0 0 1 0 5.6M18.8 6.6a7.6 7.6 0 0 1 0 10.8"} />
      </svg>
    </button>
  );
}

/** Whom a point of the picture touches: the nearest person whose body lies under it. */
function touched(stage: Theatre, sx: number, sy: number, aspect: number) {
  let best: string | null = null, near = 9;
  for (const [id, a] of stage.actors) {
    if (!a.visible) continue;
    const head = stage.project(a.root.x, a.root.y + (a.pose[1] + 0.75) * a.root.size, a.root.z);
    const feet = stage.project(a.root.x, a.root.y + 0.1, a.root.z);
    if (!head || !feet || head[2] > near) continue;
    const tall = Math.max(0.05, feet[1] - head[1]);
    if (sy > head[1] - tall * 0.05 && sy < feet[1] + tall * 0.05 && Math.abs(sx - (head[0] + feet[0]) / 2) * aspect < tall * 0.22) {
      best = id;
      near = head[2];
    }
  }
  return best;
}

type Put = { el: HTMLElement; x: number; y: number; w: number; h: number; slabs: boolean };
const puts: Put[] = [];

/** Carries words and buttons to where they belong in the picture, and keeps them from lying on one another. */
function hang(stage: Theatre, hung: Hung, w: number, h: number) {
  puts.length = 0;
  // A question or a guiding word at the upper edge needs its room as well.
  const head = document.getElementById(HEAD);
  const roof = head?.childElementCount ? head.offsetTop + head.offsetHeight + 12 : 0;
  const left = head ? head.offsetLeft - head.offsetWidth / 2 : 0;
  // The phone stands on the right, or on a narrow screen at the bottom.
  const panel = document.getElementById(PANEL) ?? document.getElementById(LINE);
  const box = panel?.getBoundingClientRect();
  const beside = box && box.left > w * 0.4 ? box.left : w;
  const above = box && beside === w ? box.top : h;
  for (const [el, t] of hung) {
    let at = t.at;
    if (t.who) {
      const a = stage.actors.get(t.who);
      if (a) {
        const m = stage.headOf(a, BONE.head);
        at = m;
      } else if (stage.aed) at = [stage.aed.x, 0.45, stage.aed.z];
    }
    if (!at) continue;
    const p = stage.project(at[0], at[1], at[2]);
    const ew = el.offsetWidth, eh = el.offsetHeight;
    let x: number, y: number;
    // Above or below the picture is still in sight: only its height is held at the edge.
    const inside = p && p[0] > -0.02 && p[0] < 1.02;
    if (p && inside) {
      x = p[0] * w;
      y = p[1] * h - eh / 2 - (t.who ? eh / 2 + 14 : 0);
    } else {
      // Out of sight: it waits at the edge on the side where one would have to turn.
      const c = stage.eyes;
      const dx = at[0] - c.camera.position.x, dz = at[2] - c.camera.position.z;
      const side = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw);
      x = side > 0 ? 0 : w;
      y = h * 0.42;
    }
    el.toggleAttribute("data-away", !inside);
    el.toggleAttribute("data-off", !p || !inside || p[1] < 0 || p[1] > 1);
    const slabs = !t.who;
    x = Math.max(ew / 2 + 14, Math.min(beside - ew / 2 - 14, x));
    const low = roof && x + ew / 2 > left && x - ew / 2 < left + head!.offsetWidth ? Math.max(76, roof) : slabs ? 84 : 76;
    y = Math.min(above - eh / 2 - (above < h ? 10 : slabs ? 96 : 150), Math.max(eh / 2 + low, y));
    puts.push({ el, x, y, w: ew, h: eh, slabs });
  }
  puts.sort((a, b) => Number(b.slabs) - Number(a.slabs) || a.y - b.y);
  for (let i = 0; i < puts.length; i++) {
    let free = false;
    for (let n = 0; n < 8 && !free; n++) {
      free = true;
      for (let j = 0; j < i; j++) {
        const a = puts[i], b = puts[j];
        const ox = (a.w + b.w) / 2 + 10 - Math.abs(a.x - b.x), oy = (a.h + b.h) / 2 + 10 - Math.abs(a.y - b.y);
        if (ox <= 0 || oy <= 0) continue;
        free = false;
        const side = a.x + (a.x < b.x ? -ox : ox);
        const room = side > a.w / 2 + 8 && side < w - a.w / 2 - 8;
        if (oy < ox || !room) a.y += a.y < b.y && a.y - oy > a.h / 2 + Math.max(76, roof) ? -oy : oy;
        else a.x = side;
      }
    }
    // Where there is no room left a voice is not heard; what one can do is always there.
    puts[i].el.toggleAttribute("data-covered", (!free || puts[i].y > above - puts[i].h / 2 - (above < h ? 4 : 70)) && !puts[i].slabs);
  }
  for (const p of puts) p.el.dataset.placed = "";
  for (const p of puts) p.el.style.transform = `translate(${(p.x - p.w / 2).toFixed(1)}px, ${(p.y - p.h / 2).toFixed(1)}px)`;
}
