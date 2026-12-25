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
  readonly lang: "en" | "vi" | "ru" | "id";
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

  "sja-cpr": page(SJA, "How to do CPR on an adult", 2026, `${sja}cpr/`),
  "sja-aed": page(SJA, "How to use a defibrillator (AED)", 2026, `${sja}how-to-use-a-defibrillator/`),
  "sja-survey": page(SJA, "Primary survey (DR ABCDE)", 2026, `${sja}primary-survey/`),
  "sja-recovery": page(SJA, "How to put someone in the recovery position", 2025, `${sja}recovery-position/`),
  "sja-bleeding": page(SJA, "Severe bleeding", 2026, `${sja}severe-bleeding/`),
  "sja-tourniquet": page(SJA, "Life-threatening bleed", 2025, `${sja}life-threatening-bleed/`),
  "sja-shock": page(SJA, "Shock", 2025, `${sja}shock/`),
  "sja-stroke": page(SJA, "Stroke", 2025, `${sja}stroke/`),
  "sja-drowning": page(SJA, "Drowning", 2025, `${sja}drowning/`),
  "sja-spine": page(SJA, "Spinal injury", 2025, `${sja}spinal-injury/`),
  "sja-head": page(SJA, "Head injury", 2025, `${sja}head-injury/`),
  "sja-burn": page(SJA, "Severe burn", 2025, `${sja}severe-burn/`),
  "sja-chemical": page(SJA, "Chemical burn", 2025, `${sja}chemical-burn/`),
  "sja-road": page(SJA, "How to manage a traffic accident", 2025, `${sja}traffic-collision/`),
  "sja-diabetes": page(SJA, "Diabetes", 2025, `${sja}diabetes/`),
  "sja-fainting": page(SJA, "Fainting", 2025, `${sja}fainting/`),
  "sja-anaphylaxis": page(SJA, "Anaphylaxis", 2025, `${sja}anaphylaxis/`),
  "sja-heat": page(SJA, "Heat exhaustion", 2025, `${sja}heat-exhaustion/`),
  "sja-heart": page(SJA, "Heart attack", 2025, `${sja}heart-attack/`),
  "sja-asthma": page(SJA, "Asthma attack", 2025, `${sja}asthma-attack/`),
  "sja-poison": page(SJA, "Poisoning", 2025, `${sja}poisoning/`),
  "sja-child-choking": page(SJA, "Choking child", 2025, `${sja}child-choking/`),
  "sja-baby-choking": page(SJA, "Choking baby", 2026, `${sja}baby-choking/`),
  "sja-child-cpr": page(SJA, "CPR on a child", 2026, `${sja}child-cpr/`),
  "sja-baby-cpr": page(SJA, "CPR on a baby", 2026, `${sja}baby-cpr/`),

  "brc-bleeding": page(BRC, "First aid for someone who is bleeding heavily", 2026, `${brc}bleeding-heavily`),
  "brc-burns": page(BRC, "First aid for a burn", 2026, `${brc}burns`),
  "brc-stroke": page(BRC, "First aid for someone having a stroke", 2026, `${brc}stroke`),
  "brc-breathing": page(BRC, "Unresponsive and breathing", 2026, `${brc}unresponsive-and-breathing`),
  "brc-cpr": page(BRC, "Unresponsive and not breathing", 2026, `${brc}unresponsive-and-not-breathing`),
  "brc-seizure": page(BRC, "First aid for someone having a seizure", 2026, `${brc}seizures`),
  "brc-allergy": page(BRC, "First aid for a severe allergic reaction", 2026, `${brc}allergic-reaction`),
  "brc-heat": page(BRC, "First aid for heat exhaustion", 2026, `${brc}heat-exhaustion`),
  "brc-heart": page(BRC, "First aid for a heart attack", 2026, `${brc}heart-attack`),
  "brc-head": page(BRC, "First aid for a head injury", 2026, `${brc}head-injury`),
  "brc-bone": page(BRC, "First aid for a broken bone", 2026, `${brc}broken-bone`),
  "brc-diabetes": page(BRC, "First aid for a diabetic emergency", 2026, `${brc}diabetic-emergency`),
  "brc-poison": page(BRC, "First aid for poisoning", 2026, `${brc}poisoning`),
  "brc-drowning": page(BRC, "First aid for drowning", 2026, `${brc}drowning`),

  "arc-bleeding": page(ARC, "Bleeding, life-threatening external", 2026, `${arc}bleeding-life-threatening-external`),
  "arc-burns": page(ARC, "Burns", 2026, `${arc}burns`),
  "arc-stroke": page(ARC, "Stroke", 2026, `${arc}stroke`),
  "arc-seizure": page(ARC, "Seizures", 2026, `${arc}seizures`),
  "arc-fainting": page(ARC, "Fainting", 2026, `${arc}fainting`),
  "arc-heatstroke": page(ARC, "Heat stroke", 2026, `${arc}heat-stroke`),
  "arc-heat": page(ARC, "Heat exhaustion", 2026, `${arc}heat-exhaustion`),
  "arc-heart": page(ARC, "Heart attack", 2026, `${arc}heart-attack`),
  "arc-asthma": page(ARC, "Asthma attack", 2026, `${arc}asthma-attack`),
  "arc-spine": page(ARC, "Head, neck and spinal injury", 2026, `${arc}head-neck-spinal-injury`),
  "arc-bones": page(ARC, "Muscle, bone and joint injury", 2026, `${arc}muscle-bone-joint-injury`),
  "arc-diabetes": page(ARC, "Diabetic emergencies", 2026, `${arc}diabetic-emergencies`),
  "arc-shock": page(ARC, "Shock", 2026, `${arc}shock`),
  "arc-textbook": page(ARC, "Responding to Emergencies, sample chapter on cardiac emergencies", 2026, "https://www.redcross.org/content/dam/redcross/training-services/course-fact-sheets/RTE-Textbook-Sample.pdf", "en", "textbook"),

  "nhs-burns": page("NHS", "Burns and scalds", 2026, "https://www.nhs.uk/conditions/burns-and-scalds/"),
  "nhs-stroke": page("NHS", "Symptoms of a stroke", 2024, "https://www.nhs.uk/conditions/stroke/symptoms/"),
  "nhs-tia": page("NHS", "Transient ischaemic attack", 2023, "https://www.nhs.uk/conditions/transient-ischaemic-attack-tia/"),
  "nhs-seizure": page("NHS", "What to do if someone has a seizure", 2023, "https://www.nhs.uk/symptoms/what-to-do-if-someone-has-a-seizure-fit/"),
  "nhs-heat": page("NHS", "Heat exhaustion and heatstroke", 2026, "https://www.nhs.uk/conditions/heat-exhaustion-heatstroke/"),
  "nhs-hypo": page("NHS", "Low blood sugar", 2023, "https://www.nhs.uk/conditions/low-blood-sugar-hypoglycaemia/"),
  "nhs-faint": page("NHS", "Fainting", 2026, "https://www.nhs.uk/symptoms/fainting/"),
  "nhs-head": page("NHS", "Head injury and concussion", 2025, "https://www.nhs.uk/conditions/head-injury-and-concussion/"),
  "nhs-heart": page("NHS", "Heart attack", 2026, "https://www.nhs.uk/conditions/heart-attack/"),
  "nhs-asthma": page("NHS", "Asthma", 2025, "https://www.nhs.uk/conditions/asthma/"),
  "nhs-poison": page("NHS", "Poisoning", 2025, "https://www.nhs.uk/conditions/poisoning/"),
  "nhs-999": page("NHS", "When to call 999", 2023, "https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/"),
  "uk-highway-code": page("UK Department for Transport", "The Highway Code, annex 7: first aid on the road", 2026, "https://www.gov.uk/guidance/the-highway-code/annex-7-first-aid-on-the-road"),
  "stroke-au": page("Stroke Foundation, Australia", "What to do while you wait for an ambulance", 2026, "https://strokefoundation.org.au/about-stroke/learn/signs-of-stroke/what-to-do-while-you-wait-for-an-ambulance"),
  "nhitw-drowning": page("Bệnh viện Nhi Trung ương", "5 bước cấp cứu trẻ đuối nước đúng cách và những sai lầm cần tránh", 2026, "https://benhviennhitrunguong.gov.vn/5-buoc-cap-cuu-tre-duoi-nuoc-dung-cach-va-nhung-sai-lam-can-tranh.html", "vi"),
  "bachmai-burns": page(BACHMAI, "Sơ cấp cứu bỏng tại nhà: những điều cần biết", 2026, "https://bachmai.gov.vn/bai-viet/so-cap-cuu-bong-tai-nha-nhung-dieu-can-biet?id=564e2d0a-c0eb-4ac0-beca-95daaa2284e3", "vi"),

  "tamanh-seizure": page("Bệnh viện Tâm Anh", "Sai lầm khi sơ cứu người bệnh động kinh", 2026, "https://tamanhhospital.vn/sai-lam-khi-so-cuu-nguoi-benh-dong-kinh/", "vi"),
  "vinmec-seizure": page("Vinmec", "Cách sơ cứu người bị co giật", 2026, "https://www.vinmec.com/tin-tuc/thong-tin-suc-khoe/suc-khoe-tong-quat/cach-so-cuu-nguoi-bi-co-giat/", "vi"),
  "tienphong-seizure": page("Tiền Phong", "Người lên cơn động kinh: Lo cắn lưỡi, có nên nhét thìa vào miệng?", 2026, "https://tienphong.vn/nguoi-len-con-dong-kinh-lo-can-luoi-co-nen-nhet-thia-vao-mieng-post1898773.tpo", "vi", "news"),


  "vn-circular-42": page("Báo Điện tử Chính phủ", "Thông tư 42/2026/TT-BYT: tiếp nhận thông tin, quy trình cấp cứu ngoại viện", 2026, "https://xaydungchinhsach.chinhphu.vn/quy-dinh-moi-nhat-ve-tiep-nhan-thong-tin-quy-trinh-cap-cuu-ngoai-vien-119261104101401891.htm", "vi"),
  "vn-circular-42-text": page("Bộ Y tế", "Toàn văn Thông tư 42/2026/TT-BYT ngày 31/10/2026, bản đăng trên Luật Nguyễn", 2026, "https://luatnguyen.vn/van-ban-phap-luat/thong-tu-so-42-2026-tt-byt-quy-dinh-tiep-nhan-thong-tin-va-quy-trinh-cap-cuu-ngoai-vien-4103.html", "vi"),
  "vn-merge-hcmc": page("Đại biểu Nhân dân", "TP. Hồ Chí Minh tích hợp tổng đài khẩn cấp 113, 114, 115 thành Tổng đài 113", 2026, "https://daibieunhandan.vn/tp-ho-chi-minh-tich-hop-tong-dai-khan-cap-113-114-115-thanh-tong-dai-113-10441635.html", "vi", "news"),
  "vn-merge-khanhhoa": page("Phường Bắc Nha Trang, tỉnh Khánh Hòa", "Tích hợp các số dịch vụ khẩn cấp 113, 114, 115", 2026, "https://bacnhatrang.khanhhoa.gov.vn/tin-bai/chuyen-doi-so/tich-hop-cac-so-dich-vu-khan-cap-113-114-115-thanh-trung-tam-tiep-nhan-xu-ly-thong-tin-khan-cap-780", "vi"),
  "vn-115-dec-2026": page("VietnamNet", "Dấu ấn năm 2026, tổng đài 115 hỗ trợ người dân thành người sơ cứu ban đầu", 2026, "https://vietnamnet.vn/dan-an-nam-2026-tong-dai-115-ho-tro-nguoi-dan-thanh-nguoi-so-cuu-ban-dau-2588493.html", "vi", "news"),
  "gov-uk-vietnam": page("UK Foreign Office", "Vietnam travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/vietnam/getting-help"),
  "gov-uk-usa": page("UK Foreign Office", "USA travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/usa/getting-help"),
  "gov-uk-india": page("UK Foreign Office", "India travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/india/getting-help"),
  "gov-uk-china": page("UK Foreign Office", "China travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/china/getting-help"),
  "gov-uk-japan": page("UK Foreign Office", "Japan travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/japan/getting-help"),
  "gov-uk-south-korea": page("UK Foreign Office", "South Korea travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/south-korea/getting-help"),
  "gov-uk-singapore": page("UK Foreign Office", "Singapore travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/singapore/getting-help"),
  "gov-uk-thailand": page("UK Foreign Office", "Thailand travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/thailand/getting-help"),
  "gov-uk-cambodia": page("UK Foreign Office", "Cambodia travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/cambodia/getting-help"),
  "gov-uk-laos": page("UK Foreign Office", "Laos travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/laos/getting-help"),
  "gov-uk-malaysia": page("UK Foreign Office", "Malaysia travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/malaysia/getting-help"),
  "gov-uk-philippines": page("UK Foreign Office", "Philippines travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/philippines/getting-help"),
  "gov-uk-australia": page("UK Foreign Office", "Australia travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/australia/getting-help"),
  "gov-uk-kazakhstan": page("UK Foreign Office", "Kazakhstan travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/kazakhstan/getting-help"),
  "gov-uk-new-zealand": page("UK Foreign Office", "New Zealand travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/new-zealand/getting-help"),
  "gov-uk-canada": page("UK Foreign Office", "Canada travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/canada/getting-help"),
  "gov-uk-france": page("UK Foreign Office", "France travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/france/getting-help"),
  "gov-uk-russia": page("UK Foreign Office", "Russia travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/russia/getting-help"),
  "gov-uk-ukraine": page("UK Foreign Office", "Ukraine travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/ukraine/getting-help"),
  "gov-uk-uzbekistan": page("UK Foreign Office", "Uzbekistan travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/uzbekistan/getting-help"),
  "gov-uk-brazil": page("UK Foreign Office", "Brazil travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/brazil/getting-help"),
  "gov-uk-south-africa": page("UK Foreign Office", "South Africa travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/south-africa/getting-help"),
  "gov-uk-taiwan": page("UK Foreign Office", "Taiwan travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/taiwan/getting-help"),
  "gov-uk-hong-kong": page("UK Foreign Office", "Hong Kong travel advice: getting help", 2026, "https://www.gov.uk/foreign-travel-advice/hong-kong/getting-help"),
  "eu-112": page("European Commission", "112, the European emergency number", 2026, "https://digital-strategy.ec.europa.eu/en/policies/112"),
  "eena-112": page("European Emergency Number Association", "What's 112 all about?", 2026, "https://eena.org/about-112/whats-112-all-about/"),
  "us-911": page("911.gov", "Calling 911", 2026, "https://www.911.gov/calling-911/"),
  "us-san-jose": page("City of San José Fire Department", "What happens when you call 9-1-1?", 2026, "https://www.sanjoseca.gov/your-government/departments-offices/fire-department/fire-communications/calling-911"),
  "au-healthdirect": page("Healthdirect Australia", "Calling triple zero", 2026, "https://www.healthdirect.gov.au/healthcare-and-services/emergency-and-urgent-care/calling-triple-zero"),
  "au-act": page("ACT Emergency Services Agency", "Calling an ambulance", 2026, "https://esa.act.gov.au/about-esa-emergency-services/ambulance/calling-ambulance"),
  "jp-tokyo": page("Tokyo Metropolitan Government", "How to call an ambulance", 2026, "https://www.hokeniryo.metro.tokyo.lg.jp/iryo/iryo_hoken/medical_info_eng/emergency_call"),
  "kz-gov": page("Министерство здравоохранения Республики Казахстан", "Вызов скорой медицинской помощи", 2026, "https://www.gov.kz/services/4016?lang=ru", "ru"),
  "kz-almaty": page("Управление общественного здоровья Алматы", "Правила вызова скорой медицинской помощи в г. Алматы", 2026, "https://www.gov.kz/org/almaty-densaulyk/documents/details/68606?lang=ru", "ru"),
  "kz-newtimes": page("NewTimes.kz", "Что сказать диспетчеру и сколько ждать: правила вызова скорой в Казахстане", 2026, "https://newtimes.kz/obshchestvo/224999-chto-skazat-dispetcheru-i-skolko-zhdat-pravila-vyzova-skoroi-v-kazakhstane", "ru", "news"),
  "id-ministry": page("Kementerian Kesehatan Republik Indonesia", "Layanan 119, terobosan baru layanan kegawatdaruratan medik di Indonesia", 2016, "https://www.kemkes.go.id/id/layanan-119-terobosan-baru-layanan-kegawatdaruratan-medik-di-indonesia", "id"),
  "vnexpress-115": page("VnExpress", "Đằng sau cuộc gọi cấp cứu", 2025, "https://vnexpress.net/dang-sau-cuoc-goi-cap-cuu-4916080.html", "vi", "news"),
} as const satisfies Record<string, Source>;

export type SourceId = keyof typeof ALL;
export const SOURCES: Readonly<Record<SourceId, Source>> = ALL;
/** A source, or a place inside it. */
export type Cite = SourceId | `${SourceId}@${string}`;

export const sourceOf = (cite: Cite): Source => SOURCES[cite.split("@", 1)[0] as SourceId];
export const placeOf = (cite: Cite): string | undefined => (cite.includes("@") ? cite.slice(cite.indexOf("@") + 1) : undefined);
export const isOurs = (cite: Cite): boolean => cite === "ours" || cite.startsWith("ours@");
