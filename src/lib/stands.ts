/**
 * Whether the page has opened and its first movement is over. `src/stage/arrival.ts` tells it. Whatever is only for
 * later waits for this moment, so that until then the network belongs to what one sees first: the pages behind the
 * links, voices, pictures far below.
 */
let ready = false;
const told = new Set<() => void>();

export const stands = () => ready;

export function pageStands(): void {
  if (ready) return;
  ready = true;
  for (const tell of [...told]) tell();
}

export function onStanding(tell: () => void): () => void {
  told.add(tell);
  return () => void told.delete(tell);
}

/** Resolves when the page stands, at once if it does already. */
export const whenItStands = (): Promise<void> =>
  new Promise((go) => {
    if (ready) return go();
    const off = onStanding(() => {
      off();
      go();
    });
  });
