/**
 * What the page waits for before it opens. Every part of it that has to be built announces itself
 * here, and the parts are built one after another so that the loading screen keeps moving.
 */
type Listener = (part: number) => void;

let expected = 0;
let arrived = 0;
let chain: Promise<unknown> = Promise.resolve();
const listeners = new Set<Listener>();

const tell = () => {
  const part = expected ? arrived / expected : 0;
  for (const l of listeners) l(part);
};

const breath = () => new Promise<void>((done) => setTimeout(done, 0));

/** Builds one part when its turn has come. A part that fails does not hold the others up. */
export function build(make: () => Promise<void>): Promise<void> {
  expected++;
  tell();
  const mine = chain.then(breath).then(make);
  chain = mine
    .catch((e) => console.error(e))
    .then(() => {
      arrived++;
      tell();
    });
  return mine;
}

export function onArrival(listener: Listener) {
  listeners.add(listener);
  listener(expected ? arrived / expected : 0);
  return () => {
    listeners.delete(listener);
  };
}
