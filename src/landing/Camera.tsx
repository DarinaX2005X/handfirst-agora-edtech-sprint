"use client";

import { useCallback, useEffect, useState } from "react";
import { loadExample } from "@/practice";
import { usePractice } from "@/practice/react";
import type { Recording } from "@/practice/types";
import { Board } from "@/ui/Board";
import { ExamplePicture } from "@/ui/ExamplePicture";
import { build } from "@/stage/arrival";
import { warmUp } from "@/stage/keep";
import { watchScene, watchStates } from "@/stage/ready";
import { useWords } from "@/words";
import { useStanding } from "@/words/way";
import styles from "./Camera.module.css";

export function Camera() {
  const t = useWords().camera;
  const [example, setExample] = useState<Recording | null>(null);
  const stands = useStanding();
  // The learner in the picture is built behind the loading screen. Her numbers are many, so they come after it.
  useEffect(() => {
    build("camera", async () => {
      const scene = await watchScene();
      await warmUp(scene, watchStates(scene));
    });
  }, []);
  useEffect(() => {
    if (stands || location.hash === "#practice") loadExample("compressions").then(setExample, (e) => console.error(e));
  }, [stands]);
  return (
    <section id="practice" className={styles.camera} aria-labelledby="camera-title">
      <div className={styles.words}>
        <h2 id="camera-title">{t.title}</h2>
        <div>
          <p>{t.line}</p>
          <p>{t.phone}</p>
        </div>
      </div>
      {example ? <Example example={example} /> : <div className={styles.waiting} />}
      <ul className={styles.honest}>
        <li>
          <h3>{t.private}</h3>
          <p>{t.privateLine}</p>
        </li>
        <li>
          <h3>{t.yours}</h3>
          <p>{t.yoursLine}</p>
        </li>
      </ul>
    </section>
  );
}

function Example({ example }: { example: Recording }) {
  const { practice, state } = usePractice("compressions", { replay: example });
  const { note } = useWords().camera;
  const begin = useCallback(() => void practice.start(), [practice]);
  // The example starts over a little after it has ended.
  useEffect(() => {
    if (state.stage !== "finished") return;
    const wait = setTimeout(() => void practice.again(), 3500);
    return () => clearTimeout(wait);
  }, [practice, state.stage]);
  return <Board practice={practice} state={state} picture={<ExamplePicture practice={practice} onNear={begin} />} note={note} />;
}
