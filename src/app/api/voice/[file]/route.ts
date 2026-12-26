import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Lang } from "@/call/types";
import { LISTS } from "@/voice/lists";
import { knownFrom, pack, type Manifest } from "@/voice/pack";

/**
 * Many recordings in one file: /api/voice/call-father.en.bin. Nothing is computed when somebody asks for it.
 * The files are put together once, while the site is built, from the single recordings in public/voice.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

const LANGS: Lang[] = ["en", "vi"];
const FOLDER = join(process.cwd(), "public", "voice");

export const generateStaticParams = () => Object.keys(LISTS).flatMap((name) => LANGS.map((lang) => ({ file: `${name}.${lang}.bin` })));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const [name, lang] = (await params).file.split(".") as [string, Lang];
  const known = knownFrom(JSON.parse(readFileSync(join(FOLDER, `${lang}.json`), "utf8")) as Manifest);
  const { body } = pack(LISTS[name](lang), known, lang, (id) => readFileSync(join(FOLDER, lang, `${id}.mp3`)));
  return new Response(body, { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "public, max-age=604800" } });
}
