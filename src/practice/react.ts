"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { createPractice } from "./index";
import type { Practice, PracticeId, PracticeOptions, PracticeState } from "./types";

/**
 * A practice that lives as long as the screen. The state is read from `state`; events and the
 * drawing hang on `practice.onEvent` and `practice.onSight` in an effect of the screen.
 * Another `id`, `way` or `replay` makes a new practice.
 */
export function usePractice(id: PracticeId, options: PracticeOptions = {}): { practice: Practice; state: PracticeState } {
  const { way, video, replay, replaySpeed, record, target, length } = options;
  const practice = useMemo(
    () => createPractice(id, { way, video, replay, replaySpeed, record, target, length }),
    [id, way, video, replay, replaySpeed, record, target, length],
  );
  useEffect(() => () => practice.close(), [practice]);
  const state = useSyncExternalStore(
    (changed) => practice.onState(changed),
    () => practice.state,
    () => practice.state,
  );
  return { practice, state };
}
