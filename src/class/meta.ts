import type { Lang } from "@/words/address";
import { about } from "@/words/about";

type Page = { title: string; line?: string };

/** Titles and descriptions of the pages, for the tab and for link previews. */
const PAGES = {
  together: {
    en: { title: "Practise together", line: "Two to six people and one laptop go through one emergency: one pushes, one calls, one fetches the defibrillator, and then you change over." },
    vi: { title: "Tập chung", line: "Hai tới sáu người và một máy tính cùng làm một tình huống cấp cứu: một người ép tim, một người gọi cấp cứu, một người đi lấy máy sốc tim, rồi đổi phiên." },
  },
  group: {
    en: { title: "Your group", line: "You are invited to practise first aid together, five minutes at a time. It needs no account." },
    vi: { title: "Nhóm của bạn", line: "Bạn được rủ tập sơ cứu chung, mỗi lần năm phút. Không cần tài khoản." },
  },
  round: {
    en: { title: "One emergency together", line: "Two to six people around one laptop: one pushes, one calls, one fetches the defibrillator, and then you change over." },
    vi: { title: "Cùng làm một tình huống cấp cứu", line: "Hai tới sáu người quanh một máy tính: một người ép tim, một người gọi cấp cứu, một người đi lấy máy sốc tim, rồi đổi phiên." },
  },
  sell: {
    en: { title: "For trainers", line: "Your learners practise first aid at home before the class, and they can go on for twelve months after it. You see who has shown you a practice, and where the class should begin." },
    vi: { title: "Cho giảng viên", line: "Học viên của bạn tập sơ cứu ở nhà trước buổi học, và có thể tập tiếp mười hai tháng sau đó. Bạn thấy ai đã cho coi lần tập, và buổi học nên bắt đầu từ đâu." },
  },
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

const ADDRESS: Record<keyof typeof PAGES, string> = { together: "/together", group: "/together", round: "/together/round", sell: "/trainers", make: "/trainers/new", lead: "/trainers/class", enter: "/class", door: "/class/me" };

/** These addresses hold a key or lead to people, so no search engine and no other page may learn them. */
const SECRET: (keyof typeof PAGES)[] = ["lead", "door", "group"];

export function metaOf(page: keyof typeof PAGES) {
  const { en, vi }: Record<Lang, Page> = PAGES[page];
  const line = en.line && vi.line ? { en: en.line, vi: vi.line } : undefined;
  const secret = SECRET.includes(page);
  return about(secret ? null : ADDRESS[page], { en: en.title, vi: vi.title }, line, secret ? { robots: { index: false }, referrer: "no-referrer" } : undefined);
}
