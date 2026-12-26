import { lineText, LINES as DISPATCHER, type LineId } from "@/call";
import { SHOUTS } from "@/lessons/rules";
import { knock, wakeSound } from "@/lib/sound";
import { crowd, voice } from "@/voice";
import { LISBON } from "../places/lisbon.words";
import { StreetSound } from "./sound";
import type { Run } from "./run";
import type { Theatre } from "./theatre";
import type { Text } from "./types";
import { A, C, CALL, W } from "./words";

type Lang = "en" | "vi";

/** Everything somebody may say in this street. Lines without a recording stay words on the screen. */
export const LINES: Text[] = [W, C, A, CALL, LISBON.W, LISBON.A]
  .flatMap((group) => Object.values(group) as Text[])
  .concat(SHOUTS.flatMap((s) => [s.shout, s.reply]))
  // What the dispatcher says about a man, for he is one in every emergency here.
  .concat((Object.keys(DISPATCHER) as LineId[]).map((id) => ({ en: lineText(id, "en", "m"), vi: lineText(id, "vi", "m") })));

/** Loads the voices behind the loading screen. */
export const loadVoices = (lang: Lang) => crowd().ready(LINES, lang);

let street: StreetSound | null = null;
let context: AudioContext | null = null;
let quiet = false;

/** Builds the sound behind the loading screen, where the pause that a browser needs for it hurts nobody. It stays silent. */
export function prepareSounds() {
  if (street || typeof AudioContext === "undefined") return;
  context = new AudioContext();
  void context.suspend();
  street = new StreetSound(context);
  // A page out of sight draws no pictures, and without them the street would stand still and drone on.
  document.addEventListener("visibilitychange", () => void (document.hidden || quiet ? context?.suspend() : context?.resume()));
}

/** The first click wakes the sound: no browser lets a page be heard before. */
export function wakeSounds(lang: Lang) {
  crowd().unlock();
  wakeSound();
  void loadVoices(lang);
  if (!quiet) void context?.resume();
}

/** Switches everything one hears on or off. */
export function mute(on: boolean) {
  quiet = on;
  crowd().muted = on;
  // The dispatcher speaks with a mouth of his own.
  voice().muted = on;
  void (on ? context?.suspend() : context?.resume());
}
export const isMuted = () => quiet;

/** Lets everybody in a run be heard from where they stand. */
export function giveVoices(run: Run) {
  const { stage } = run;
  run.voice = (who, text, tone) => {
    const at = placeOf(stage, who);
    const said = at && crowd().say(who, text, run.lang, at, tone === "shout" ? 1.5 : who === "me" ? 0.8 : 1);
    return said ? said.ms / 1000 : null;
  };
  run.knock = (good) => quiet || knock(good);
  run.noise = (what) => quiet || street?.play(what);
  run.silence = () => crowd().hush();
}

/** Where the player stands and looks, and what is to be heard there. Call it with every picture of a run. */
export function listen(stage: Theatre, dt: number) {
  const { ahead, camera } = stage.eyes, ears = camera.position;
  crowd().hear(ears, ahead);
  if (!street || quiet) return;
  const { traffic, visitors, air, place } = stage;
  const long = Math.hypot(ahead.x, ahead.z) || 1;
  const drain = air.uniforms.drain.value as number;
  street.update(
    { ears, right: { x: -ahead.z / long, z: ahead.x / long }, rain: air.uniforms.rain.value, narrow: Math.max(drain, stage.feel.narrow * 0.6), rides: traffic.rides, siren: visitors.find((v) => v.siren) ?? null, grill: place.sizzles, tram: stage.tram, birds: place.day },
    dt,
  );
}

/** Nobody is in the street any more. */
export const leaveStreet = () => street?.hush();

function placeOf(stage: Theatre, who: string) {
  if (who === "me") return () => stage.me.root;
  const a = stage.actors.get(who);
  if (a) return () => a.root;
  if (who === "machine" && stage.aed) return stage.aed;
  return null;
}
