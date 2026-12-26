import type { FactId } from "../types";
import type { PlaceFound } from "./place.en";
import { VI_NAMES } from "./names.vi";
import type { Line, Mark } from "./text";
import { after, before, inside, strip, v } from "./vi.words";

type Kind = "number" | "street" | "land" | "unit" | "area" | "cross" | "road" | "bare";

/** What a place begins with. */
const KINDS: [string, Kind][] = [
  ["(?:số nhà|nhà số|số)(?= \\d)", "number"],
  ["đường|phố|đại lộ", "street"],
  ["ngõ|hẻm|kiệt|ngách|xẹc|xẹt(?= \\d)", "street"],
  ["quốc lộ|cao tốc|tỉnh lộ|hương lộ|đường tránh|xa lộ|ql|tl|dt|vành đai", "road"],
  ["ngã (?:tư|ba|năm|sáu|bảy|\\d)|vòng xoay|bùng binh|giao lộ|chỗ giao|góc(?: đường)?(?= [^ |]+ [^ |]+)", "cross"],
  ["chợ|siêu thị|trung tâm (?:thương mại|tiệc cưới|hội nghị|y tế)?|cửa hàng (?:tiện lợi)?|tiệm (?:vàng|thuốc|nét|cắt tóc|bánh|tạp hoá|tạp hóa|sửa xe|cơm|hớt tóc)?|quán (?:ăn|nhậu|cà phê|cafe|cơm|phở|nét|bia|nước|trà sữa|bún|ốc|karaoke|lẩu|cháo|hải sản|hủ tiếu|bánh mì|bánh canh|bánh xèo|chè|kem|chay|cơm tấm)?|nhà hàng|khách sạn|nhà nghỉ|homestay|resort|nhà trọ|phòng trọ|bến (?:xe|phà|tàu|ninh kiều)|chợ nổi|hồ con rùa|tượng đài|quảng trường|ga", "land"],
  ["sân vận động|sân bay|sân bóng|sân banh|sân trường|bến xe|nhà ga|ga|cây xăng|trạm xăng|trạm (?:thu phí|y tế|xá|biến áp|dừng)|bệnh viện|phòng khám|công viên|bãi biển|bãi tắm|hồ bơi|bể bơi|hồ|cầu(?! (?:thang|dao|cứu|chì|em|mong))|bến (?:phà|tàu|cảng|đò|sông)|cảng|chùa|nhà thờ|đình|đền|miếu|thánh thất|nghĩa trang", "land"],
  ["trường (?:tiểu học|mầm non|mẫu giáo|trung học|trung học cơ sở|trung học phổ thông|cấp 1|cấp 2|cấp 3|đại học|thpt|thcs|cao đẳng|học|quốc tế)?|đại học|cao đẳng|công ty|nhà máy|xưởng (?:may|gỗ)?|khu (?:công nghiệp|đô thị|chế xuất|dân cư|tập thể|phố|vui chơi|du lịch|trọ|nghỉ dưỡng)|ký túc xá|ktx|toà nhà|tòa nhà|vincom|landmark|bitexco|aeon|lotte|circle k|bách hoá xanh|bách hóa xanh|vinmart|winmart|co op mart|coopmart|highlands|rạp|bưu điện|uỷ ban|ủy ban|ubnd|công an|nhà văn hoá|nhà văn hóa|thác|hang|đảo|núi|đèo|suối|vườn quốc gia", "land"],
  ["chung cư|căn hộ|toà|tòa|block|lô|tầng|lầu|phòng|căn|khu|cổng|sảnh|dãy|lớp|tổ|cụm", "unit"],
  ["phường|quận|huyện|xã|thị trấn|thị xã|thành phố|tp|tỉnh|ấp|thôn|xóm|bản|tổ dân phố|khu vực|khóm|buôn|làng", "area"],
];
/** Everyday words as well: they are places only with a name or a number behind them. */
const LOOSE = v("(?:chợ|hồ|cầu|ga|lô|căn|khu|cổng|đền|đình|xã|làng|bản|tổ|tỉnh|toà|tòa|dãy|đường|phố|xóm|thôn|ấp|trường|chùa|quán|tiệm|công an|cảng|hang|đảo|núi|đèo|suối|thác|miếu|lớp|cụm|phòng|kiệt|huyện|quận|phường|khóm|buôn|trung tâm|xưởng|rạp|tầng|lầu|quán nhậu|ngõ|hẻm|ngách|tl|dt|chỗ giao)$");

/** Words that never belong to a name. */
const STOP_WORDS = `tôi em con cháu mình ông bà ba mẹ bố cha chồng vợ anh chị chú bác dì cậu mợ nó bé bạn người cụ có cô thằng đứa khách họ ai ta tao
 bị là và thì mà nha rồi da dạ đang vẫn còn lại vừa mới sẽ nay này kia đó đấy đây vậy thế gì sao đâu nào nữa luôn hết quá lắm rất cũng chỉ không chưa được đi lên xuống ra vào đến ở tại từ cho với của như khi lúc giờ bây hồi hôm bữa
 ngất xỉu ngã bất tỉnh thở chảy máu đau đầu ngực tay chân mặt nằm im gọi kêu hoài mãi lay hỏi nói nghe thấy nhìn biết cứu cấp xe gãy giật hóc sặc đuối điện uống thuốc cháy lửa chạy tông đụng đâm quẹt gục ngồi đứng khóc đập
 nhanh mau gấp làm ơn ơi à ạ á vâng alo xin giúp nhiều ít tuổi tháng phút mệt nặng nhưng vì nên nếu hay hoặc thôi hà nè ghê khoẻ khỏe mấy cái chiếc phụ đưa mang cần nhân bán đi về làm theo rơi rớt đổ bên cạnh gần đối kế sát giữa trên trong ngoài dưới trước sau tưởng lấy cầm bế lớn nhỏ một hai bốn năm sáu bảy tám chín mười
 chờ đợi khoan kiếm tìm khắp tím tái nóng lạnh ướt đỏ xanh trắng ngay cúp tắt chết sống kẹt mắc cứ tự nhiên tính bỏ cửa mở đóng xíu chút tí`;
const STOP = new Set(STOP_WORDS.split(/\s+/).filter(Boolean));
const STOP_BARE = new Set([...STOP].map(strip).filter((w) => !["ba", "ta", "tai", "da", "ha", "la", "hoa", "do", "can", "xanh", "trang", "dong", "tim", "nho", "ho", "tinh", "nam", "cu", "dinh", "an", "ong", "tu", "son", "lay", "le", "chi", "tra", "co", "lam", "gia", "sau", "bay"].includes(w)));

interface Part {
  i: number;
  j: number;
  kind: Kind;
  named: boolean;
  number: boolean;
}

export function placeVi(line: Line, asked: FactId | null, phone: Mark<string> | null, unknown: boolean, told = false): PlaceFound | null {
  const t = line.toks;
  const n = t.length;
  const used = (i: number) => phone !== null && i >= phone.i && i < phone.j;
  const num = (i: number) => i < n && /^\d+$/.test(t[i].t) && !used(i);
  const word = (i: number) => t[i].word ?? t[i].t;
  const letter = (i: number) => i < n && /^[a-zđ]$/.test(word(i)) && (t[i].glued || t[i].cap);
  const stop = (i: number) => STOP.has(word(i)) || (t[i].open === true && STOP_BARE.has(word(i)));
  const name = (i: number) => i < n && !used(i) && t[i].t !== "|" && !/^\d+$/.test(t[i].t) && (t[i].cap || !stop(i));
  /** 45/12, 72A, HH2B: what is written together belongs together. */
  const count = (i: number) => {
    let j = i;
    while (num(j) || letter(j)) {
      j++;
      if (!(t[j] && (t[j].glued || t[j].cap) && (num(j) || letter(j)))) break;
    }
    return j;
  };

  const starts = new Map<number, { j: number; kind: Kind }>();
  for (const [s, kind] of KINDS) {
    for (const f of line.all(v(s))) {
      const old = starts.get(f.i);
      if (!used(f.i) && (!old || f.j > old.j)) starts.set(f.i, { j: f.j, kind });
    }
  }

  // "Cái Răng", "Bà Triệu": known names are names, even when each of their words means something else.
  const known = new Map<number, number>();
  for (const f of line.all(v(VI_NAMES))) known.set(f.i, Math.max(f.j, known.get(f.i) ?? 0));
  const covered = new Set<number>();
  for (const [a, b] of known) for (let k = a; k < b; k++) covered.add(k);

  const parts: Part[] = [];
  for (let i = 0; i < n; i++) {
    const s = starts.get(i);
    if (s) {
      const p: Part = { i, j: s.j, kind: s.kind, named: false, number: false };
      const loose = LOOSE.test(` ${line.words(i, s.j)} `);
      LOOSE.lastIndex = 0;
      // "Đường Hai Bà Trưng" has a number in its name, not a house number.
      if (num(p.j) && !known.has(p.j) && (s.kind === "unit" || s.kind === "number" || !after(line, p.j, "\\d+ (?:người|tuổi|đứa|cái|lần|phút|năm|tháng|anh|chị)"))) {
        p.j = count(p.j);
        p.number = true;
        if (s.kind === "area" || s.kind === "road" || s.kind === "cross" || (s.kind === "unit" && after(line, i, "tầng|lầu|phòng|toà|tòa|block|lô|căn|tổ|khu"))) p.named = true;
      }
      // A name follows, unless the number has already said which one.
      if (!(p.number && s.kind !== "land" && s.kind !== "number") && s.kind !== "number") {
        const limit = s.kind === "area" ? 3 : s.kind === "unit" ? 3 : 4;
        let k = p.j;
        while (k < n) {
          const whole = known.get(k);
          if (whole && whole - s.j <= 7) {
            k = whole;
            if (s.kind !== "land") break;
            continue;
          }
          if (k - s.j >= limit || !name(k) || (starts.has(k) && k > s.j && !t[k].cap) || (k - s.j >= 3 && !t[k].cap)) break;
          k++;
        }
        if (k > p.j) {
          p.j = k;
          p.named = true;
        }
        // "Cách Mạng Tháng 8", "khu B", "tòa HH2B", "Bitexco"
        if ((num(p.j) || letter(p.j)) && !starts.has(p.j) && (p.named || s.kind === "unit" || s.kind === "land") && (t[p.j].glued || s.kind === "street" || letter(p.j))) p.j = count(p.j);
        if (after(line, i, "vincom|landmark|bitexco|aeon|lotte|circle k")) p.named = true;
      }
      // "Số 17 Hàng Bè": the street comes without its kind.
      if (s.kind === "number" && p.number && !starts.has(p.j)) {
        let k = known.get(p.j) ?? p.j;
        if (k === p.j) while (k < n && k - p.j < 4 && name(k) && !starts.has(k)) k++;
        if (known.has(p.j) || k - p.j >= 2) {
          p.j = k;
          p.kind = "bare";
          p.named = true;
        }
      }
      const at = before(line, i, "ở|tại|ngoài|gần|cái|ngay|dưới|trước|sau|cạnh|giữa|cổng|bên|ở trong|ở gần|gần cái");
      if (loose && !p.named && !p.number && !(at || asked === "place")) continue;
      if (loose && !p.named && !p.number && s.kind === "unit") continue;
      if (after(line, i, "đường") && (before(line, i, "huyết|nước|tiểu|uống|hạ|tụt|chút|ít|lấy|ăn|cho|thiếu|băng qua|qua|giữa|trên|lòng") || after(line, i, "đường (?:huyết|thở|ruột|tuột|xá)")) && !(p.named && t[p.j - 1].cap)) continue;
      if (after(line, i, "tầng|lầu") && before(line, i, "từ|rơi|khỏi|nhà|trên")) if (!before(line, i, "nhà")) continue;
      if (after(line, i, "lớp|tầng trệt|tổ|cụm") && !parts.length && !p.number) continue;
      if (after(line, i, "trạm (?:xá|y tế)") && before(line, i, "bác sĩ|y tá|y sĩ") ) continue;
      if (after(line, i, "xóm") && before(line, i, "hàng")) continue;
      if (after(line, i, "tỉnh") && !(p.named && t[p.j - 1].cap)) continue;
      if (after(line, i, "phòng") && before(line, i, "cùng|trong") && !p.number) continue;
      if (after(line, i, "phòng (?:kín|ngủ|khách|tắm)|căn (?:nhà|bệnh)|khu này|lô hàng|cổng (?:nhà|vào)")) continue;
      if (after(line, i, "công ty|trường|bệnh viện|chợ") && before(line, i, "(?:làm|học|đi|nằm|về) (?:ở )?")) if (!before(line, i, "~2 (?:em|tôi|con|đang) (?:ở|làm|học) (?:ở )?")) continue;
      if (after(line, i, "(?:thác|hang|đảo|núi|đèo|bản|đình|miếu|căn|lô|khu|ga|hồ|cầu|chùa) ") && !p.number && !(t[p.j - 1].cap || at)) continue;
      parts.push(p);
      i = p.j - 1;
      continue;
    }
    // "27 Hàng Bún", "65 nguyen trai thanh xuan", "88 Võ Văn Kiệt": a number and a name.
    if (num(i) && (known.has(i + 1) || !after(line, i, "\\d+ (?:tuổi|người|đứa|tháng|giờ|phút|giây|lần|chục|năm|ngày|cái|chiếc|xe|anh|chị|em|mẹ|bà|ông|con|cô|nạn|tiếng|mét|m|kg|độ|viên|đồng|hơi|hôm|bác|chú|bạn|vợ|bé|bên|đằng|nẻo|vỉ|chai|phần|mẹ con|vợ chồng)"))) {
      const j = count(i);
      let k = known.get(j) ?? j;
      while (k < n && k - j < 5 && (name(k) || covered.has(k)) && !(starts.has(k) && k > j + 1)) {
        if (k - j >= 4 && !t[k].cap) break;
        k++;
      }
      const caps = t.slice(j, k).filter((x) => x.cap).length;
      const lead = before(line, i, "ở|địa chỉ|là|tại|nhà|số|đến|nhà số|xịt rồi");
      if (k - j >= 2 && (caps >= 2 || lead || asked === "place" || i === 0 || k === n)) {
        parts.push({ i, j: k, kind: "bare", named: true, number: true });
        i = k - 1;
        continue;
      }
    }
    if (after(line, i, "(?:km|kilomet|cây số|ki lô mét) \\d+")) {
      const j = after(line, i, "km|kilomet") ? i + 1 : after(line, i, "cây số") ? i + 2 : i + 3;
      parts.push({ i, j: count(j), kind: "road", named: true, number: true });
      i = parts[parts.length - 1].j - 1;
      continue;
    }
    // A known name behind another part of the address, or behind "ở".
    if (known.has(i) && (parts[parts.length - 1]?.j === i || before(line, i, "ở|tại|đến|tới|gần|với|và|giao|góc|đối diện|khu|về"))) {
      parts.push({ i, j: known.get(i)!, kind: "area", named: true, number: false });
      i = known.get(i)! - 1;
      continue;
    }
    // A name with capitals right after "ở", "tại" or another part of the address.
    const next = parts[parts.length - 1]?.j === i;
    if (t[i].cap && name(i) && (next || before(line, i, "ở|tại|gần|đối diện|cạnh|với|và|giao"))) {
      let k = i;
      while (k < n && k - i < 5 && t[k].cap && name(k)) k++;
      if (k - i >= 2 || next) {
        parts.push({ i, j: k, kind: "area", named: true, number: false });
        i = k - 1;
      }
    }
  }

  /* Only words: "ở nhà", "ngoài đường". */
  if (!parts.length || parts.every((p) => !p.named && !p.number)) {
    const f = line
      .all(v("(?:ở|tại|đang ở|ngoài|giữa|trên|trong|gần|cạnh) (?:cái |ngoài |trong |giữa |chỗ |một |1 |trên |dưới )*(?:nhà|đường|chợ|trường|công ty|cơ quan|chỗ làm|biển|ruộng|sân|quán|lớp|vỉa hè|công viên|bãi biển|sân bay|bến xe|quốc lộ|cao tốc|nhà tắm|bếp|nhà vệ sinh|phòng trọ|rẫy|vườn|sông|núi|rừng)(?: (?:em|tôi|con|cháu|mình))?|giữa đường"))
      .filter((x) => !(after(line, x.i, "giữa|trong|trên") && inside(line, x.i, x.j, "nhà|biển|sông|sân") && !inside(line, x.i, x.j, "ở")) && !before(line, x.i, "(?:đi làm|đi học|bố|mẹ|chồng|vợ|không ai|có ai)(?: (?:em|con|tôi|cháu|đang|không|có))*"));
    const x = f[0];
    if (x) return found(line, x.i, x.j, false, inside(line, x.i, x.j, "nhà") ? "all" : "name");
    if (!parts.length) {
      if (asked !== "place" || unknown || told || line.has(v("chờ (?:em|tôi|con|cháu|chút|tí)|khoan|đợi (?:em|tôi|chút|tí|xíu)|nhanh lên|đến ngay|cứu"))) return null;
      let i = 0;
      let j = n;
      while (i < j && stop(i) && !t[i].cap) i++;
      while (j > i && stop(j - 1) && !t[j - 1].cap) j--;
      // A strange name may be a place. A sentence about somebody is none.
      if (line.has(v("{kin}|ai|nó|bị|giữ|sao|gì|giùm|giúp|coi|cần|biết|muốn|nghe|nói|thấy|đang|chịu|mệt|đau|máu|người")) && !t.slice(i, j).some((k) => /^\\d+$/.test(k.t))) return null;
      return j > i && j - i <= 8 ? found(line, i, j, false, "all") : null;
    }
  }

  /* Neighbours belong together: "số 8 ngõ 72 phố Tôn Đức Thắng", "ngay chợ An Đông", "với Nguyễn Tri Phương". */
  const wrong = (a: number, b: number) => inside(line, a, b, "không|à|nhầm|không phải|sai|xin lỗi|à không|à nhầm");
  const groups: Part[][] = [];
  for (const p of parts) {
    const g = groups[groups.length - 1];
    const q = g?.[g.length - 1];
    const near =
      q && p.i - q.j <= 4 && !wrong(q.j, p.i) &&
      Array.from({ length: p.i - q.j }, (_, k) => q.j + k).every((k) => t[k].t === "|" || after(line, k, "ở|ngay|chỗ|bên kia|gần|cạnh|đối|diện|kế|sát|bên|trước|sau|cổng|thuộc|và|với|giao|cắt|của|trên|trong|đầu|cuối|góc|chỗ|qua|cách|nhà|khúc|đoạn|mới|cái|khu|hướng|về|đi|tại|vào|đường|dãy|hàng|mặt|tiền|cũ|dưới"));
    if (near) g.push(p);
    else groups.push([p]);
  }
  const score = (g: Part[]) =>
    g.reduce((s, p) => {
      if (p.kind === "bare") return s + 5;
      if (p.kind === "street") return s + (p.named ? 3 : 0) + (p.number ? 2 : 0) + 0.2;
      if (p.kind === "land") return s + (p.named || p.number ? 3 : 0.5);
      if (p.kind === "cross" || p.kind === "road") return s + (p.named ? 3 : 0.3);
      if (p.kind === "area") return s + (p.named ? 1.5 : 0.3);
      return s + (p.kind === "number" ? 2 : p.named ? 0.9 : 0.5);
    }, 0);
  const refused = (g: Part[]) => before(line, g[0].i, "(?:không phải|đâu phải|chứ không phải)(?: (?:ở|số|là))*") || (g[0].kind === "bare" && before(line, g[0].i, "không phải(?: (?:ở|số|là))*"));
  let list = groups;
  if (list.some((g) => !refused(g))) list = list.filter((g) => !refused(g));
  let best = list[0];
  for (const g of list.slice(1)) {
    const between = wrong(best[best.length - 1].j, g[0].i);
    if (between ? score(g) >= 1.5 : score(g) > score(best) + 0.2) best = g;
  }

  let i = best[0].i;
  const j = best[best.length - 1].j;
  // "trước cổng trường", "gần cái chợ" are a part of it, "ở" and "ngay" are not.
  const LEAD = "trước|sau|cạnh|gần|đối diện|kế|sát|bên|bên cạnh|kế bên|giữa|cổng|đầu|cuối|góc|cái|cửa|trước cửa|trước cổng|nhà|dưới chân|trong|ngoài|trong hẻm";
  for (let k = 0; k < 3 && i > 0; k++) {
    const len = [2, 1].find((x) => i - x >= 0 && new RegExp("^ .* $").test(` ${line.words(i - x, i)} `) && before(line, i, LEAD) && v(`^ (?:${LEAD})$`).test(` ${line.words(i - x, i)} `));
    if (!len || (word(i - 1) === "nhà" && best[0].kind !== "bare")) break;
    i -= len;
  }
  const street = best.some((p) => p.kind === "street" && p.named);
  const number = best.some((p) => p.kind === "number" || (p.kind === "street" && p.number));
  const enough =
    best.some((p) => p.kind === "bare") ||
    (number && (street || best.some((p) => p.named && p.kind !== "area"))) ||
    (number && best.length >= 2 && best.some((p) => p.kind === "area" && p.named)) ||
    best.some((p) => p.kind === "land" && p.named) ||
    best.some((p) => p.kind === "cross" && p.named && p.j - p.i > 2) ||
    (best.some((p) => p.kind === "land" && !p.named) && best.some((p) => p.kind === "area" && p.named && !starts.has(p.i))) ||
    (best.some((p) => p.kind === "road" && p.named) && (inside(line, i, j, "km|kilomet|cây số") || best.length >= 2)) ||
    best.some((p) => p.kind === "unit" && p.named && after(line, p.i, "chung cư|toà|tòa")) ||
    (street && best.some((p) => p.kind === "land"));
  return found(line, i, j, enough, enough ? null : street ? "number" : best.some((p) => p.kind === "land") ? "name" : "all");
}

function found(line: Line, i: number, j: number, enough: boolean, lacks: "number" | "name" | "all" | null): PlaceFound {
  const from = line.toks[i].from;
  const to = line.toks[j - 1].to;
  const says = line.raw.slice(from, to).replace(/\s+/g, " ").trim();
  return { value: { says, enough, lacks }, quote: says, from, to };
}
