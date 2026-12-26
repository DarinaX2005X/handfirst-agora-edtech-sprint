import type { Metadata } from "next";
import type { Lang } from "@/words";

type Page = { title: string; line?: string };

/** Titles and descriptions of the pages, for the tab and for link previews. */
const PAGES = {
  make: {
    en: { title: "Make a class", line: "Write the name and the day of your first aid class, and get a link and a code for your learners." },
    vi: { title: "Mở một lớp", line: "Ghi tên và ngày của lớp sơ cứu, rồi nhận đường dẫn và mã cho học viên." },
  },
  lead: { en: { title: "Your class" }, vi: { title: "Lớp của bạn" } },
  enter: {
    en: { title: "Come into your class", line: "Type the code from the board and practise first aid at home before the class." },
    vi: { title: "Vào lớp của bạn", line: "Gõ mã trên bảng rồi tập sơ cứu ở nhà trước buổi học." },
  },
  door: {
    en: { title: "Your first aid class", line: "Your trainer asks you to practise at home before the class. It takes a few minutes and needs no account." },
    vi: { title: "Lớp sơ cứu của bạn", line: "Giảng viên nhờ bạn tập ở nhà trước buổi học. Chỉ mất mấy phút và không cần tài khoản." },
  },
} satisfies Record<string, Record<Lang, Page>>;

/** These addresses hold a key or lead to people, so no search engine and no other page may learn them. */
const SECRET: (keyof typeof PAGES)[] = ["lead", "door"];

export function metaOf(page: keyof typeof PAGES, lang: Lang): Metadata {
  const { title, line }: Page = PAGES[page][lang];
  return { title, description: line, ...(SECRET.includes(page) ? { robots: { index: false }, referrer: "no-referrer" as const } : {}) };
}
