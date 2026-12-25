import type { Move } from "../types";
import type { Source, SourceNews } from "./source";

/** iPhones, and Chrome since 2026, ask the person first, and only when a finger has just touched the screen. */
type Asking = typeof DeviceMotionEvent & { requestPermission?: () => Promise<string> };

/**
 * The motion sensor of the phone. The screen is kept on, because a phone whose screen goes dark
 * stops telling how it moves.
 */
class Phone implements Source {
  readonly stream = null;
  private off: (() => void) | null = null;
  private lock: WakeLockSentinel | null = null;
  private allowed = false;
  private run = 0;

  async start(tell: (news: SourceNews) => void): Promise<void> {
    this.pause();
    const run = ++this.run;
    if (!window.isSecureContext) return tell({ type: "failed", failure: "needs-https" });
    if (typeof DeviceMotionEvent === "undefined") return tell({ type: "failed", failure: "motion-missing" });
    const ask = (DeviceMotionEvent as Asking).requestPermission;
    let answer = "granted";
    if (ask && !this.allowed) {
      answer = await ask.call(DeviceMotionEvent).catch(() => "denied");
      if (answer === "denied") return tell({ type: "failed", failure: "motion-refused" });
      this.allowed = answer === "granted";
    }
    const lock = (await navigator.wakeLock?.request("screen").catch(() => null)) ?? null;
    // Stopped while the phone was still asking.
    if (run !== this.run) return void lock?.release().catch(() => undefined);
    this.lock = lock;

    const began = performance.now();
    let opened = false;
    let last = -1;
    let waiting: Move[] = [];
    const hear = (event: DeviceMotionEvent) => {
      const a = event.accelerationIncludingGravity;
      if (a?.x == null || a.y == null || a.z == null) return;
      if (!opened) {
        opened = true;
        clearTimeout(silence);
        tell({ type: "open", aspect: 1 });
      }
      const t = event.timeStamp - began;
      if (t <= last) return;
      last = t;
      const r = event.rotationRate;
      waiting.push({ t: round(t, 10), a: [round(a.x, 1000), round(a.y, 1000), round(a.z, 1000)], ...(r?.alpha != null ? { r: [round(r.alpha, 100), round(r.beta ?? 0, 100), round(r.gamma ?? 0, 100)] } : {}) });
      if (waiting.length < 2) return;
      tell({ type: "moves", moves: waiting });
      waiting = [];
    };
    // A laptop knows the event but never sends it.
    const silence = setTimeout(() => {
      this.pause();
      tell({ type: "failed", failure: answer === "granted" ? "motion-missing" : "motion-refused" });
    }, 2500);
    window.addEventListener("devicemotion", hear);
    this.off = () => {
      clearTimeout(silence);
      window.removeEventListener("devicemotion", hear);
    };
  }

  pause(): void {
    this.run++;
    this.off?.();
    this.off = null;
    void this.lock?.release().catch(() => undefined);
    this.lock = null;
  }

  close(): void {
    this.pause();
  }
}

export function phoneSource(): Source {
  return new Phone();
}

function round(n: number, steps: number): number {
  return Math.round(n * steps) / steps;
}
