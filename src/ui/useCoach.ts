"use client";

import { useEffect, useRef } from "react";
import { loadManifest, loadPack, recordingOf, voice } from "@/voice";
import { useLang } from "@/words";

/** Between two sentences there is time to follow the first one, in milliseconds. */
const GAP = 4500;
/** What is still wrong is said again. */
const AGAIN = 9000;
/** Praise that comes all the time is no praise. */
const PRAISE = 20000;
/** A hint that is gone at once was none. */
const STAYS = 400;

/**
 * Says aloud what the screen says at this moment. Whoever pushes looks at the cushion, and nobody sees a phone
 * that lies under one. A sentence without a recording stays silent.
 */
export function useCoach(sentence: string | null, { praise, urgent }: { praise: boolean; urgent: boolean }, loud: boolean): void {
  const lang = useLang();
  const last = useRef({ sentence: "", at: -Infinity });
  useEffect(() => {
    if (!loud || !sentence) return;
    let gone = false;
    let timer: ReturnType<typeof setTimeout>;
    const plan = () => {
      const { at, sentence: before } = last.current;
      const rest = before !== sentence ? (urgent ? 0 : GAP) : praise ? PRAISE : AGAIN;
      timer = setTimeout(speak, Math.max(STAYS, at + rest - performance.now()));
    };
    const speak = async () => {
      await loadManifest(lang);
      if (gone || !recordingOf(sentence, lang)) return;
      last.current = { sentence, at: performance.now() };
      void voice().play([{ text: sentence }], lang);
      plan();
    };
    plan();
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [sentence, praise, urgent, loud, lang]);
  useEffect(() => {
    if (!loud) return;
    // The switch on the phone of the emergency call turns off the same voice.
    voice().muted = false;
    void loadPack("practice", lang);
    return () => voice().stop();
  }, [loud, lang]);
}
