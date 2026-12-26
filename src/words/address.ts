export type Lang = "en" | "vi";
export const LANGS: readonly Lang[] = ["en", "vi"];

/**
 * English pages stand at the plain address, Vietnamese ones at the same address under /vi. Inside the site
 * every page lies under /en or /vi; `next.config.ts` leads the plain address to /en.
 */
export const langOf = (path: string): Lang => (/^\/vi(?=[/?#]|$)/.test(path) ? "vi" : "en");

/** The address without its language: plain("/vi/call") is "/call". */
export const plain = (path: string) => path.replace(/^\/(?:en|vi)(?=[/?#]|$)\/?/, "/");

/** An address of this site in a language: at("vi", "/#call") is "/vi#call". Whatever leads elsewhere stays as it is. */
export function at(lang: Lang, path: string): string {
  if (!path.startsWith("/")) return path;
  const place = plain(path);
  return lang === "en" ? place : `/vi${place.replace(/^\/(?=[?#]|$)/, "")}`;
}
