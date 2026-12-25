import type { Lang } from "../types";

/** One result as a browser gives it. */
export interface Piece {
  text: string;
  final: boolean;
}

const plain = (s: string) => s.normalize("NFC").toLowerCase().replace(/[.,!?;:]/g, "").replace(/\s+/g, " ").trim();

/**
 * One sentence out of the pieces. Chrome on Android sends every step of a sentence as finished: "he",
 * "he is", "he is not". Safari sends the whole text again and again. So a piece that begins like the one
 * before replaces it, and words that stand at both edges are kept once.
 */
export function assemble(pieces: Piece[]): string {
  const out: string[] = [];
  for (const p of pieces) {
    const text = p.text.replace(/\s+/g, " ").trim();
    if (!text) continue;
    const last = out[out.length - 1];
    if (last === undefined) {
      out.push(text);
      continue;
    }
    const a = plain(last);
    const b = plain(text);
    if (b === a || a.startsWith(`${b} `)) continue;
    if (b.startsWith(a)) {
      out[out.length - 1] = text;
      continue;
    }
    // The same beginning, and only the last word was heard differently: a second try of the same words.
    const x = a.split(" ");
    const y = b.split(" ");
    let same = 0;
    while (same < x.length && x[same] === y[same]) same++;
    if (same >= 3 && same >= x.length - 1) {
      out[out.length - 1] = text;
      continue;
    }
    let over = 0;
    for (let k = Math.min(x.length, y.length, 6); k > 0; k--) {
      if (x.slice(-k).join(" ") === y.slice(0, k).join(" ")) {
        over = k;
        break;
      }
    }
    // One word at the edge may be said twice on purpose ("no no"), two or more are an echo.
    out.push(over >= 2 ? text.split(" ").slice(over).join(" ") : text);
  }
  return out.join(" ").replace(/\s+/g, " ").trim();
}

const OPEN_EN = /(?:^|\s)(?:and|but|or|at|in|on|near|the|a|an|my|his|her|is|are|number|street|because|so|to|with|of|he|she|i|we|opposite|corner|between|from|not|very|about|like|um|uh)$/i;
const OPEN_VI = /(?:^|\s)(?:và|mà|nhưng|ở|tại|số|đường|phố|hẻm|ngõ|phường|quận|gần|đối diện|cạnh|thì|là|của|với|bị|đang|không|chưa|rất|tôi|em|con|ông|bà|ba|mẹ|anh|chị|ngay|ngã|tòa|toà|chung|lầu|tầng|khoảng)$/i;

/** Whether somebody has stopped in the middle of a sentence: then one waits a little longer. */
export function unfinished(text: string, lang: Lang): boolean {
  return (lang === "vi" ? OPEN_VI : OPEN_EN).test(text.trim());
}
