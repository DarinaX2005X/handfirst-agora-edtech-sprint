"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/call/types";
import { loadManifest, loadPack, recordingOf, voice } from ".";

/**
 * A text on the screen that can be heard as well:
 *
 *     const line = useVoice(step.line, lang);
 *     {line.there && <button aria-pressed={line.on} onClick={line.toggle}>…</button>}
 *
 * `there` is false until a recording of exactly these words is known, so a button never promises a voice that
 * does not come. Another text, another line or leaving the page ends it. With the name of a pack the first
 * press brings the voices of the whole page along, so that the next line begins without a wait.
 */
export function useVoice(said: Record<Lang, string> | readonly Record<Lang, string>[], lang: Lang, pack?: string): { there: boolean; on: boolean; toggle: () => void } {
  const texts = (Array.isArray(said) ? (said as readonly Record<Lang, string>[]) : [said as Record<Lang, string>]).map((t) => t[lang]);
  const id = texts.join("\n");
  const [found, setFound] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const mine = useRef(false);

  useEffect(() => {
    let here = true;
    void loadManifest(lang).then(() => {
      if (here && id.split("\n").every((t) => recordingOf(t, lang))) setFound(id);
    });
    return () => {
      here = false;
      if (mine.current) voice().stop();
      mine.current = false;
    };
  }, [id, lang]);

  const toggle = useCallback(() => {
    if (mine.current) {
      voice().stop();
      return;
    }
    voice().unlock();
    if (pack) void loadPack(pack, lang);
    mine.current = true;
    setPlaying(id);
    void voice()
      .play(
        id.split("\n").map((text) => ({ text })),
        lang,
      )
      .then(() => {
        mine.current = false;
        setPlaying((p) => (p === id ? null : p));
      });
  }, [id, lang, pack]);

  return { there: found === id, on: playing === id, toggle };
}
