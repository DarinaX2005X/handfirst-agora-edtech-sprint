import { createPractice } from "@/practice";
import type { Practice, PracticeId, PracticeOptions, PracticeState } from "@/practice/types";

/**
 * One session with the camera, from the press that opened it to its end.
 *
 * The camera goes on in two places only: `open`, called by the press on "use the camera", and `again`,
 * called by the press on "once more" or "try again". Nothing that merely appears on the screen can switch
 * it on. When the run is over, when something fails, when the tab is hidden or the page is left, it goes
 * off; and a session that has ended never opens it again.
 */
export class CameraSession {
  readonly practice: Practice;
  /** The one element of the session. The screen shows it, but does not make it. */
  readonly video: HTMLVideoElement;
  private ended = false;
  private readonly offs: (() => void)[] = [];
  private readonly listeners = new Set<() => void>();

  /** Call it from a press. */
  static open(id: PracticeId, options: Pick<PracticeOptions, "record"> = {}): CameraSession {
    const session = new CameraSession(id, options);
    void session.practice.start();
    return session;
  }

  private constructor(id: PracticeId, options: Pick<PracticeOptions, "record">) {
    this.video = document.createElement("video");
    this.video.muted = true;
    this.video.playsInline = true;
    this.practice = createPractice(id, { ...options, way: "camera", video: this.video });
    this.offs.push(
      this.practice.onState((s: PracticeState) => {
        if (s.stage === "finished" || s.stage === "failed") this.release();
      }),
    );
    const hidden = () => {
      if (document.visibilityState !== "hidden") return;
      const { stage } = this.practice.state;
      // A run that has begun gives its result; anything earlier is simply over.
      if (stage === "doing") this.stop();
      else if (stage !== "finished" && stage !== "failed") this.end();
    };
    const leave = () => this.end();
    document.addEventListener("visibilitychange", hidden);
    addEventListener("pagehide", leave);
    this.offs.push(
      () => document.removeEventListener("visibilitychange", hidden),
      () => removeEventListener("pagehide", leave),
    );
  }

  /** Call it from a press. */
  again(): void {
    if (!this.ended) void this.practice.again();
  }

  /** Ends the run and gives its result. The camera goes off. */
  stop(): void {
    if (this.ended) return;
    this.practice.stop();
    this.release();
  }

  /** Off for good. */
  end(): void {
    if (this.ended) return;
    this.ended = true;
    this.practice.close();
    this.release();
    for (const off of this.offs) off();
    for (const l of [...this.listeners]) l();
  }

  onEnd(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** The practice lets go of the camera by itself; this makes sure that nothing of it is left. */
  private release(): void {
    const stream = this.video.srcObject;
    if (stream instanceof MediaStream) for (const track of stream.getTracks()) track.stop();
    this.video.srcObject = null;
  }
}
