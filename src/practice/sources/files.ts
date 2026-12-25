/**
 * The library and its models, served from our own address. 0.10.35 is the last version of
 * MediaPipe Tasks that does not report its use to Google; from 1.0.0 on every version does.
 */
export const FILES = "/practice/mediapipe-0.10.35/";
const SHELF = "handfirst-practice-0.10.35";

/** Bytes, so that progress can be shown although a compressed answer hides its length. */
const SIZES: Record<string, number> = {
  "vision_wasm_module_internal.wasm": 11153641,
  "pose_lite.task": 5777746,
  "hands.task": 7819105,
};

/** Loads files side by side. What has been loaded once stays in the browser and works offline. */
export async function loadFiles(names: string[], progress: (part: number) => void): Promise<ArrayBuffer[]> {
  const all = names.reduce((sum, n) => sum + (SIZES[n] ?? 1), 0);
  const done = names.map(() => 0);
  const tell = () => progress(Math.min(1, done.reduce((a, b) => a + b, 0) / all));
  return Promise.all(
    names.map(async (name, i) => {
      const bytes = await load(name, (n) => {
        done[i] = n;
        tell();
      });
      done[i] = SIZES[name] ?? 1;
      tell();
      return bytes;
    }),
  );
}

async function load(name: string, progress: (bytes: number) => void): Promise<ArrayBuffer> {
  const url = FILES + name;
  // A browser in private mode may refuse the shelf; then the file is simply loaded again next time.
  const shelf = await caches?.open(SHELF).catch(() => null);
  const kept = await shelf?.match(url).catch(() => undefined);
  if (kept) return kept.arrayBuffer();
  const answer = await fetch(url);
  if (!answer.ok || !answer.body) throw new Error(`${name}: ${answer.status}`);
  const reader = answer.body.getReader();
  const parts: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    length += value.length;
    progress(length);
  }
  const bytes = new Uint8Array(length);
  let at = 0;
  for (const part of parts) {
    bytes.set(part, at);
    at += part.length;
  }
  await shelf?.put(url, new Response(bytes.slice().buffer)).catch(() => undefined);
  return bytes.buffer;
}
