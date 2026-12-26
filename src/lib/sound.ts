/** A soft knock for every push that was counted. Nothing sounds before the learner has pressed a button. */
let audio: AudioContext | null = null;
let noise: AudioBuffer | null = null;

export function wakeSound() {
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  if (!noise) {
    noise = audio.createBuffer(1, audio.sampleRate * 0.05, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  }
}

/** `good` lies a little higher than a push at the wrong speed. */
export function knock(good: boolean) {
  if (!audio || audio.state !== "running" || !noise) return;
  const now = audio.currentTime;
  const vary = 1 + (Math.random() - 0.5) * 0.06;
  const body = audio.createOscillator();
  const level = audio.createGain();
  body.type = "sine";
  body.frequency.setValueAtTime((good ? 196 : 124) * vary, now);
  body.frequency.exponentialRampToValueAtTime((good ? 98 : 70) * vary, now + 0.1);
  level.gain.setValueAtTime(0.0001, now);
  level.gain.exponentialRampToValueAtTime(0.32 * (0.92 + Math.random() * 0.08), now + 0.006);
  level.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
  body.connect(level).connect(audio.destination);
  body.start(now);
  body.stop(now + 0.18);
  const tap = audio.createBufferSource();
  const soft = audio.createBiquadFilter();
  const quiet = audio.createGain();
  tap.buffer = noise;
  soft.type = "lowpass";
  soft.frequency.value = good ? 1500 : 800;
  quiet.gain.value = 0.12;
  tap.connect(soft).connect(quiet).connect(audio.destination);
  tap.start(now);
}

/** Told by ear, for a phone that lies under a cushion: two rising tones for ready, three falling ones for the end. */
export function chime(what: "ready" | "over") {
  if (!audio || audio.state !== "running") return;
  const notes = what === "ready" ? [523, 784] : [784, 659, 523];
  notes.forEach((pitch, i) => {
    const at = audio!.currentTime + 0.02 + i * 0.2;
    const tone = audio!.createOscillator();
    const level = audio!.createGain();
    tone.type = "triangle";
    tone.frequency.value = pitch;
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(0.4, at + 0.015);
    level.gain.exponentialRampToValueAtTime(0.0001, at + 0.34);
    tone.connect(level).connect(audio!.destination);
    tone.start(at);
    tone.stop(at + 0.36);
  });
}

let warmed: Promise<void> | null = null;

/**
 * The very first use of sound makes a browser start its whole sound system, and the page stands still for
 * about a tenth of a second. This does it behind the loading screen, without a sound.
 */
export function warmSound(): Promise<void> {
  warmed ??= (async () => {
    if (typeof AudioContext === "undefined") return;
    await new AudioContext().close();
  })().catch(() => undefined);
  return warmed;
}
