// Every page the medical content rests on. Nothing is listed here that was not opened and read
// on the day in `read`. A sentence points to a source by its id, and to a place inside it after "@":
// "ifrc@240" is page 240 of the IFRC guidelines.

export type Source = {
  readonly by: string;
  readonly title: string;
  /** Year of the guideline, or of the last review the page names. */
  readonly year: number;
  /** Left out only for `ours`. */
  readonly url?: string;
  readonly read: string;
  readonly lang: "en" | "vi" | "ja" | "ru";
  /** What this source is, when it is not a guideline or an official advice page. */
  readonly kind?: "news" | "study" | "textbook" | "ours";
};

const READ = "2026-12-26";
const rcuk = "https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/";
const sja = "https://www.sja.org.uk/first-aid-advice/";
const brc = "https://www.redcross.org.uk/first-aid/learn-first-aid/";
const arc = "https://www.redcross.org/take-a-class/resources/learn-first-aid/";

const page = (by: string, title: string, year: number, url: string, lang: Source["lang"] = "en", kind?: Source["kind"]): Source =>
  kind ? { by, title, year, url, read: READ, lang, kind } : { by, title, year, url, read: READ, lang };

const RCUK = "Resuscitation Council UK";
const SJA = "St John Ambulance";
const BRC = "British Red Cross";
const ARC = "American Red Cross";
const BACHMAI = "Bệnh viện Bạch Mai";

const ALL = {
  /** A rule or a sentence of ours that no guideline contains. The text after "@" says why it is there. */
  ours: { by: "Handfirst", title: "Our own rule, written down as ours", year: 2026, read: READ, lang: "en", kind: "ours" },

  "rcuk-bls": page(RCUK, "Adult Basic Life Support Guidelines", 2025, `${rcuk}adult-basic-life-support-guidelines`),
  "rcuk-fa": page(RCUK, "First Aid Guidelines", 2025, `${rcuk}first-aid-guidelines`),
  "rcuk-child": page(RCUK, "Paediatric Life Support Guidelines", 2025, `${rcuk}paediatric-basic-life-support-guidelines`),
  "rcuk-special": page(RCUK, "Special Circumstances Guidelines", 2025, `${rcuk}special-circumstances-guidelines`),
  erc: page("European Resuscitation Council", "Guidelines 2025 on Resuscitation for Everyone", 2025, "https://www.erc.edu/media/p5ymaeej/gl2025_layperson_book_ipdf-v11-e.pdf"),
  ifrc: page("IFRC", "International first aid, resuscitation and education guidelines", 2025, "https://www.globalfirstaidcentre.org/wp-content/uploads/2026/03/Guidelines-2025_compressed.pdf"),
  "ilcor-fa": page("ILCOR", "First Aid: 2025 Consensus on Science With Treatment Recommendations", 2025, "https://www.ilcor.org/uploads/FA-2025-COSTR-Full-Chapter.pdf"),
  "ilcor-bls": page("ILCOR", "Basic Life Support: 2025 Consensus on Science With Treatment Recommendations", 2025, "https://www.ilcor.org/uploads/BLS-2025-COSTR-Full-Chapter.pdf"),
  "aha-news": page("American Heart Association", "2025 guidelines: highlights, news release", 2025, "https://www.eurekalert.org/news-releases/1102883"),

  "sja-choking": page(SJA, "Choking adult", 2025, `${sja}choking/`),
  "brc-choking": page(BRC, "First aid for someone who is choking", 2026, `${brc}choking`),
  "arc-choking": page(ARC, "Adult and child choking", 2026, `${arc}adult-child-choking`),
  "bachmai-heimlich": page(BACHMAI, "Hướng dẫn cách thực hiện thủ thuật Heimlich", 2025, "https://bachmai.gov.vn/bai-viet/huong-dan-cach-thuc-hien-thu-thuat-heimlich?id=3474f8a9-2415-496c-8e19-8f1f2a70a4b3", "vi"),
  "bachmai-heimlich-child": page(BACHMAI, "Biết thủ thuật sơ cứu này, bạn có thể cứu sống con", 2026, "https://bachmai.gov.vn/bai-viet/biet-thu-thuat-so-cuu-nay-ban-co-the-cuu-song-con?id=5c4d2502-773e-360b-cf4c-b4b3345f4b4c", "vi"),
  "vinmec-choking": page("Vinmec", "Sơ cấp cứu dị vật đường thở, nghẹt thở", 2026, "https://www.vinmec.com/vie/bai-viet/so-cap-cuu-di-vat-duong-tho-nghet-tho-vi", "vi"),
  "giadinh-choking": page("Gia đình và Xã hội, Báo Sức khỏe và Đời sống", "Sơ cứu ban đầu khi hóc dị vật: Không móc họng, cố nuốt", 2013, "https://giadinh.suckhoedoisong.vn/so-cuu-ban-dau-khi-hoc-di-vat-khong-moc-hong-co-nuot-172130805112444821.htm", "vi", "news"),
  "skds-skills": page("Báo Sức khỏe và Đời sống, Bộ Y tế", "Kỹ năng sơ cứu cơ bản giáo viên và cha mẹ cần biết để bảo vệ trẻ", 2026, "https://suckhoedoisong.vn/ky-nang-so-cuu-co-ban-giao-vien-va-cha-me-can-biet-de-bao-ve-tre-169261013112331175.htm", "vi", "news"),
  "nhandan-115": page("Báo Nhân Dân", "Hệ thống Trung tâm Cấp cứu 115 TP. Hồ Chí Minh", 2026, "https://special.nhandan.vn/tp-hcm-no-luc-phat-trien-he-thong-trung-tam-cap-cuu-115/index.html", "vi", "news"),
  "tuoitre-115": page("Tuổi Trẻ", "Cấp cứu gấp nhưng tổng đài hỏi rườm rà, Trung tâm Cấp cứu 115 nói gì?", 2025, "https://tuoitre.vn/cap-cuu-gap-nhung-tong-dai-hoi-ruom-ra-trung-tam-cap-cuu-115-noi-gi-20251012200734866.htm", "vi", "news"),

  "brc-asthma": page(BRC, "First aid for someone having an asthma attack", 2026, `${brc}asthma-attack`),
  "nhs-anaphylaxis": page("NHS", "Anaphylaxis", 2023, "https://www.nhs.uk/conditions/anaphylaxis/"),

  "msd-choking-vi": page("MSD Manual", "Động tác đẩy bụng và vỗ lưng cho người trưởng thành hoặc trẻ em còn tỉnh táo khi bị nghẹt sặc", 2026, "https://www.msdmanuals.com/vi/professional/y-h%E1%BB%8Dc-ch%C4%83m-s%C3%B3c-tr%E1%BB%8Dng-t%C3%A2m/c%C3%A1ch-th%E1%BB%B1c-hi%E1%BB%87n-c%C3%A1c-th%E1%BB%A7-thu%E1%BA%ADt-%C4%91%C6%B0%E1%BB%9Dng-th%E1%BB%9F-c%C6%A1-b%E1%BA%A3n/c%C3%A1ch-th%E1%BB%B1c-hi%E1%BB%87n-%C4%91%E1%BB%99ng-t%C3%A1c-%C4%91%E1%BA%A9y-b%E1%BB%A5ng-v%C3%A0-v%E1%BB%97-l%C6%B0ng-cho-ng%C6%B0%E1%BB%9Di-tr%C6%B0%E1%BB%9Fng-th%C3%A0nh-ho%E1%BA%B7c-tr%E1%BA%BB-em-c%C3%B2n-t%E1%BB%89nh-t%C3%A1o-khi-b%E1%BB%8B-ngh%E1%BA%B9t-s%E1%BA%B7c", "vi"),
} as const satisfies Record<string, Source>;

export type SourceId = keyof typeof ALL;
export const SOURCES: Readonly<Record<SourceId, Source>> = ALL;
/** A source, or a place inside it. */
export type Cite = SourceId | `${SourceId}@${string}`;

export const sourceOf = (cite: Cite): Source => SOURCES[cite.split("@", 1)[0] as SourceId];
export const placeOf = (cite: Cite): string | undefined => (cite.includes("@") ? cite.slice(cite.indexOf("@") + 1) : undefined);
export const isOurs = (cite: Cite): boolean => cite === "ours" || cite.startsWith("ours@");
