"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { CallState } from "./call";
import { createTalk, type Talk, type TalkOptions, type TalkState } from "./talk";

/** A call for a React screen. A new `key` or other options begin a new call. */
export function useTalk(options: TalkOptions & { key?: string | number }): { talk: Talk; call: CallState; state: TalkState } {
  const { lang, key, own } = options;
  const id = typeof options.situation === "string" ? options.situation : (options.situation?.id ?? "free");
  // The options are read once per call.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const talk = useMemo(() => createTalk(options), [lang, key, id, own]);
  const [, tick] = useState(0);
  const again = useCallback(() => tick((n) => n + 1), []);
  useEffect(() => {
    talk.warm();
    const off = [talk.onState(again), talk.call.onState(again)];
    return () => {
      for (const f of off) f();
      talk.close();
    };
  }, [talk, again]);
  return { talk, call: talk.call.state, state: talk.state };
}
