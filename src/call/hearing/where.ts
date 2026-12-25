import type { Lang, Text } from "../types";

/** Which browser this is, whether it can listen at all, and where the sound of the voice goes. */

export type Maker = "Google" | "Microsoft" | "Apple";

export interface Ears {
  /** false: only typing and choosing. */
  possible: boolean;
  /** Why not. */
  why: "no-recognition" | "not-secure" | null;
  /**
   * Where the speech is turned into words. "device": it stays here. "maker": the browser sends the sound to
   * its maker. Never "server": this site gets no sound at all.
   */
  goes: "device" | "maker" | "unknown";
  maker: Maker | null;
  /** It is there, but in this browser it often does not work. It is tried once. */
  doubtful: boolean;
  phone: boolean;
  apple: boolean;
  android: boolean;
}

interface Environment {
  userAgent: string;
  platform?: string;
  touchPoints?: number;
  brave?: boolean;
  standalone?: boolean;
  secure: boolean;
  recognition: boolean;
}

export function look(env: Environment): Ears {
  const ua = env.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(env.platform ?? "") && (env.touchPoints ?? 0) > 1);
  const android = /Android/.test(ua);
  const safari = /Safari\//.test(ua) && !/Chrome|Chromium|Edg|OPR|CriOS|FxiOS|EdgiOS/.test(ua);
  const apple = ios || safari;
  const inApp = /FBAN|FBAV|Instagram|Zalo|ZaloTheme|TikTok|musical_ly|BytedanceWebview|Line\/|MicroMessenger|; wv\)/.test(ua);
  const other = /OPR\/|Vivaldi|YaBrowser|DuckDuckGo|Electron|HuaweiBrowser|MiuiBrowser|UCBrowser|CocCoc|coc_coc/i.test(ua) || !!env.brave;
  const maker: Maker | null = apple ? "Apple" : /Edg(e|A|iOS)?\//.test(ua) ? "Microsoft" : /Chrome|Chromium|CriOS/.test(ua) ? "Google" : null;
  const possible = env.recognition && env.secure;
  return {
    possible,
    why: possible ? null : env.recognition || env.secure ? (env.secure ? "no-recognition" : "not-secure") : "no-recognition",
    goes: maker ? "maker" : "unknown",
    maker,
    doubtful: inApp || other || !!(ios && env.standalone),
    phone: ios || android,
    apple,
    android,
  };
}

export function ears(): Ears {
  if (typeof window === "undefined") return look({ userAgent: "", secure: true, recognition: false });
  const nav = navigator as Navigator & { brave?: unknown; standalone?: boolean };
  return look({
    userAgent: nav.userAgent,
    platform: nav.platform,
    touchPoints: nav.maxTouchPoints,
    brave: !!nav.brave,
    standalone: !!nav.standalone,
    secure: window.isSecureContext,
    recognition: "SpeechRecognition" in window || "webkitSpeechRecognition" in window,
  });
}

/** What the screen has to say before it asks for the microphone. */
export function notice(e: Ears, lang: Lang): string {
  const t: Text =
    e.goes === "device"
      ? { en: "Your voice is turned into words on this device. Nothing is sent.", vi: "Giọng nói được đổi thành chữ ngay trên máy này. Không gửi đi đâu hết." }
      : e.goes === "maker" && e.maker
        ? {
            en: `This browser sends the sound of your voice to ${e.maker} to turn it into words. We get only the words, and they stay on this device. If you do not want that, type or choose.`,
            vi: `Trình duyệt này gửi âm thanh giọng nói của bạn tới ${e.maker} để đổi thành chữ. Trang này chỉ nhận chữ, và chữ nằm lại trên máy bạn. Nếu không muốn, bạn cứ gõ hoặc chọn câu.`,
          }
        : { en: "Your browser turns your voice into words. It may send the sound to its maker for that. If you do not want that, type or choose.", vi: "Trình duyệt đổi giọng nói của bạn thành chữ, và có thể gửi âm thanh tới hãng làm ra nó. Nếu không muốn, bạn cứ gõ hoặc chọn câu." };
  return t[lang];
}

/** Languages of recognition. English takes the accent of the device, because it was made for it. */
export function tongue(lang: Lang, accents: readonly string[] = typeof navigator === "undefined" ? [] : navigator.languages): string {
  if (lang === "vi") return "vi-VN";
  return accents.find((a) => /^en-[A-Z]{2}$/.test(a)) ?? "en-US";
}
