import type { Lang } from "./address";

const MARKS = "AaĂăÂâĐđÊêÔôƠơƯưÁÀẢÃẠẮẰẲẴẶẤẦẨẪẬÉÈẺẼẸẾỀỂỄỆÍÌỈĨỊÓÒỎÕỌỐỒỔỖỘỚỜỞỠỢÚÙỦŨỤỨỪỬỮỰÝỲỶỸỴ";

/** Loads both typefaces with all letters of a language, so that no word changes its shape when it is read. */
export async function letters(lang: Lang): Promise<void> {
  const text = lang === "vi" ? MARKS : "Aa";
  await Promise.all(["800 60px 'Phudu Variable'", "400 18px 'Signika Variable'"].map((f) => document.fonts.load(f, text).catch(() => [])));
}
