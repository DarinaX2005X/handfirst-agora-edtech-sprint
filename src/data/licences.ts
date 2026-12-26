import type { Text } from "@/lessons/types";

/**
 * What is in Handfirst and was made by somebody else. The page /licences and THIRD-PARTY-NOTICES.md are made
 * from this list (npx tsx scripts/notices.ts), and the full texts lie in public/licences as their authors
 * publish them.
 */
export interface Work {
  name: string;
  /** Whom it belongs to, as the notice names them. */
  by: string;
  link: string;
  licence: string;
  /** Files in public/licences: the licence, and what its author wants to be said. */
  texts: string[];
  /** What it does here, and what was changed about it. */
  use: Text;
  /** Where it lies in the repository, or the package that brings it. */
  where: string;
}

const t = (en: string, vi: string): Text => ({ en, vi });

/** What the visitor's browser gets, and what works for him on the server. */
export const PRODUCT: readonly Work[] = [
  {
    name: "MediaPipe Tasks Vision 0.10.35, Pose Landmarker (lite), Hand Landmarker",
    by: "Google, The MediaPipe Authors",
    link: "https://github.com/google-ai-edge/mediapipe",
    licence: "Apache License 2.0",
    texts: ["mediapipe.txt"],
    use: t("Finds the shoulders and the hands in the picture of the camera. Unchanged.", "Nhận ra vai và bàn tay trong hình của camera. Giữ nguyên bản gốc."),
    where: "public/practice/mediapipe-0.10.35, @mediapipe/tasks-vision",
  },
  {
    name: "Phudu",
    by: "The Phudu Project Authors",
    link: "https://github.com/duongtrtype/DTPhudu",
    licence: "SIL Open Font License 1.1",
    texts: ["phudu.txt"],
    use: t("The letters of the headings. Unchanged.", "Kiểu chữ của các tựa. Giữ nguyên bản gốc."),
    where: "@fontsource-variable/phudu",
  },
  {
    name: "Signika",
    by: "The Signika Project Authors",
    link: "https://github.com/googlefonts/Signika",
    licence: "SIL Open Font License 1.1",
    texts: ["signika.txt"],
    use: t("The letters of everything else. Unchanged.", "Kiểu chữ của mọi phần còn lại. Giữ nguyên bản gốc."),
    where: "@fontsource-variable/signika",
  },
  {
    name: "wordfreq",
    by: "Robyn Speer",
    link: "https://github.com/rspeer/wordfreq",
    licence: "CC BY-SA 4.0",
    texts: ["cc-by-sa-4.0.txt", "wordfreq.txt"],
    use: t(
      "Everyday Vietnamese words, so that the call does not take them for misspelt ones. Shortened to the frequent ones that carry a mark; the shortened list is under the same licence.",
      "Các tiếng Việt hay dùng, để phần tập gọi không coi chúng là gõ sai. Danh sách đã rút gọn, chỉ giữ những tiếng có dấu, và vẫn theo giấy phép này.",
    ),
    where: "src/call/understand/vi.known.ts",
  },
  {
    name: "SCOWL, through wordlist-english",
    by: "Kevin Atkinson and the authors named in its notice",
    link: "http://wordlist.aspell.net/",
    licence: "SCOWL notice",
    texts: ["scowl.txt"],
    use: t("English words that the call must not take for misspelt ones. A selection.", "Các từ tiếng Anh mà phần tập gọi không được coi là gõ sai. Chỉ lấy một phần."),
    where: "src/call/understand/en.real.ts",
  },
  { name: "Next.js", by: "Vercel, Inc.", link: "https://nextjs.org", licence: "MIT", texts: ["next.txt"], use: t("Builds and delivers the pages.", "Dựng và gửi các trang."), where: "next" },
  { name: "React", by: "Meta Platforms, Inc. and affiliates", link: "https://react.dev", licence: "MIT", texts: ["react.txt"], use: t("Draws what changes on a page.", "Vẽ những gì thay đổi trên trang."), where: "react, react-dom" },
  { name: "three.js", by: "three.js authors", link: "https://threejs.org", licence: "MIT", texts: ["three.txt"], use: t("Draws the people, the lessons and the street.", "Vẽ người, bài học và con đường trong trò chơi."), where: "three" },
  {
    name: "qrcode-generator",
    by: "Kazuhiko Arase",
    link: "https://github.com/kazuhikoarase/qrcode-generator",
    licence: "MIT",
    texts: ["qrcode-generator.txt"],
    use: t("Makes the codes that open a page on the phone.", "Tạo mã QR để mở trang trên điện thoại."),
    where: "qrcode-generator",
  },
  {
    name: "Neon serverless driver",
    by: "Neon Inc.",
    link: "https://github.com/neondatabase/serverless",
    licence: "MIT",
    texts: ["neon.txt"],
    use: t("Connects the server with the database in which classes are kept.", "Nối máy chủ với cơ sở dữ liệu lưu các lớp học."),
    where: "@neondatabase/serverless",
  },
];

/** Speech models. Their sound is in the product, the models themselves are not. */
export const VOICES: readonly Omit<Work, "texts" | "where">[] = [
  { name: "Kokoro-82M", by: "hexgrad", link: "https://huggingface.co/hexgrad/Kokoro-82M", licence: "Apache License 2.0", use: t("Most of the English voices.", "Phần lớn các giọng tiếng Anh.") },
  { name: "VieNeu-TTS v3 Turbo", by: "Phạm Nguyễn Ngọc Bảo", link: "https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo", licence: "Apache License 2.0", use: t("Most of the Vietnamese voices.", "Phần lớn các giọng tiếng Việt.") },
  { name: "VoxCPM2", by: "OpenBMB", link: "https://huggingface.co/openbmb/VoxCPM2", licence: "Apache License 2.0", use: t("Patterns for people who are frightened or weak.", "Giọng mẫu cho người đang hoảng sợ hoặc yếu.") },
];

/** Only numbers were computed from these films. No picture and no sound of them is in the repository or on the site. */
export const FILMS: readonly Omit<Work, "use">[] = [
  {
    name: "Temeljni postopki oživljanja in uporaba defibrilatorja",
    by: "Robert Jensterle",
    link: "https://commons.wikimedia.org/wiki/File:Temeljni_postopki_o%C5%BEivljanja_in_uporaba_defibrilatorja_(HQ).webm",
    licence: "CC BY 3.0",
    texts: ["cc-by-3.0.txt"],
    where: "src/practice/films/beside-the-doll.json.gz",
  },
  {
    name: "Hoe moet je reanimeren",
    by: "Universiteit van Nederland",
    link: "https://commons.wikimedia.org/wiki/File:Hoe_moet_je_reanimeren_-_EHBO.webm",
    licence: "CC BY-SA 4.0",
    texts: ["cc-by-sa-4.0.txt"],
    where: "src/practice/films/talking.json.gz",
  },
];
