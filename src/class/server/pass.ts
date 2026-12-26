import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Refused } from "./refused";
import { type Store, theStore } from "./store";

/**
 * What opens something, and how the server knows its own work again.
 *
 * A pass is a place, a key of 128 bits that one device has made for itself, and a seal. The seal says only
 * that this server has let the device in once. So a pass that somebody has made up is refused without a
 * question to the store, costs nothing, and need not be counted against an address that others share. Whether
 * a sealed pass still opens something is decided by the class alone.
 */
const SIGNS = "[A-Za-z0-9_-]";
const PASS = new RegExp(`^(${SIGNS}{22})\\.(${SIGNS}{22})\\.(${SIGNS}{8})$`);
const SECRET = new RegExp(`^${SIGNS}{22}$`);

export const print = (what: string, key: string) => createHash("sha256").update(`${what}:${key}`).digest("base64url");
export const same = (a: string, b: string) => {
  // Bytes are compared and not letters: some letters take two, and then the lengths differ after all.
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Made once for each store and kept in it. It opens nothing: without it a guess only becomes more expensive for us. */
const secrets = new WeakMap<Store, Promise<string>>();
function secret(): Promise<string> {
  const store = theStore();
  let known = secrets.get(store);
  if (!known) {
    known = (async () => {
      for (let i = 0; i < 4; i++) {
        const line = await store.get("s:seal");
        if (line) return line.data;
        await store.put("s:seal", 0, randomBytes(32).toString("base64url"), Date.now() + 20 * 365 * 86_400_000);
      }
      throw new Refused("busy");
    })();
    // A store that did not answer is asked again the next time.
    known.catch(() => secrets.delete(store));
    secrets.set(store, known);
  }
  return known;
}

const seal = async (what: string, text: string, length: number) => createHmac("sha256", await secret()).update(`${what}:${text}`).digest("base64url").slice(0, length);

/** What a device sends with every request from now on. */
export const passOf = async (place: string, key: string) => `${place}.${key}.${await seal("pass", `${place}.${key}`, 8)}`;

/** Where a pass belongs, and the fingerprint of its key. */
export async function readPass(pass: string): Promise<{ place: string; mark: string }> {
  const [, place, key, given] = PASS.exec(pass) ?? [];
  if (!place || !same(given, await seal("pass", `${place}.${key}`, 8))) throw new Refused("nothing");
  return { place, mark: print("key", key) };
}
export const isPass = (text: string) => PASS.test(text);

/** The end of a link: 96 bits of chance and a seal, so that an invented one is known without looking for it. */
export async function newSecret(what: "invitation" | "ticket"): Promise<string> {
  const chance = randomBytes(12).toString("base64url");
  return chance + (await seal(what, chance, 6));
}
export const isOurs = async (what: "invitation" | "ticket", text: string) => SECRET.test(text) && same(text.slice(16), await seal(what, text.slice(0, 16), 6));
