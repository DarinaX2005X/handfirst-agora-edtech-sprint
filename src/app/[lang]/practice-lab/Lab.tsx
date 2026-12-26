"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CameraSession } from "@/lesson/camera";
import { Square } from "@/lesson/Square";
import { type Practice, type PracticeEvent, type PracticeId, type PracticeResult, type PracticeState, type Recording, type Way, PRACTICES, createPractice, loadExample, say } from "@/practice";
import styles from "./lab.module.css";
import { type Trace, drawSight, drawTrace } from "./draw";

const IDS = Object.keys(PRACTICES) as PracticeId[];

/** A plain place to try every practice in front of a real camera and to keep the numbers of it. */
export function Lab() {
  const [id, setId] = useState<PracticeId>(IDS[0]);
  const [way, setWay] = useState<Way>("camera");
  const [state, setState] = useState<PracticeState | null>(null);
  const [lines, setLines] = useState<string[]>([]);
  const [replaying, setReplaying] = useState(false);
  const [real, setReal] = useState("");
  const [note, setNote] = useState("");
  const picture = useRef<HTMLDivElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const graph = useRef<HTMLCanvasElement>(null);
  const practice = useRef<Practice | null>(null);
  /** The camera of the lesson, with the same rules for when it goes off. */
  const session = useRef<CameraSession | null>(null);
  const cost = useRef<HTMLParagraphElement>(null);

  const begin = useCallback(
    (replay?: Recording) => {
      session.current?.end();
      session.current = null;
      practice.current?.close();
      setLines([]);
      setReal("");
      setNote("");
      setReplaying(Boolean(replay));
      if (!replay && way === "camera") session.current = CameraSession.open(id, { record: true });
      const p = session.current?.practice ?? createPractice(replay?.practice ?? id, { way, replay, record: true });
      practice.current = p;
      picture.current?.replaceChildren(...(session.current ? [session.current.video] : []));
      const trace: Trace = { push: [], reps: [] };
      p.onState(setState);
      p.onEvent((event) => {
        if (event.type === "rep") trace.reps.push(event.at);
        if (event.type === "recount") trace.reps = event.reps.map((r) => r.at);
        setLines((old) => [describe(event), ...old].slice(0, 200));
      });
      p.onSight((sight) => {
        trace.push.push([sight.at, sight.push ?? NaN]);
        while (trace.push.length && sight.at - trace.push[0][0] > 12000) trace.push.shift();
        if (over.current) drawSight(over.current, sight);
        if (graph.current) drawTrace(graph.current, trace, sight.at);
        if (cost.current) cost.current.textContent = `${sight.cost.work.toFixed(0)} ms for a picture, ${sight.cost.fps.toFixed(0)} pictures a second`;
      });
      if (!session.current) void p.start();
      setState(p.state);
      // Hidden before the first sure push: the run is over without a result, and one may start again.
      session.current?.onEnd(() => setState((now) => (practice.current === p && now?.stage !== "finished" ? null : now)));
    },
    [id, way],
  );

  const stop = () => (session.current ? session.current.stop() : practice.current?.stop());

  useEffect(() => {
    // The session looks after the camera itself; the sensor of a phone has to be stopped here.
    const hidden = () => {
      if (document.visibilityState === "hidden" && !session.current && practice.current?.state.stage === "doing") practice.current.stop();
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      session.current?.end();
      practice.current?.close();
    };
  }, []);

  const open = async (file: File | undefined) => {
    if (file) begin(JSON.parse(await file.text()) as Recording);
  };

  const save = async () => {
    const recording = practice.current?.recording();
    if (!recording) return;
    recording.note = [real && `counted by the person: ${real}`, note].filter(Boolean).join("; ");
    const name = `${recording.practice}-${recording.way}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.json`;
    const file = new File([JSON.stringify(recording)], name, { type: "application/json" });
    // A phone can hand the file to a messenger or to mail; a computer saves it.
    if (recording.way === "phone" && navigator.canShare?.({ files: [file] })) return void navigator.share({ files: [file] }).catch(() => undefined);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  const stage = state?.stage ?? "idle";
  const running = ["asking", "loading", "placing", "ready", "doing"].includes(stage);

  return (
    <main className={styles.lab}>
      {running && way === "phone" && !replaying && <Shield state={state!} stop={stop} />}
      <h1>Practice lab</h1>
      <p>
        Do a practice for a minute and compare the numbers with what you really did. The picture stays on this device and is never kept. Only
        the numbers can be saved.
      </p>

      <div className={styles.bar}>
        <label>
          Practice{" "}
          <select value={id} disabled={running} onChange={(e) => {
              const next = e.target.value as PracticeId;
              setId(next);
              if (!PRACTICES[next]!.ways.includes(way)) setWay(PRACTICES[next]!.ways[0]);
            }}>
            {IDS.map((x) => (
              <option key={x} value={x}>
                {say.practice[x]}
              </option>
            ))}
          </select>
        </label>
        <span className={styles.tried}>
          {
            {
              films: "Tried on films of real people.",
              close: "Tried on films of something close to it.",
              calculated: "Tried only on calculated movements so far.",
              nothing: "It leads and measures nothing.",
            }[PRACTICES[id]!.tried]
          }
        </span>
        <label>
          Measured by{" "}
          <select value={way} disabled={running} onChange={(e) => setWay(e.target.value as Way)}>
            {PRACTICES[id]!.ways.map((w) => (
              <option key={w} value={w}>
                {{ camera: "the camera", phone: "this phone under the cushion", led: "nothing, it only leads" }[w]}
              </option>
            ))}
          </select>
        </label>
        {running ? (
          <button onClick={stop}>Stop</button>
        ) : (
          <button onClick={() => begin()}>{stage === "finished" ? "Again" : "Start"}</button>
        )}
        <button disabled={running || way === "led"} onClick={async () => begin(await loadExample(id))}>
          Play the example
        </button>
        <label className={styles.file}>
          Play a saved file
          <input type="file" accept="application/json" disabled={running} onChange={(e) => void open(e.target.files?.[0])} />
        </label>
      </div>

      {way === "phone" && !running && stage !== "finished" && (
        <div className={styles.phone}>
          <Square />
          <ol>
            <li>Open this page on the phone itself. It needs an address that begins with https; on a computer the square leads there.</li>
            <li>Switch off the ringing, press Start and allow the motion sensor.</li>
            <li>Lay the phone flat, screen up, under the middle of the cushion. The screen goes dark and does not react to touches.</li>
            <li>Wait two seconds, then push for a minute with both hands and count aloud.</li>
            <li>Take the phone out, hold a finger on the screen for two seconds, write down your own number and save.</li>
          </ol>
          <p>Try it once on carpet, once on a bare floor and once with a folded towel under the phone, and write into the note which one it was.</p>
        </div>
      )}

      <div className={styles.stage} data-way={way}>
        <div className={styles.picture} data-replay={replaying}>
          <div ref={picture} />
          <canvas ref={over} />
        </div>
        <section className={styles.now} aria-live="polite">
          <p className={styles.say}>{state ? sentence(state) : "Press Start."}</p>
          <dl>
            {state?.readings.map((r) => (
              <div key={r.id} data-stands={r.stands}>
                <dt>{say.reading[r.id]}</dt>
                <dd>
                  {r.value === null ? "not known" : `${Number.isInteger(r.value) ? r.value : r.value.toFixed(1)} ${say.unit[r.unit]}`}
                  {r.goal && <small> goal {goal(r.goal)}</small>}
                </dd>
              </div>
            ))}
          </dl>
          <p ref={cost} className={styles.cost} />
        </section>
      </div>
      <canvas ref={graph} hidden={way === "phone"} className={styles.graph} aria-label="The movement of the last twelve seconds, a mark at every counted repetition" />

      {state?.result && (
        <section className={styles.result}>
          <Result result={state.result} />
          {!replaying && (
            <div className={styles.save}>
              <label>
                How many did you really do? <input inputMode="numeric" value={real} onChange={(e) => setReal(e.target.value)} />
              </label>
              <label>
                What was different this time? <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="soft cushion, side view, lamp behind me" />
              </label>
              <button onClick={save}>Save the numbers</button>
            </div>
          )}
        </section>
      )}

      <ol className={styles.lines}>
        {lines.map((line, i) => (
          <li key={lines.length - i}>{line}</li>
        ))}
      </ol>
    </main>
  );
}

/** Under a cushion the screen is touched by cloth and hands. Only a long touch ends the run. */
function Shield({ state, stop }: { state: PracticeState; stop: () => void }) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const let_go = () => clearTimeout(timer.current);
  const count = state.readings.find((r) => r.id === "count")?.value ?? 0;
  const rate = state.readings.find((r) => r.id === "rate")?.value;
  return (
    <div
      className={styles.shield}
      onPointerDown={() => (timer.current = setTimeout(stop, 2000))}
      onPointerUp={let_go}
      onPointerCancel={let_go}
      onContextMenu={(e) => e.preventDefault()}
    >
      <strong>{count}</strong>
      <span>{rate ? `${rate} a minute` : sentence(state)}</span>
      <small>Hold a finger here for two seconds to stop</small>
    </div>
  );
}

function Result({ result }: { result: PracticeResult }) {
  return (
    <>
      <h2>What was measured</h2>
      <table>
        <tbody>
          {result.findings.map((f) => (
            <tr key={f.id} data-verdict={f.verdict}>
              <th scope="row">{say.finding[f.id]}</th>
              <td>{f.value === null ? "not seen well enough" : f.unit === "share" ? `${Math.round(f.value * 100)}%` : `${Number(f.value.toFixed(1))} ${say.unit[f.unit]}`}</td>
              <td>{f.goal ? `goal ${f.unit === "share" ? `${Math.round((f.goal.min ?? 0) * 100)}% or more` : goal(f.goal)}` : ""}</td>
              <td>{{ good: "good", "not-yet": "not yet", unsure: "not sure" }[f.verdict]}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">Time in which enough was seen</th>
            <td>{Math.round(result.seen * 100)}%</td>
            <td />
            <td />
          </tr>
        </tbody>
      </table>
      {result.notMeasured.length > 0 && <p>Not measured: {result.notMeasured.map((n) => say.notMeasured[n].toLowerCase()).join("; ")}.</p>}
      {result.next && <p>Next time: {say.hint[result.next].toLowerCase()}.</p>}
      {result.ask && <p>To be asked: {say.ask[result.ask]}</p>}
    </>
  );
}

function sentence(state: PracticeState): string {
  if (state.failure) return say.failure[state.failure];
  if (state.stage === "asking") return "The browser is asking you.";
  if (state.stage === "loading") return `Loading what sees your hands: ${Math.round(state.loading * 100)}%`;
  if (state.trouble.length) return say.trouble[state.trouble[0]];
  if (state.stage === "ready") return state.step ? say.step[state.step] : "I see enough. Begin.";
  if (state.stage === "finished") return "Done.";
  return state.hint ? say.hint[state.hint] : "";
}

function describe(event: PracticeEvent): string {
  const at = `${(event.at / 1000).toFixed(2)} s`;
  switch (event.type) {
    case "rep":
      return `${at}  number ${event.n}, ${event.quality}${event.rate ? `, ${Math.round(event.rate)} a minute` : ""}${event.swing ? `, swing ${event.swing.toFixed(1)}` : ""}`;
    case "recount":
      return event.reps.length ? `${at}  now it is known: ${event.reps.length} before this one` : `${at}  that was no push`;
    case "cue":
      return `${at}  now, ${event.n} of ${event.of}`;
    case "pause":
      return event.over ? `${at}  went on after ${(event.length / 1000).toFixed(1)} s` : `${at}  stopped`;
    case "step":
      return `${at}  ${say.step[event.step]}: ${event.done ? "done" : "due"}`;
    case "sight":
      return `${at}  ${event.enough ? "sees enough" : `cannot see enough: ${event.trouble.join(", ")}`}`;
    case "finished":
      return `${at}  finished`;
  }
}

function goal({ min, max }: { min?: number; max?: number }): string {
  if (min !== undefined && max !== undefined) return `${min} to ${max}`;
  return min !== undefined ? `${min} or more` : `${max} or less`;
}
