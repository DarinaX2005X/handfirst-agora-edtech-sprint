import type { ActId, Age, DangerId, FactId, FactValues, ProblemId, Said, Understanding, Who } from "../types";
import { group, last, panic, phoneOf } from "./en";
import { cues, VI_CUES, VI_ILL, type Cue } from "./cues";
import { chairVi, coughVi, grownVi, largeVi, pregnantVi } from "./person";
import { placeVi } from "./place.vi";
import { isCheck, type Line, type Mark } from "./text";
import { after, before, inside, lineVi, strip, v } from "./vi.words";

/* The rules for Vietnamese, in real Vietnamese. How they meet missing and wrong tone marks: vi.words.ts. */

/* ----------------------------------------------------------- who it is about */

const KIN = "{kin}|người ta|hàng xóm|bệnh nhân|nạn nhân";
const FIRST = "tôi|em|con|cháu|mình|tao";

/** The person the word at token i is about. "Em" alone is the caller, "em trai em" and "ông ngoại con" are not. */
function subject(line: Line, i: number): "self" | "other" | null {
  for (let k = i - 1; k >= 0 && k > i - 9; k--) {
    if (line.toks[k].t === "|") return null;
    if (after(line, k, "tôi|em|con|cháu|mình|tao")) {
      if (before(line, k, `(?:${KIN})(?: (?:nội|ngoại|gái|trai|họ|ruột|hàng xóm|cùng phòng|nhà|của|dâu|rể|bạn|lớn|út|cả|nhỏ|xã|cố|đồng nghiệp|học))*`)) return "other";
      if (before(line, k, "hàng xóm|cùng phòng|của|nhà")) return "other";
      if (after(line, k, "(?:em|cháu|con) (?:ấy|nó)|em (?:trai|gái|bé|họ|dâu|rể|nó)|con (?:trai|gái|em|tôi|bé|dâu|rể)|cháu (?:trai|gái|em|tôi|bé|nó)")) return "other";
      if (after(line, k + 1, "(?:{adv} )*(?:thấy|biết|nghe|gọi|kêu|hỏi|lay|nhìn|coi|đếm|sờ|kề|nghĩ|tưởng)")) return null;
      return "self";
    }
    if (after(line, k, KIN)) return "other";
  }
  return null;
}

/* ------------------------------------------------------------------ rules */

type Rule<V> = [string, V, "weak"?];

const AWAKE: Rule<"yes" | "no" | "dazed">[] = [
  ["(?:nói|nói chuyện) (?:sảng|nhảm|lung tung|lộn xộn)|gà gật|lờ đờ|lơ mơ|lừ đừ|ngơ ngác|mê sảng|không biết (?:{adv} )*(?:mình là ai|đang ở đâu|hôm nay|ngày mấy)|nửa tỉnh nửa mê|gọi (?:{adv} |thì |mới )*mở mắt ~4 nhắm", "dazed"],
  ["nằm (?:{adv} )*(?:trơ trơ|trơ ra|đơ ra|như khúc gỗ)|(?:kêu|gọi) (?:{adv} |muốn )*khản cổ", "no"],
  ["bất tỉnh|bất động|hôn mê|mê man|mất ý thức|mất tri giác|mất nhận thức|không có ý thức|lả đi|lịm đi|lịm luôn|lịm rồi|xỉu|ngất", "no"],
  ["{not} (?:{adv} |có |biết |hề )*(?:tỉnh|dậy|cử động|động đậy|nhúc nhích|phản ứng|phản xạ|trả lời|thưa|đáp|lên tiếng|ý thức|nhận ra ai|nhận ra tôi|nhận ra em|nghe gọi|nghe thấy gì|mở mắt)", "no"],
  ["(?:gọi|kêu|lay|hỏi|đánh thức|vỗ|tát|réo|la) ~7 (?:không|chẳng|chả|chưa) (?:{adv} |ai |thấy |có |chịu )*(?:dậy|tỉnh|thưa|trả lời|nói|đáp|nghe|phản ứng|ừ|nhúc nhích|biết|hay|mở|cử động|gì)", "no"],
  ["(?:nằm|ngồi) (?:im|bất động|im re|im ru|im lìm|bẹp|yên|sõng soài|xụi lơ|một đống|đơ|đừ|lịm)", "no"],
  ["mềm oặt|mềm nhũn|im luôn|im re|im ru|không còn biết|không biết gì|không biết trời|như chết|như xác|nhắm nghiền|(?:mắt|hai mắt) (?:{adv} )*nhắm|nhắm (?:{adv} |cả |hai )*mắt(?! (?:rồi )?(?:lại )?mở)", "no", "weak"],
  ["mở mắt (?:ra )?(?:một |1 )?(?:chút|tí|lát|xíu|cái) ~4 (?:lịm|nhắm|ngủ|thiếp)", "dazed"],
  ["lơ mơ|lờ đờ|lừ đừ|lơ ngơ|mê sảng|nửa tỉnh(?: nửa mê)?|nửa mê(?: nửa tỉnh)?|(?:không|chưa|chẳng) (?:{adv} )*tỉnh táo|không được tỉnh|chưa tỉnh hẳn|lẫn lộn|lú lẫn|bị lẫn|không minh mẫn|ngủ gà|buồn ngủ|li bì|lim dim|đờ đẫn|ngơ ngác|mất phương hướng|lúc tỉnh lúc (?:mê|không)|ngáo", "dazed"],
  ["(?:nói|trả lời) (?:{adv} |năng |chuyện )*(?:nhảm|lung tung|lảm nhảm|lộn xộn|linh tinh|xàm|bậy bạ|bậy|tầm bậy|một nẻo|1 nẻo|mê sảng|không đâu vào đâu|không ăn nhập)", "dazed"],
  ["hỏi (?:một đằng|1 đằng|gì cũng|gì) ~4 (?:ừ|ậm ừ|ú ớ|một nẻo|1 nẻo|không biết)|không (?:{adv} )*(?:biết|nhớ) (?:mình )?(?:là ai|ở đâu|đang ở đâu|tên gì)|(?:gọi|hỏi) (?:{adv} |mới )*ừ(?! (?:không|chẳng))|không nhận ra (?:em|tôi|con|ai|vợ|người nhà|mẹ|chồng)", "dazed"],
  ["(?:vẫn |còn |vẫn còn |đang |đã |lại |hồi |giờ )*tỉnh(?! nghệ| nghệ an| lộ| thành| bơ)(?: táo| lại| rồi| dậy| rụi| queo| hẳn| mà| đây)*", "yes"],
  ["(?:nói chuyện|trả lời|nói|kể|bắt chuyện) (?:{adv} |với |lời |chuyện )*được", "yes"],
  ["(?:vẫn|còn|đang|lại|vẫn còn) (?:{adv} )*(?:nói chuyện|nói|trả lời|khóc|la hét|la|rên|rên rỉ|cười|biết|nghe|ngồi dậy|mở mắt|hiểu|than|kêu đau)(?! (?:nhảm|lung tung|lảm nhảm|năng|không|xàm|linh tinh|bậy|một nẻo|ngọng))", "yes"],
  ["khóc (?:{adv} )*(?:thét|to|la|nấc|om|hoài|nhiều|nè|ré|toáng|lóc)|la khóc|gào khóc|gào thét|la lớn|la hét|rên rỉ|kêu đau|than đau|kêu la", "yes"],
  ["mở mắt(?: ra)?(?: nhìn| rồi| được| to| thao láo|$)", "yes"],
  ["nhìn (?:em|tôi|con|cháu|mình)", "yes"],
  ["(?:ngồi dậy|đứng dậy|ngồi|đứng|đi lại) (?:{adv} )*(?:được|nổi)(?: rồi)?", "yes"],
  ["nói (?:{adv} |với em |với tôi )*(?:là|bị|đau|mệt|lạnh|khó|trượt|tê)|{kin} (?:ấy )?nói {kin} (?:{adv} )*(?:không|bị|đau|trượt|khó|mệt|lạnh|tê)", "yes", "weak"],
];

const BREATHING: Rule<FactValues["breathing"]>[] = [
  ["(?:tay|má|gương|tai) ~5 (?:không|chẳng|chưa) (?:{adv} )*(?:thấy|nghe|có) (?:{adv} )*hơi(?! (?:lạ|mệt|khó))", "none"],
  ["(?:hít|lấy hơi|lấy|thở) (?:{adv} |vào |vô |được )*không (?:{adv} )*(?:nổi|được|vào|vô|kịp)|(?:cố|ráng|gắng) (?:{adv} |lấy |lắm |mới )*(?:được )?(?:tí |chút |miếng )?hơi|ngồi dậy mới thở", "hard"],
  ["{not} (?:{adv} |hề |thấy |có |nghe |nghe thấy |thấy có |{kin} |{kin} ấy )*(?:thở|hơi thở|hơi)(?! (?:{adv} )*(?:được|nổi|ra|nói|đều|bình thường|đâu được|kịp))", "none"],
  ["(?:ngưng|ngừng|tắt|hết|đứt|dừng|nín|mất) (?:hẳn |{adv} )*(?:thở|hơi thở)", "none"],
  ["thở (?:{adv} )*(?:không còn|đã ngưng|ngưng|ngừng|tắt|dừng|hết rồi)|(?:hơi thở|thở) (?:{adv} )*(?:không có|chẳng có)", "none"],
  ["(?:ngực|bụng|lồng ngực) (?:{adv} )*{not} (?:{adv} |thấy |có )*(?:phập phồng|nhấp nhô|lên xuống|động đậy|cử động|động|nhúc nhích|nâng|di động|chuyển động)", "none"],
  ["(?:không|chẳng|chả|chưa) thấy (?:{adv} )*(?:ngực|bụng|lồng ngực) (?:{adv} )*(?:phập phồng|nhấp nhô|lên xuống|cử động|động|nhúc nhích|gì)", "none"],
  ["thở (?:{adv} )*{not} (?:{adv} )*(?:nổi|được|ra|vào|kịp)(?! hơi)", "hard"],
  ["{not} (?:{adv} |thể |có )*thở (?:{adv} )*(?:được|nổi|ra|kịp)(?! hơi)", "hard"],
  ["(?:khó|khó khăn|tức|hụt|ngạt|ngộp|nghẹt|mệt|bí) (?:{adv} |khi |để |trong )*(?:thở|hơi)", "hard"],
  ["thở (?:{adv} |rất |mà |một cách )*(?:gấp|dốc|hổn hển|hồng hộc|nhanh|khó|khò khè|khè khè|rít|khọt|phì phò|mệt|nặng nhọc|hào hển|cực|mạnh|bằng miệng|hết hơi|hắt ra|khó khăn|nặng|không kịp|cò cử)", "hard"],
  ["hụt hơi|đói hơi|thiếu hơi|gắng thở|cố thở|thiếu oxy|co kéo", "hard"],
  ["(?:ngáp|hớp|đớp|táp) (?:{adv} )*(?:cá|khí|hơi|không khí|một hơi|1 hơi|từng hơi|một cái|1 cái|từng cái|như cá)|ngáp ngáp|cá mắc cạn", "odd"],
  ["(?:lâu lâu|thỉnh thoảng|thi thoảng|lâu thật lâu|mãi|mãi lâu|vài giây|mấy giây|chục giây|\\d+ giây|từng hồi|hồi lâu|một lúc|1 lúc|một hồi) (?:{adv} |mới |thấy |nghe |cái |có |được )*~3 (?:thở|hơi|hớp|khịt|ngáy|nấc|ngáp)", "odd"],
  ["thở (?:{adv} |rất |mà |một cách )*(?:ngáy|chậm|yếu|nhẹ|ngắt quãng|đứt quãng|nấc|thoi thóp|không đều|không bình thường|lạ|lạ lắm|kỳ|kỳ cục|như ngáy|rột rột|phì phèo|ngáp|khò khò|ọt ọt|lơi|leo lét|ọc ọc|nông|từng chút|thưa)", "odd"],
  ["thoi thóp|khò khò|rột rột|ọc ọc|òng ọc|khục khục|khùng khục|khẹc khẹc|(?:tiếng )?ngáy", "odd"],
  ["(?:hơi thở|thở|nhịp thở) (?:{adv} )*(?:không|chẳng|chả) (?:{adv} )*(?:đều|bình thường|ổn)", "odd"],
  ["{not} (?:{adv} |thấy |có |{kin} |{kin} ấy )*thở (?:{adv} )*(?:đều|bình thường|ổn|đều đặn)(?: (?:lại|được|rồi|nữa))*", "odd"],
  ["(?:hơi|hơi thở) (?:{adv} )*(?:yếu|nhẹ|yếu xìu|thưa|mỏng)|yếu xìu|(?:đúng |có |chỉ )+(?:một|1) hơi", "odd"],
  ["thở (?:{adv} |rất )*(?:bình thường|đều|ổn|tốt|êm|ổn định|nhẹ nhàng|đều đặn|đàng hoàng|ngon)(?! không(?: [|]|$))(?: (?:lại|rồi|nè|mà|đó|á))*", "normal"],
  ["thở (?:lại )?(?:được )?(?:bth|bt|ok)", "normal"],
  ["(?:còn|vẫn|đang|có|vẫn còn|vẫn đang|lại|đã|bắt đầu|tự) (?:{adv} |thấy )*thở", "yes"],
  ["thở (?:{adv} )*(?:lại|rồi|nè|mà|được)", "yes", "weak"],
  ["(?:ngực|bụng|lồng ngực) (?:{adv} |thấy )*(?:phập phồng|nhấp nhô|lên xuống|nhúc nhích)", "yes"],
  ["(?:thấy|nghe|cảm thấy|có|còn) (?:{adv} )*hơi(?: (?:thở|ra|ấm|ở))?", "yes", "weak"],
];

const BLEEDING: Rule<"none" | "some" | "heavy">[] = [
  ["{not} (?:{adv} |thấy |hề |phải |chút |giọt |tí |miếng |cái |bị )*(?:chảy máu|ra máu|máu|mất máu|xuất huyết)", "none"],
  ["(?:máu|chảy máu) (?:{adv} )*(?:ngưng|ngừng|cầm|hết|không còn|không chảy|đâu)(?! không)", "none"],
  ["cầm (?:{adv} )*(?:máu )?(?:{adv} )*(?:được )?rồi|cầm được máu", "none"],
  ["máu (?:{adv} |ra |chảy |ở |từ |{body} |đỏ |me |cứ |vết thương |đỉnh |không )*(?:{lot})", "heavy"],
  ["(?:chảy|cháy|chạy|chày|ra|mất|đổ|xuất|phun|trào|tuôn|rút|me|thấm) (?:{adv} )*máu (?:{adv} |{body} |ở |từ |me |ra |cho |vết thương )*(?:{lot})", "heavy"],
  ["(?:{lot}|đầy|nguyên|toàn|một vũng|cả vũng|vũng|ướt đẫm|đẫm) (?:{adv} |toàn |cả |áo |sàn |nhà |những )*máu", "heavy"],
  ["máu (?:{adv} )*(?:không|chưa|cứ) (?:{adv} |chịu )*(?:cầm|ngưng|ngừng|dừng|hết|chảy|phun|tuôn)|cầm (?:máu )?(?:{adv} )*không (?:được|nổi)|không cầm (?:máu )?(?:được|nổi)(?: máu)?|thấm (?:{adv} |ra |hết )*(?:hoài|mãi|ướt|khăn|qua)|bể máu|máu me(?! {not})", "heavy"],
  ["(?:chảy|cháy|chạy|chày|ra|rỉ|rịn|xuất|tứa|tươm|chút|chút xíu|ít|vài giọt|vết) (?:{adv} )*máu", "some"],
  ["máu (?:{adv} |từ |ở |{body} )*(?:chảy|ra|rỉ|rịn|nhỏ|tươi|chảy ra)", "some"],
  ["máu", "some", "weak"],
];

const PROBLEM: Rule<ProblemId>[] = [
  ["chuyển dạ|trở dạ|đau đẻ|(?:sắp|đang|chuẩn bị|gần) (?:{adv} )*(?:sinh|sanh|đẻ)(?! (?:viên|nhật|hoạt|sống|sản))|(?:vỡ|bể) (?:nước )?ối|(?:sinh|sanh|đẻ) (?:rớt|rơi)|(?:thấy|sờ thấy) (?:{adv} |cái )*(?:đầu|tóc) (?:em )?bé|đầu (?:em )?bé (?:{adv} )*(?:ra|ló|thò|lòi)|em bé (?:{adv} )*(?:sắp|đang) (?:{adv} )*ra", "birth"],
  ["(?:hóc|mắc|nghẹn|kẹt|sặc) (?:{adv} |phải |cục |cái |miếng |trái |viên |hạt |hột |xương |đồ |đồ ăn |trong |ở |ngay |vào )*(?:xương|hạt|hột|kẹo|thịt|cơm|cổ|họng|đồ ăn|dị vật|nhãn|thạch|trái cây|đậu|đồng xu|miếng|bánh|dưa|nho|chôm chôm|cục|viên|cá|rau|bi|bún|cháo|sữa|táo|đồ chơi)", "choking"],
  ["bị (?:{adv} )*(?:sặc|hóc|nghẹn|mắc nghẹn|mắc xương)(?! (?:nước|khói))|dị vật đường thở|ôm (?:lấy )?cổ (?:{adv} )*không (?:nói|thở)", "choking"],
  ["máu", "bleeding", "weak"],
  ["đột quỵ|đột quị|tai biến|nhồi máu não|xuất huyết não|xuất huyết não|trúng gió méo", "stroke"],
  ["(?:mặt|miệng|môi|mép) (?:{adv} |tự nhiên )*(?:méo|xệ|lệch|xéo|xẹo|kéo|móp|tê|sụp|chảy xệ)|méo (?:miệng|mặt|xệch)|(?:mặt|miệng) ~2 (?:một|1) bên", "stroke"],
  ["(?:tay|chân|nửa người|người|một bên|1 bên|tay chân) (?:{adv} |phải |trái |bên |một |1 |mình |người )*(?:yếu(?! xìu)|liệt|tê|tê liệt|không nhấc|không cử động|không giơ|không nâng|không cầm|không nhúc nhích|xụi|xụi lơ|không có lực|cứng đờ|không dơ|buông thõng)", "stroke"],
  ["liệt (?:nửa người|một bên|1 bên)|(?:nói|giọng|lưỡi) (?:{adv} )*(?:ngọng|líu|dính|ú ớ|không ra tiếng|không rõ|không thành tiếng|không ra lời|không được rõ|lắp bắp|đớ|đớ lưỡi|cứng)", "stroke"],
  ["co giật|co dật|lên cơn giật|động kinh|kinh giật|giật kinh|co quắp|co cứng|làm kinh|(?:tay chân|người) (?:{adv} )*giật|giật (?:{adv} )*(?:tay chân|đùng đùng|liên tục|nảy người|mạnh)|sùi bọt mép", "seizure"],
  ["(?:bị |đổ |dội |cháu |đang |con )*(?:bỏng|phỏng)(?! (?:đoán|vấn))", "burn"],
  ["(?:nước sôi|dầu sôi|dầu nóng|chảo nóng|canh nóng|nước nóng|nồi canh|nồi nước|cháo nóng) (?:{adv} )*(?:đổ|văng|tạt|dội|vào|lên|trúng|bắn|ụp)", "burn"],
  ["đau (?:{adv} |ở |vùng |thắt |tức |nhói |lồng )*ngực|(?:tức|thắt|nặng|nhói|ép|bóp|đè|siết) (?:{adv} |ở |vùng |lồng )*ngực|ngực (?:{adv} )*(?:đau|tức|thắt|nặng|nhói|bị đè)|nhồi máu cơ tim|nhồi máu(?! não)|(?:đau|bệnh|cơn đau|lên cơn|nhồi|trụy|suy) tim|đứng tim", "chest-pain"],
  ["(?:lên cơn |bị |bệnh |cơn )*(?:suyễn|hen suyễn|hen phế quản|hen)(?! (?:gì|hò|gặp|chi))|xịt (?:suyễn|hen)|khó thở|ngạt thở|nghẹt thở|tắc nghẽn phổi|copd", "breathing-trouble"],
  ["dị ứng|sốc phản vệ|phản vệ|nổi (?:{adv} )*(?:mề đay|mẩn|mẩn đỏ|ngứa)|ong (?:{adv} )*(?:chích|đốt|châm|vò vẽ)|sưng (?:{adv} |hết |vù )*(?:mặt|môi|mắt|cổ họng)", "allergy"],
  ["(?:đuối|chết đuối|ngạt|sặc|chìm|chết) (?:ở |dưới |trong |xuống )?(?:nước|đuối|sông|biển|hồ|ao)|chết đuối|vớt (?:{adv} |từ |nó )*(?:lên|được|ở|dưới)|(?:ngã|rơi|rớt|lọt|nhảy) (?:{adv} |xuống |vào )*(?:sông|hồ|hồ bơi|ao|kênh|biển|mương|giếng|cống)|chìm (?:xuống|nghỉm)", "drowning"],
  ["(?:bị )?(?:điện|điện cao thế|điện cao áp) (?:{adv} )*(?:giật|hút|phóng|chạm)|giật điện|bị (?:{adv} )*giật (?:{adv} )*(?:văng|ngã|bắn|cháy|dính|bất tỉnh)|dính (?:vào )?(?:dây )?điện|chạm (?:vào )?(?:dây )?điện", "electricity"],
  ["(?:tông|đụng|đâm|quẹt|cán|húc|va|va quẹt|va chạm|đè|ủi|lao|cuốn|quệt|hất|kéo lê) (?:{adv} |trúng |phải |vào |nhau |lên |trực diện |thẳng |rồi )*(?:xe|người|nhau|ô tô|cột|dải phân cách|em|tôi|mẹ|ông|bà|ba|hai|liên hoàn|cột điện|gốc cây|con|bé|chú|cô)", "traffic"],
  ["bị (?:{adv} )*(?:tông|xe)|(?:xe|xe máy|xe tải|ô tô|xe hơi|xe khách|container|xe buýt|xe container|taxi|tàu|tàu hoả|tàu hỏa|xe ben|xe ôm|xe điện) (?:{adv} |một |khách |máy |tải |buýt |container |từ đâu |hơi |con |ben )*(?:tông|đụng|đâm|quẹt|quệt|cán|húc|va|đè|lật|đổ|chạm|ủi|lao|ngã|trượt|té|mất lái|tông nhau)", "traffic"],
  ["tai nạn (?:{adv} )*(?:giao thông|xe|ô tô|xe máy|liên hoàn|trên đường)|đụng xe|tông xe|(?:ngã|té) xe|lật xe|xe lật|tai nạn ~5 (?:xe|đường|quốc lộ|cao tốc)", "traffic"],
  ["(?:ngã|té|trượt chân|trượt|rơi|rớt|vấp|bổ ngửa|bổ|lộn cổ|trật chân)(?: (?:{adv} |từ |xuống |khỏi |ngửa |sấp |lộn |cầu thang|giàn giáo|mái|cây|tầng|lầu|nhà tắm|sân|đau|trong|ở|giường|nóc|thang|đất|nhà|máy|ngựa|ban công|lan can|than|bậc|nền|sàn|hố|võng|ghế|gác|cửa sổ))*(?! (?:ba|tư|sáu|bảy|năm|\\d))", "fall"],
  ["(?:gục|đổ gục|ngã gục|gục ngã|gục xuống|ngã quỵ|khuỵu|khuỵu xuống|ngã lăn ra|ngã lăn|lăn ra|đổ rạp|đổ sập|xỉu|ngất xỉu|ngất|đột tử|lả đi|(?<!đột )quỵ|quỵ xuống|lăn đùng|ngã lăn đùng|ngã vật|ngã khuỵu|đổ người)", "collapse"],
  ["(?:gãy|nát|dập|vỡ|đứt|đứt lìa|trẹo|trật|bong gân|lòi|giập|bể) (?:{adv} |cả |mất |kín |hở |nát |xuống |đôi |phải |trái )*(?:{body}|xương|sọ|khớp)", "injury"],
  ["(?:{body}|xương) (?:{adv} |phải |trái |bên |cũng |bị )*(?:gãy|nát|dập|vỡ|đứt|đứt lìa|lòi|trẹo|trật|sưng vù|biến dạng|lủng|thủng|giập|bể)", "injury"],
  ["(?:đập|va|trúng|đụng|u|nứt|bể|chấn thương|vỡ|toác|toạc|rách|cụng|cộc|bị thương|đánh|đập vào) (?:{adv} |vào |phải |xuống |ở |cả )*(?:đầu|mặt|trán|gáy|cổ)(?! (?:ngực|bụng|tim))|đầu (?:{adv} )*(?:đập|va|bể|vỡ|toác|toạc|rách|trúng|sưng|chấn thương)", "injury"],
  ["(?:cứa|cưa|đâm|chém|cắt|thái|xiên|đạp|dẫm|giẫm|kẹp|cuốn) (?:{adv} |vào |trúng |phải |một |nhát |cho |nhau |trong )*(?:{body}|dao|kính|thủy tinh|đinh|miểng)|đứt (?:{adv} )*(?:tay|chân|gân|ngón)|(?:dao|kính|cưa|mảnh chai|miểng|máy cưa|máy cắt|cửa|thủy tinh) (?:{adv} )*(?:cứa|đâm|cắt|chém|trúng|kẹp)|bị (?:{adv} )*(?:đâm|chém|bắn|đánh|chém trúng|thương)(?! (?:răng|thức|xe))", "injury"],
  ["lấy (?:cây|gậy|chai bia|chai|ghế|đá|gạch|búa|dao) ~3 (?:đập|đánh|đâm|chém|phang|vào đầu)|vết thương|chấn thương|bị thương", "injury"],
  ["ngộ độc|trúng độc|uống (?:{adv} |nhầm |phải |cả |làm |mấy |một |nhiều |chai |vỉ |lọ |hết |đống |nắm |quá nhiều |\\d+ |viên )*(?:thuốc|hoá chất|hóa chất|axit|xăng|tẩy|nước tẩy|javen|dầu hoả|dầu hỏa|nước rửa|nước lau|nước lau nhà|nước giặt|nước xả|thuốc tẩy)(?! (?:rồi mà|đâu|huyết áp|đều))|(?:uống )?thuốc (?:trừ sâu|sâu|chuột|diệt cỏ|ngủ|rầy|cỏ|tẩy)|quá liều|sốc thuốc|phê thuốc|(?:khí|hơi) (?:{adv} )*(?:gas|ga|than|độc)|ngạt (?:khí|khói)|nuốt (?:{adv} |nhầm |phải |một |cục )*(?:thuốc|pin|hoá chất|hóa chất)|ăn (?:nhầm|phải) (?:nấm|lá|cá nóc)|nấm độc|cá nóc", "poison"],
  ["(?:hạ|tụt|xuống|giảm|thiếu) (?:đường|đường huyết)|đường huyết (?:{adv} )*(?:hạ|thấp|tụt|xuống)|tiểu đường|đái tháo đường|(?:chích|tiêm) insulin", "low-sugar"],
  ["say (?:nắng|nóng)|sốc nhiệt|trúng nắng|cảm nắng", "heat"],
  ["đau (?:{adv} |quặn )*(?:bụng|dạ dày|ruột thừa|lưng|bao tử)|(?:đau|nhức) đầu|sốt(?! (?:tim|ruột|điện))|tiêu chảy|đi ngoài|nôn (?:mửa|ói)|ói mửa|chóng mặt|hoa mắt|(?:cao|tụt|tăng|lên|hạ) huyết áp|mệt lả|xây xẩm|choáng|bị (?:ốm|cảm(?! ơn)|cúm|bệnh)|trúng gió|ngộ độc thực phẩm", "unwell"],
];

const DANGER: Rule<DangerId>[] = [
  ["(?:người|đứa|bé|con|thằng|nó|anh|chị|ông|bà|cháu|em) ~5 (?:chìm|đuối nước|vùng vẫy|chới với|trôi|bị cuốn) ~3 (?:dưới|ngoài|trong|giữa) (?:nước|sông|biển|hồ|ao|kênh|rạch|suối)|(?:đang|sắp) (?:chìm|đuối)", "water"],
  ["(?:xe|xe khác|xe cộ|ô tô|xe tải) (?:{adv} |cứ |vẫn |khác )*(?:phóng|chạy|vút) (?:{adv} )*(?:vù vù|ào ào|vèo vèo|qua|sát|ầm ầm)", "traffic"],
  ["điện (?:{adv} )*(?:chưa (?:{adv} |có )*(?:cúp|cắt|ngắt|tắt)|vẫn còn|còn chạy)|(?:chưa|không) (?:{adv} |ai |có )*(?:cúp|cắt|ngắt|tắt) (?:{adv} )*(?:điện|cầu dao)", "electricity"],
  ["(?:khí than|khói than|mùi (?:gas|ga|xăng|khí)|khí gas) (?:{adv} |còn )*(?:nồng nặc|nồng|nhiều|đầy)", "gas"],
  ["(?:đá|đất|gạch|cây) (?:{adv} |cứ )*(?:lăn|sạt|lở|đổ|rớt|rơi) (?:{adv} |từ |trên |núi )*(?:xuống|vào|trúng)(?: (?:đường|tụi|người|nhà|đây))? ?(?:{adv} |hoài|liên tục)", "falling"],
  ["(?:xe|xe cộ|ô tô|xe tải|xe máy|xe hơi|container) (?:{adv} |cả |máy |tải |lớn |khách |cộ |to |người )*(?:chạy|phóng|lướt|vụt|qua lại|lao|né|băng băng|ào ào|ầm ầm|vun vút|vèo vèo|đông|nườm nượp|tránh)", "traffic"],
  ["giữa (?:lòng |mặt )?(?:đường|lộ|cao tốc|quốc lộ|ngã tư|xa lộ)|(?:nằm )?dưới lòng đường", "traffic"],
  ["(?:nhà|bếp|phòng|chợ|quán|chung cư|xưởng|dãy|kho|rèm|xe|bình|lửa|đang|bị|còn|phát) (?:{adv} |bên cạnh |tầng \\d+ )*cháy(?! (?:máu|nắng|túi))|cháy (?:{adv} )*(?:nhà|lớn|to|dữ|rừng|xe|bếp|quá trời|lan|phòng|chợ)|hoả hoạn|hỏa hoạn|bốc cháy|^ cháy", "fire"],
  ["(?:có|đầy|nhiều|toàn|còn|bốc|cả) (?:{adv} )*(?:lửa|khói)|(?:lửa|khói) (?:{adv} |đen |khói )*(?:bay|bốc|cháy|um|mù mịt|ngùn ngụt|nghi ngút|đầy|đen|dày đặc|lan|nhiều|quá trời|lớn)", "fire"],
  ["(?:dây|dây điện|dây cáp) (?:{adv} |điện )*(?:đứt|nằm|rơi|rớt|chạm|hở|lòng thòng|xẹt|dưới|vướng|treo|toé|toe|tòe|lủng lẳng|còn)|(?:rò|hở|chạm|chập|xẹt) điện|điện (?:{adv} )*(?:rò|xẹt|chưa (?:tắt|cắt|ngắt)|còn vào)|{not} (?:ai |{adv} )*(?:tắt|cắt|ngắt|cúp) (?:{adv} )*(?:cầu dao|điện)|xẹt lửa|toé lửa|toé điện|(?:vẫn còn|còn|đang) dính (?:vào )?(?:dây điện|ổ điện|điện)", "electricity"],
  ["(?:nước|lũ|nước lũ|nước sông|triều) (?:{adv} |lũ |lụt |sông )*(?:dâng|lên|ngập|cuốn|chảy xiết|tràn|cao|xiết)(?! không)|(?:ngập|lụt) (?:{adv} )*(?:nước|lụt|đến|tới|hết|sâu|nhà)|lũ quét|lũ lụt", "water"],
  ["(?:mùi|rò|xì|ngửi thấy|khí|nghe mùi) (?:{adv} |mùi |rỉ |bình |hôi |khí )*(?:gas|ga|xăng)(?! (?:lớn|đình))|(?:gas|ga) (?:{adv} |mùi )*(?:nồng nặc|xì|rò|nồng|nặc)|(?:đổ|tràn|chảy) (?:{adv} )*xăng|xăng (?:{adv} )*(?:đổ|tràn|chảy|lênh láng)", "gas"],
  ["(?:cầm|có|vác|lăm lăm|mang|xách|thủ) (?:{adv} |cây |theo |một )*(?:dao|súng|mã tấu|hung khí|gậy|rựa|kiếm|dao phay)|(?:đánh|chém|doạ|dọa|đe doạ|đòi) (?:{adv} )*(?:nhau|giết|đánh|chém)(?! rồi)|ẩu đả|cướp|(?:còn|đang) (?:{adv} )*(?:hung hãn|hung dữ|đánh nhau|đánh|chửi bới|hung hăng|hành hung|đập phá|quậy)|đập phá|quậy phá|la hét ngoài|nổi điên", "violence"],
  ["(?:sắp|có thể|coi chừng|muốn|đang|còn) (?:{adv} )*(?:sập|đổ|rơi|rớt|lở)(?! (?:máu|nước|ngã))|(?:gạch|đá|ngói|kính|sắt|thanh sắt|mái tôn|tôn|trần|cây|cột điện|biển quảng cáo|giàn giáo|tường|nhà|bê tông) (?:{adv} |trên |mấy |nó )*(?:rơi|rớt|lung lay|nứt|nghiêng|sắp đổ|sắp rơi|lở|đổ|sập)|sạt lở|lung lay", "falling"],
];
const SAFE = "an toàn|{not} (?:{adv} |có |thấy |gì |cái |chỗ nào )*(?:nguy hiểm|chuyện gì|gì|nguy|sao|vấn đề|chi)(?: (?:hết|nữa|cả|đâu|nguy hiểm|trơn))*|ổn rồi|{not} (?:còn )?(?:lửa|khói|cháy|mùi gas)|(?:tắt|dập) (?:{adv} |lửa |điện )*(?:hết|xong|rồi)";
const OFF = "(?:tắt|cắt|ngắt|rút|khoá|khóa|đóng|gạt) (?:{adv} )*(?:điện|cầu dao|công tơ|van gas|gas|bình gas|nguồn|phích|cầu chì|van)";

function marks<V>(line: Line, list: Rule<V>[]): Mark<V>[] {
  const out: Mark<V>[] = [];
  for (const [s, value, weak] of list) for (const f of line.all(v(s))) out.push({ value, i: f.i, j: f.j, strong: !weak });
  return out.sort((a, b) => a.j - b.j || a.i - b.i);
}
function outer<V>(list: Mark<V>[]): Mark<V>[] {
  return list.filter((a) => !list.some((b) => b !== a && b.i <= a.i && b.j >= a.j && (b.j - b.i > a.j - a.i || (b.strong && !a.strong))));
}

/** "Không phải đột quỵ", "suýt": what is denied is no cue. */
const DENIED = "(?:không phải|không bị|không|chưa|đâu phải|suýt|sợ|như|giống như|chứ không phải)(?: (?:là|bị|có|do|tại|{kin}))*(?: [^ |]+)?$";
/** What one problem explains, another one does not need to. */
function allowed(p: ProblemId, seen: Map<ProblemId, unknown>, has: (s: string) => boolean): boolean {
  const any = (...list: ProblemId[]) => list.some((x) => seen.has(x));
  switch (p) {
    case "collapse": return !any("fall", "traffic", "choking", "drowning", "electricity", "seizure", "poison", "injury") && !has("cầu thang|mái nhà|giàn giáo|từ trên");
    case "stroke": return !any("electricity", "traffic", "fall", "injury", "burn", "allergy", "heat", "seizure", "low-sugar");
    case "seizure": return (!any("electricity", "stroke", "low-sugar", "choking") && !has("điện|ổ cắm|tủ lạnh|nước nóng|lạnh quá|rét")) || has("co giật|động kinh|kinh phong");
    case "choking": return !any("drowning", "allergy", "stroke", "chest-pain") || has("hóc|nghẹn|mắc ngang|chặn ngang");
    case "injury": return !any("choking", "burn", "electricity", "traffic") || has("gãy|lòi|đứt|rách|bể|dập|nát");
    case "burn": return !any("heat", "allergy", "electricity") || has("bỏng|phỏng");
    case "breathing-trouble": return !any("choking", "drowning", "poison");
    case "allergy": return !any("poison", "choking", "burn");
    case "poison": return !any("allergy", "low-sugar", "burn");
    case "heat": return !any("burn", "seizure", "traffic", "injury", "electricity", "allergy");
    case "chest-pain": return !any("injury", "burn", "traffic", "fall", "electricity", "choking");
    case "drowning": return !any("burn", "low-sugar", "traffic", "poison") && !has("nước (?:ngọt|đường|mắm|sôi|nóng|tẩy|rửa)");
    case "fall": return !any("traffic", "drowning", "electricity", "burn", "seizure", "stroke", "choking");
    case "low-sugar": return !any("traffic", "fall", "injury");
    case "electricity": return !any("traffic");
    case "traffic": return (!any("burn", "heat", "injury", "electricity") && !has("xe lăn|xe đẩy|xe nôi")) || has("tông|đụng|cán|lật xe|xe lật");
    default: return true;
  }
}

const UNSURE = "(?:em|tôi|con|cháu|tui|mình) chịu(?! (?:khó|trách|đau|không nổi))|ai (?:mà )?biết(?: đâu| được)?|sao (?:tôi|em|con|cháu|tui) biết|(?:nhìn|coi|xem|thấy) (?:{adv} )*không (?:{adv} )*(?:ra|rõ)|không (?:{adv} )*(?:nhìn|coi) (?:{adv} )*(?:ra|rõ|được)|người lạ mà|{not} (?:{adv} |thể |có |phải )*(?:biết|rõ|chắc|nhớ|xác định|thấy rõ|để ý|coi|kiểm tra|dám chắc|thuộc)(?: được)?(?! (?:gì hết|trời|ai))|chịu(?= $)|(?:em|tôi|con|cháu) không (?:thấy|nhìn) (?:gì|được|rõ)|(?:tối|xa) (?:{adv} )*không (?:{adv} )*(?:thấy|nhìn)";
const TURN = "lại|rồi|giờ|nhầm|khoan|à|bây giờ|nhưng|mà";

export function understandVi(said: Said): Understanding {
  const asked = isCheck(said.asked) ? null : (said.asked ?? null);
  const line = lineVi(said.text, asked);
  const n = line.toks.length;
  const out: Understanding = { facts: {}, unknown: [], acts: [], who: null, body: { pregnant: null, large: null, wheelchair: null, cough: null }, self: null, panic: 0 };
  if (!n) return out;
  out.body = { pregnant: pregnantVi(line, said.asked === "pregnant"), large: largeVi(line), wheelchair: chairVi(line), cough: coughVi(line) };
  const acts = new Set<ActId>();
  const has = (s: string) => line.has(v(s));
  const quote = (m: { i: number; j: number }) => line.quote(m.i, m.j);

  const who = whoVi(line);
  out.who = who?.value ?? null;
  // "Tôi bị đau ngực" is about the caller, "con trai tôi bị đau ngực" is not.
  const ILL_NOW = `(?:${FIRST}) (?:{adv} |sống một mình )*(?:đau|khó thở|ngã|bị|gãy|đứt|chảy máu|choáng|tức|mệt|chóng mặt|vẫn tỉnh|trượt|không thở được|thở không|lên cơn|hạ đường|tụt đường|say nắng|phỏng|bỏng|sốt|ói|nôn|(?:lỡ |đã |mới )*uống ~3 (?:thuốc|vỉ|axit|thuốc sâu|thuốc chuột))`;
  const own = line.toks.some((_, i) => after(line, i, ILL_NOW) && !after(line, i, "(?:em|con|cháu) (?:trai|gái|bé|họ|dâu|rể)") && subject(line, i + 1) === "self" && !(who && who.i === i)) && !has("tôi (?:{adv} )*(?:bị|sợ) (?:run|hoảng|rối|sợ)");
  // "Có em bị co giật": a pupil, and not the one who calls, who says "em" of himself as well.
  const pupil = has("(?:có|1|một|thấy|mấy|cho|cứu) (?:em|cháu|con|bạn)(?: (?:học sinh|sinh viên|nhỏ|trai|gái|này|kia))? (?:{adv} )*(?:bị|té|ngã|ngất|xỉu|co giật|nằm|đang)") && !has("(?:tôi|tui|mình) (?:{adv} )*(?:bị|đau|té|ngã)");
  out.self = own && !pupil ? true : who || pupil ? false : null;
  if (said.self !== undefined && said.self !== null && out.self === null) out.self = said.self;
  const patientSelf = out.self === true;
  const about = <V,>(list: Mark<V>[]) => list.filter((m) => patientSelf || pupil || subject(line, m.i) !== "self" || !(who || asked || said.self === false));

  /* What the caller does not know. */
  const unsure = line.all(v(UNSURE));
  const inDoubt = (m: { i: number }) => unsure.some((u) => u.j <= m.i && m.i - u.j <= 4 && !line.words(u.j, m.i).includes("|") && !inside(line, u.j, m.i, "rồi|thì|mà|nhưng|chỉ"));
  const place = "địa chỉ|chỗ nào|ở đâu|đường nào|số nhà|đây là đâu|chỗ này|khúc nào|đường gì";
  for (const u of unsure) {
    const end = Math.min(n, u.j + 7);
    const more = (s: string) => inside(line, u.j - 1, end, s);
    if (!asked && before(line, u.i, KIN) && !before(line, u.i, FIRST)) continue;
    let fact: FactId | null = null;
    if (more("mấy người|bao nhiêu người|mấy ai|bao nhiêu nạn nhân")) fact = "people";
    else if (more("bao nhiêu tuổi|mấy tuổi|tuổi")) fact = "age";
    else if (more("thở")) fact = "breathing";
    else if (more(place)) fact = "place";
    else if (more("máu")) fact = "bleeding";
    else if (more("bị sao|bị gì|chuyện gì|sao nữa|tại sao|vì sao")) fact = "happened";
    else if (more("(?:có |còn )?tỉnh (?:không|hay)")) fact = "awake";
    else if (more("số điện thoại|số máy|số của|số")) fact = "phone";
    else if (asked) fact = asked;
    if (fact) {
      acts.add("dont-know");
      if (!out.unknown.includes(fact)) out.unknown.push(fact);
    }
  }

  /* Short answers: "có", "còn", "vẫn còn", "dạ hông", "chưa", "hết rồi". */
  const polite = "^ (?:(?:dạ|vâng|ừ|à|ạ|thưa|alo|chị ơi|anh ơi|cô ơi|chú ơi|trời ơi) )*";
  const NEVER = "biết|rõ|chắc|nhớ|phải|nghe|hiểu|thở|tỉnh|chảy|thấy|dậy|làm|ai";
  const yes = has(`${polite}(?:có|còn|vẫn còn|vẫn có|vẫn|đúng|đúng rồi|phải|có chứ|phải rồi|có có)(?! (?:này|kia|gái|trai|tôi|em|bé|không|lẽ|ai|gì|người|chú|anh|ông|bà|chị|cái|một|mỗi|mình|\\d|bác|lần|điện|bị|thằng|con|nói|khóc|trả lời|nằm|rên))`) || (has(`${polite}(?:có|còn)`) && !!asked && n > 1 && !has(`${polite}(?:có|còn) (?:lẽ|người|ai|gì|này|kia|không|một|mỗi|mình|\\d)`) && asked !== "people" && asked !== "age");
  const no = (has(`${polite}(?:không|chưa|hết rồi|không có|không còn|làm gì có|đâu có|chẳng)(?! (?:${NEVER}))`) && !has(`${polite}hết rồi [^ ]+ (?:sức|pin)`)) || has(`${polite}(?:không|chưa) (?:thấy|có|còn) (?:gì|ai|chút|miếng)`);
  if (asked && !["place", "happened", "people", "age", "phone"].includes(asked)) {
    if (yes && !no) acts.add("yes");
    if (no) acts.add("no");
  }

  /* Awake. */
  const turned = v(TURN);
  const awake = outer(marks(line, AWAKE)).filter((m) => {
    // "Ngực không nhúc nhích" tells of the breath.
    if (inside(line, m.i, m.j, "nhúc nhích|cử động|động đậy") && before(line, m.i, "ngực|bụng|lồng ngực|tay|chân|người bên trái|người bên phải")) return false;
    if (inDoubt(m) && !after(line, m.i, "không|chưa|chẳng|chả")) return false;
    if (after(line, m.i, "ngất|ngắt") && before(line, m.i, "tím|lạnh|xanh|mệt|cao|suýt")) return false;
    if (after(line, m.i, "xỉu") && before(line, m.i, "mệt|muốn|suýt|chút|mệt muốn")) return false;
    if (m.value === "no" && after(line, m.i, "xỉu|ngất|lịm") && before(line, m.i, "sắp|muốn|suýt|gần")) return false;
    // "Bất tỉnh rồi" is the opposite of "tỉnh rồi".
    if (inside(line, m.i, m.j, "tỉnh") && m.value === "yes" && before(line, m.i, "bất|gia|các|ngoại|công an|ở|bệnh viện|(?:không|chưa|chẳng|hết|mất)(?: (?:{adv}|có|được))*")) return false;
    if (m.value === "yes" && before(line, m.i, "(?:hồi nãy|lúc nãy|lúc đầu|lúc trước|ban nãy|nãy|mới|hồi sáng)(?: (?:{adv}|{kin}))*") && !after(line, m.i, "tỉnh")) return false;
    if (m.value === "yes" && before(line, m.i, "không|chưa|chẳng|đang|người đang") && after(line, m.i, "nói")) return false;
    if (m.value !== "no" && !patientSelf && subject(line, m.i) === "self" && !after(line, m.i, "nói chuyện|nhìn|mở|không")) return false;
    return true;
  });
  let awakeNow = last(line, awake, "dazed", turned);
  /* Breathing. */
  // "Không, thở đều" is not "không thở đều": the comma stays between the two words.
  const comma = (i: number) => !!line.toks[i + 1] && line.toks[i + 1].from > line.toks[i].to + 1;
  const breath = about(outer(marks(line, BREATHING).filter((m) => m.value !== "odd" || line.toks[m.i].t !== "không" || !comma(m.i)))).filter((m) => {
    if (inDoubt(m)) return false;
    if (inside(line, m.i, m.j, "ngáy") && after(line, m.i, "ngày")) return false;
    if (before(line, m.i, "máy|giúp|cách|bằng|mặt nạ|ống") && m.value === "yes") return false;
    if (after(line, m.i, "thở không ra hơi|thở hết nổi") && !who) return false;
    return true;
  });
  let breathNow = last(line, breath, "odd", v("lại|giờ|nhầm|khoan|bây giờ"));
  const odd = breath.filter((m) => m.value === "odd").pop();
  if (odd && breathNow?.value === "yes" && !(breathNow.i > odd.j && has("lại|giờ"))) breathNow = odd;
  /* Bleeding. */
  const blood = outer(marks(line, BLEEDING)).filter((m) => {
    if (inDoubt(m) || before(line, m.i, "hiến|nhóm|loại|xét nghiệm|mỡ|đường|nhồi|đường trong|truyền|bệnh")) return false;
    if (inside(line, m.i, m.j, "cầm") && !has("máu|chảy|huyết")) return false;
    if (m.value === "some" && after(line, m.j, "não|cơ tim|lên|đông|nhiễm")) return false;
    return true;
  });
  let bloodNow = last(line, blood, "heavy", turned);
  if (bloodNow?.value === "some" && !bloodNow.strong && !has("chảy|cháy|ra|có máu|thấy máu|giọt|dính")) bloodNow = null;

  /* "Không thở à không ổng còn thở": the last one counts. "Khoan có": the last one turns round. */
  for (const f of line.all(v("(?:à|khoan|nhầm|à nhầm|khoan đã|ủa) (?:không )?(?:có|vẫn có|còn|vẫn còn)(?: rồi)?$"))) {
    if (breathNow && breathNow.j <= f.i && breathNow.value === "none") breathNow = { value: "yes", i: f.i, j: f.j, strong: true };
    else if (awakeNow && awakeNow.j <= f.i && awakeNow.value === "no") awakeNow = { value: "yes", i: f.i, j: f.j, strong: true };
  }

  /* Answers of one or two words. */
  const short = { i: 0, j: Math.min(n, 3), strong: true };
  if (asked === "awake" && !awakeNow && !out.unknown.includes("awake")) {
    if (no || has("(?:hình như|chắc|có lẽ) (?:là )?không")) awakeNow = { value: "no", ...short };
    else if (has("mơ màng|mơ mơ|màng màng|lơ mơ")) awakeNow = { value: "dazed", ...short };
    else if (has("gật đầu|bóp tay|nắm tay|chớp mắt|nhìn theo")) awakeNow = { value: "yes", ...short };
    else if (has("hơi hơi|một chút|chút chút|lúc có lúc không|chập chờn")) awakeNow = { value: "dazed", ...short };
    else if (yes || has("^ (?:dạ|ừ|vâng)$")) awakeNow = { value: "yes", ...short };
  }
  // "Không trả lời" is about the waking, and the breath stays open.
  if (asked === "breathing" && !breathNow && awakeNow?.value !== "no" && !out.unknown.includes("breathing")) {
    if (no || has("(?:ngưng|ngừng|hết|tắt) (?:{adv} )*(?:rồi|luôn)")) breathNow = { value: "none", ...short };
    else if (has("chút hơi|ngáp|yếu|nhẹ|chậm|lúc có lúc không|thỉnh thoảng|lâu lâu|ngắt quãng|đứt quãng|lạ|kỳ")) breathNow = { value: "odd", i: 0, j: n, strong: true };
    else if (has("bình thường|đều|ổn")) breathNow = { value: "normal", i: 0, j: n, strong: true };
    else if (has("gấp|nhanh|mạnh|khó")) breathNow = { value: "hard", i: 0, j: n, strong: true };
    else if (yes || has("^ (?:dạ|ừ|vâng)$")) breathNow = { value: "yes", ...short };
  }
  if (asked === "bleeding" && !bloodNow && !out.unknown.includes("bleeding")) {
    if (no) bloodNow = { value: "none", ...short };
    else if (has("chút|ít|xíu|sơ sơ|trầy|vài giọt|rỉ rỉ|xước|nhẹ")) bloodNow = { value: "some", i: 0, j: Math.min(n, 4), strong: true };
    else if (has("{lot}")) bloodNow = { value: "heavy", i: 0, j: n, strong: true };
    else if (yes || has("ở (?:{body})")) bloodNow = { value: "some", i: 0, j: Math.min(n, 4), strong: true };
  }
  if (bloodNow && has("(?:không|chứ không|đâu) phải (?:là )?máu")) bloodNow = { ...bloodNow, value: "none" };

  /* What happened. */
  const seen = new Map<ProblemId, Mark<ProblemId>>();
  for (const m of about(marks(line, PROBLEM))) {
    const begins = (s: string) => after(line, m.i, s);
    if (before(line, m.i, "(?:không|chưa|không phải|không bị|không hề|chẳng|suýt|sợ|đâu phải|chứ không phải)(?: (?:bị|là|có|còn|thấy|phải|{kin}))*") && !begins("không|chưa")) continue;
    if (begins("ngất|ngắt") && before(line, m.i, "tím|lạnh|xanh|mệt|cao")) continue;
    if (begins("xỉu") && before(line, m.i, "mệt|muốn|suýt|chút|mệt muốn")) continue;
    if (m.value === "bleeding" && (!bloodNow || bloodNow.value === "none")) continue;
    if (m.value === "fall" && m.j - m.i === 1 && begins("rơi|rớt|bổ|trượt")) continue;
    if (m.value === "injury" && begins("bị thương|bị đánh") && (seen.size || before(line, m.i, "người|nạn nhân"))) continue;
    if (m.value === "injury" && inside(line, m.i, m.j, "mặt") && inside(line, m.i, m.j, "sưng")) continue;
    if (m.value === "stroke" && inside(line, m.i, m.j, "nằm|ngã|gãy")) continue;
    if (!seen.has(m.value)) seen.set(m.value, m);
  }
  const drop = (p: ProblemId, when: boolean) => when && seen.delete(p);
  const fallDown = seen.get("fall");
  if (fallDown && seen.has("collapse")) {
    // "Té xỉu", "ngã gục" is a collapse; "trượt chân té, giờ bất tỉnh" is a fall.
    if (has("trượt|vấp|cầu thang|giàn giáo|tầng|(?:ngã|té|rơi|rớt) (?:từ|xuống|khỏi)(?! (?:rồi|đất|sàn|nền))")) drop("collapse", !has("ngất|xỉu"));
    else seen.delete("fall");
  }
  drop("fall", seen.has("traffic") && !has("trượt chân|cầu thang|giàn giáo|(?:từ|xuống) tầng"));
  drop("fall", seen.has("electricity") || seen.has("drowning"));
  // Words that mean something else here. Asked twice: for the rules above, and for the pictures of cues.ts.
  const others = () => {
    // The hands of the caller shake, not the one who lies there. And "đụng vô người ta" only means to touch somebody.
    drop("seizure", has("tay (?:{adv} )*(?:tôi|em|con|cháu|mình) (?:{adv} )*run") && !has("co giật|động kinh|sùi bọt"));
    drop("traffic", has("(?:không|chưa|đừng|không dám|khoan) (?:{adv} |dám |ai |được )*(?:đụng|chạm)") && !has("xe|tông|cán"));
    // "Ngã ba" is a fork in the road.
    drop("fall", has("ngã (?:3|4|5|6|7|ba|tư|năm|sáu|bảy)") && !has("té|trượt|vấp|rơi|rớt|bị ngã|ngã (?:xuống|từ|cầu thang|xe|quỵ|lăn|sấp|ngửa)"));
  };
  others();
  drop("seizure", seen.has("electricity") && !has("co giật|động kinh"));
  drop("collapse", seen.has("drowning"));
  drop("breathing-trouble", seen.has("drowning") || seen.has("choking"));
  // "Ho sặc sụa vì khói" is smoke in the lungs, not a piece in the throat.
  drop("choking", seen.has("drowning") || (has("(?:vì|do|bởi|tại|từ|hít) (?:{adv} |phải |cái |đám )*(?:khói|gas|khí)") && !has("hóc|nghẹn|mắc|hột|hạt|xương|kẹo|thịt|cơm")));
  // What the rules do not know by name may still be described: see cues.ts.
  // Without tone marks every word may be five others: then the rules proper have to do.
  const bareText = line.toks.filter((k) => k.open).length > line.toks.length * 0.6;
  if (asked !== "phone" && !bareText) {
    const add = (list: readonly Cue[]) => {
      for (const m of about(cues(line, list, v, v(DENIED)))) if (!seen.has(m.value) && allowed(m.value, seen, has)) seen.set(m.value, m);
    };
    add(VI_CUES);
    if (!seen.size && (!asked || asked === "happened" || asked === "place")) add(VI_ILL);
    if (seen.has("bleeding") && !bloodNow) bloodNow = { ...seen.get("bleeding")!, value: has("{lot}|ướt|đẫm|hết cả|lòm|không hết|tùm lum|băng huyết") ? "heavy" : "some" };
  }
  others();
  drop("poison", seen.has("low-sugar") || (seen.has("allergy") && !has("ngộ độc|uống")));
  drop("injury", seen.has("choking"));
  if (breathNow?.value === "hard" && awakeNow?.value !== "no" && has("{not} (?:{adv} |thể )*thở (?:được|nổi|ra)|thở (?:{adv} )*không (?:nổi|được|ra|vào)|khó thở|ngạt thở|nghẹt thở") && !["choking", "drowning"].some((p) => seen.has(p as ProblemId))) seen.set("breathing-trouble", { ...breathNow, value: "breathing-trouble" });
  drop("unwell", seen.size > 1);
  if (seen.size) {
    const list = [...seen.values()].sort((a, b) => a.i - b.i);
    out.facts.happened = { value: list.map((m) => m.value), quote: line.quote(Math.min(...list.map((m) => m.i)), Math.max(...list.map((m) => m.j))) };
  }

  /* Danger. */
  const dangers = marks(line, DANGER).filter((m) => {
    if (before(line, m.i, "(?:không|hết|không còn|không có|đã tắt|chưa)(?: (?:có|còn|thấy|thì|cái))*")) return false;
    if (m.value === "falling" && !has("tường|gạch|ngói|kính|sắt|mái|tôn|trần|cây|cột|giàn|nhà|đá|biển|cần cẩu|thanh|sạt")) return false;
    if (m.value === "gas" && has("ngộ độc|ngạt") && !inside(line, m.i, m.j, "mùi|rò|xì|nồng nặc|nồng|nặc")) return false;
    if (m.value === "traffic" && after(line, m.i, "xe (?:cứu thương|cấp cứu|115)")) return false;
    if (m.value === "fire" && (before(line, m.i, "nóng như|như") || has("(?:cháy|chày|chạy) máu"))) return false;
    if (m.value === "violence" && after(line, m.i, "đánh") && has("đánh răng|đánh thức|đánh máy")) return false;
    return !inDoubt(m);
  });
  // "Ho vì khói": this tells where it comes from, not that it is still there.
  const reason = line.all(v("(?:ho|sặc|ngộp|ngạt|khó thở|chóng mặt|nhức đầu|bỏng|phỏng|mệt|xỉu|ngất) (?:{adv} |sụa |mặt )*(?:vì|do|bởi|tại|từ|sau khi hít|vì hít|do hít) (?:{adv} |phải |cái |đám )*(?:khói|lửa|cháy|gas|khí)|(?:hít|ngộp|ngạt|sặc) (?:{adv} |phải |trúng |nhiều |mấy )*(?:khói|gas|khí)"));
  const safe = line.all(v(SAFE)).filter((m) => !unsure.some((u) => u.i <= m.i && u.j >= m.i) && !inDoubt(m) && (asked === "danger" || inside(line, m.i, m.j, "an toàn|nguy hiểm|nguy|lửa|khói|gas|cháy|dập")) && !before(line, m.i, "không|chưa"));
  const off = line.all(v(OFF)).filter((m) => !before(line, m.i, "(?:chưa|không|chưa ai|không ai|ai)(?: ai)?") && !after(line, m.j, "không được|không nổi"));
  const lastSafe = Math.max(-1, ...safe.map((m) => m.i), ...off.map((m) => m.i));
  const caused = dangers.filter((m) => reason.some((r) => r.i <= m.j && r.j >= m.i));
  if (reason.length && caused.length === dangers.length) out.from = [reason.some((r) => /gas|khí/.test(line.words(r.i, r.j))) ? "gas" : "fire"];
  const live = dangers.filter((m) => m.i > lastSafe && !caused.includes(m) && !(off.length && m.value === "electricity"));
  if (live.length) out.facts.danger = { value: [...new Set(live.map((m) => m.value))], quote: quote(live[0]) };
  else if (safe.length) out.facts.danger = { value: [], quote: quote(safe[safe.length - 1]) };
  else if (asked === "danger" && !no) {
    const words: [string, DangerId][] = [["lửa|khói|cháy", "fire"], ["gas|ga|xăng", "gas"], ["điện", "electricity"], ["nước|lũ", "water"], ["dao|súng|đánh nhau", "violence"], ["đường|lộ|xe", "traffic"]];
    const word = words.find(([s]) => has(s));
    if (word) out.facts.danger = { value: [word[1]], quote: line.quote(0, Math.min(n, 5)) };
  }
  else if (asked === "danger" && no) out.facts.danger = { value: [], quote: line.quote(0, Math.min(n, 3)) };

  /* Phone, place, age, people. */
  const phone = out.unknown.includes("phone") ? null : phoneOf(line, asked, (s) => v(s), "(?:gọi |cứ gọi |gọi lại )*số (?:này|em đang gọi|tôi đang gọi|đang gọi|điện thoại này|máy này|con đang gọi|cháu đang gọi|hiện trên máy|mình đang gọi)|máy này");
  if (!phone && asked === "phone" && line.toks.filter((k) => /^\d+$/.test(k.t)).reduce((s, k) => s + k.t.length, 0) >= 3) out.cutNumber = true;
  if (phone) out.facts.phone = { value: phone.value, quote: quote(phone) };
  // Whoever tells what has happened when asked for the place has not told a strange address.
  const told = !!out.who || seen.size > 0 || !!awakeNow || !!breathNow || !!bloodNow;
  const where = placeVi(line, asked, phone, out.unknown.includes("place"), told);
  if (where) out.facts.place = where;
  const taken = (i: number) => (phone && i >= phone.i && i < phone.j) || (where && line.toks[i].from >= where.from && line.toks[i].from < where.to);
  // "Có bầu năm tháng" is no baby of five months.
  const months = out.body.pregnant !== null || said.asked === "pregnant";
  const found = ageVi(line, asked, patientSelf, taken);
  const age = found && months && (found.value.years === null ? found.value.group === "baby" : found.value.years < 12) ? null : found;
  if (age) out.facts.age = { value: age.value, quote: quote(age) };
  const people = peopleVi(line, asked, taken);
  if (people) out.facts.people = { value: people.value, quote: quote(people) };
  // "Ba đứa nhỏ với một người lớn" tells no age: there are several.
  if (asked === "people" && people && out.facts.place && line.has(v(`\\d+ (?:{adv} )*(?:${HUMAN})|năm (?:học sinh|công nhân)`)) && !out.facts.place.value.says.match(/\d+ (?:đường|phố)|quận|phường/iu)) delete out.facts.place;
  if (asked === "people" && people && people.value !== 1 && out.facts.age && out.facts.age.value.years === null) delete out.facts.age;

  // "Alo, em không nghe gì" is the line, and "đỡ bác ngồi dậy được chưa" a question about what is allowed.
  if (awakeNow?.value === "no" && has("(?:^ (?:{adv} )*)?alo") && has("(?:tôi|em|con|cháu|mình) (?:{adv} )*không nghe")) awakeNow = null;
  if (awakeNow?.value === "yes" && has("(?:đỡ|dìu|kéo|xốc) ~4 (?:ngồi dậy|đứng dậy|dậy) (?:được chưa|được không|được hông|nha|nhé)")) awakeNow = null;
  if (awakeNow) out.facts.awake = { value: awakeNow.value, quote: quote(awakeNow) };
  if (breathNow) out.facts.breathing = { value: breathNow.value, quote: quote(breathNow) };
  if (bloodNow) out.facts.bleeding = { value: bloodNow.value, quote: quote(bloodNow) };
  out.unknown = out.unknown.filter((f) => !out.facts[f]);
  if (!out.unknown.length) acts.delete("dont-know");

  actsVi(line, asked, acts, out);
  out.acts = [...acts];
  out.panic = panic(line, v("cứu|cứu với|nhanh|nhanh lên|trời ơi|trời đất ơi|làm ơn|gấp|ơi|với|mau|mau lên|cấp cứu|liền|khổ quá"), said.text, Object.keys(out.facts).length);
  return out;
}

/* ------------------------------------------------------------- age, people */

type Taken = (i: number) => boolean | null | undefined;

function ageVi(line: Line, asked: FactId | null, self: boolean, taken: Taken): Mark<Age> | null {
  const found: Mark<Age>[] = [];
  const num = (f: { m: RegExpExecArray }) => Number(f.m.groups!.n);
  const add = (f: { i: number; j: number }, years: number, strong = true) => {
    if (years >= 0 && years < 118) found.push({ value: { years, group: group(years) }, i: f.i, j: f.j, strong });
  };
  const teens = line.all(v("(?:mười|\\d+) mấy(?: tuổi)?")).filter((f) => asked === "age" || inside(line, f.i, f.j, "tuổi"))[0];
  if (teens) return { value: { years: null, group: "teen" }, i: teens.i, j: teens.j, strong: true };
  for (const f of line.all(v("(?<n>\\d+) tuổi(?<h> rưỡi)?"))) add(f, num(f) + (f.m.groups!.h ? 0.5 : 0));
  for (const f of line.all(v("(?<n>\\d+) tháng(?: tuổi)?"))) {
    if (after(line, f.j, "nay|trước|rồi|bầu") || before(line, f.i, "(?:thai|bầu|mang bầu|có bầu)(?: {adv})*")) continue;
    if (inside(line, f.i, f.j, "tuổi") || asked === "age" || before(line, f.i, "(?:bé|mới|được|con|cháu|em)(?: {adv})*")) add(f, Math.round((num(f) / 12) * 100) / 100);
  }
  for (const f of line.all(v("(?:ngoài|hơn|trên|tầm|khoảng|chừng|gần|chắc|độ|mới|lên) (?:{adv} |tầm |khoảng )*(?<n>\\d+)"))) {
    if (after(line, f.j, "tuổi|người|tháng|phút|giây|giờ|lần|m|km|mét|đứa|nạn|năm|ngày|cái")) continue;
    if (asked === "age" || (num(f) >= 40 && f.j === line.toks.length)) add(f, num(f), false);
  }
  if (asked === "age" && !found.length) for (const f of line.all(v("(?<n>\\d+)(?! (?:người|phút|giây|lần|giờ))"))) add(f, num(f), false);
  const real = found.filter((m) => !(taken(m.i) && taken(m.j - 1)) && (self || subject(line, m.i) !== "self"));
  if (real.length) return real.sort((a, b) => a.j - b.j)[real.length - 1];
  const list: [string, Age["group"]][] = [
    ["em bé|sơ sinh|trẻ sơ sinh|bé sơ sinh|mới sinh|mới đẻ", "baby"],
    ["(?:bé|cháu|đứa|thằng|con) (?:gái|trai|nhỏ|học sinh|bé)(?! (?:tôi|em|con|cháu|chú|cô))|bé (?:gái|trai)|đứa (?:bé|con nít|trẻ)|con nít|trẻ em|trẻ con|trẻ nhỏ|bé học sinh|\\d+ (?:đứa|bé)|thằng (?:bé|nhóc)|nhóc|bé (?:nhà|nó|bị)|học sinh lớp (?:1|2|3|4|5)|học sinh tiểu học", "child"],
    ["(?:học sinh|đứa|bé) cấp (?:2|3)|thiếu niên|vị thành niên|tuổi teen", "teen"],
    ["người lớn(?! tuổi)|trưởng thành|trung niên|thanh niên", "adult"],
    ["(?:ông|bà|cụ|người|bác) (?:{adv} )*(?:già|cụ|lão)|cụ (?:ông|bà)|(?:ông|bà) (?:nội|ngoại|cố)|người lớn tuổi|(?:lớn|cao|có) tuổi|lão|cụ(?! thể)|(?:ông|bà|cụ) nhà|già", "old"],
  ];
  for (const [s, g] of list) {
    for (const f of line.all(v(s))) {
      if (before(line, f.i, "không phải")) continue;
      if (g === "old" && !self && after(line, f.i, "già") && subject(line, f.i) !== "other") continue;
      if (g === "old" && after(line, f.i, "(?:ông|bà) nhà") && !after(line, f.i, "(?:ông|bà) nhà ~3 (?:già|cụ)")) continue;
      return { value: { years: null, group: g }, i: f.i, j: f.j, strong: false };
    }
  }
  return null;
}

const HUMAN = "người|nạn nhân|đứa|mẹ con|vợ chồng|anh em|chị em|bà cháu|ông cháu|bác cháu|chú cháu|cô cháu|cha con|bố con|ba con|cháu|em|bé|con nít|công nhân|học sinh|học trò|sinh viên|khách|hành khách|anh|chị|cô|bác|chú|ông|bà|cậu|thanh niên|phụ nữ|đàn ông|đàn bà|bạn|thằng|ca|mẹ|cha|bố|vợ|chồng|con|trẻ em|trẻ|nam|nữ|cụ già|cụ|bác tài|tài xế|cô giáo|thầy giáo|thầy";
/**
 * The answer to "how many are hurt?", counted. "Ba đứa nhỏ với một người lớn" are four, "hai người, một nặng
 * một nhẹ" are two, and "có hai, à không, ba người" are three.
 */
function countVi(line: Line): Mark<number | "many"> | null {
  const t = line.toks;
  // "Năm học sinh" are five and no year, and "thấy ba" are three and no father.
  const digits = (i: number): number | null => {
    if (!t[i] || t[i].t === "|") return null;
    if (/^\d+$/.test(t[i].t)) return Number(t[i].t);
    if (after(line, i, "một")) return 1;
    if (after(line, i, "năm") && HUMAN.split("|").some((h) => after(line, i + 1, h))) return 5;
    if (after(line, i, "ba") && before(line, i, "thấy|có|được|khoảng|tới|đủ") && (!t[i + 1] || t[i + 1].t === "|")) return 3;
    return null;
  };
  interface Item { n: number | "many"; i: number; j: number; noun: string | null; plus: boolean; apart: boolean }
  let items: Item[] = [];
  const nounAt = (i: number) => HUMAN.split("|").sort((a, b) => b.length - a.length).find((h) => after(line, i, h)) ?? null;
  let apart = false;
  for (let i = 0; i < t.length; i++) {
    if (t[i].t === "|") {
      apart = true;
      continue;
    }
    // What follows such a word takes back what was said before it.
    if (after(line, i, "à không|nhầm|không phải|để coi|để xem|à")) items = [];
    const n = digits(i);
    const plus = before(line, i, "với|và|cùng|cộng|cộng thêm|thêm");
    if (n !== null) {
      let j = i + 1;
      // "Năm sáu người": at least five.
      if (digits(j) === n + 1) j++;
      const some = after(line, j, "mấy|chục");
      const dozens = after(line, j, "chục");
      if (some) j++;
      if (after(line, j, "xe|chiếc|tuổi|phút|giờ|tháng|phần|cây|mét|lần")) {
        i = j;
        continue;
      }
      items.push({ n: some && !dozens ? "many" : dozens ? n * 10 : n, i, j, noun: nounAt(j), plus, apart });
      i = j - 1;
      apart = false;
    } else if (after(line, i, "ba (?:mẹ con|cha con|bố con|bà cháu|ông cháu|anh em|chị em|người|đứa|thằng)")) {
      items.push({ n: 3, i, j: i + 2, noun: "mẹ con", plus, apart });
      apart = false;
    } else if (plus && nounAt(i)) items.push({ n: 1, i, j: i + 1, noun: nounAt(i), plus, apart: false });
    else if (after(line, i, "chục")) items.push({ n: 10, i, j: i + 1, noun: null, plus: false, apart });
  }
  if (!items.length) {
    const none = line.all(v("(?:không|chưa|đâu|chẳng) (?:{adv} |còn |có )*ai (?:{adv} )*(?:khác|nữa|đâu|bị|hết)|còn ai (?:nữa )?đâu"))[0];
    const only = line.all(v(`(?:duy nhất|chỉ|chỉ có|có mỗi|mỗi|có mình|mỗi mình|đúng) (?:{adv} |một |1 |mình )*(?:${HUMAN})`))[0];
    const just = line.all(v(`^ (?:{adv} )*(?:${HUMAN})(?: [^ |]+)? (?:thôi|à|chứ mấy)`))[0];
    const one = only ?? none ?? just;
    return one ? { value: 1, i: one.i, j: one.j, strong: true } : null;
  }
  const [head, ...rest] = items;
  // "Anh tài xế với cô khách": the first one has no number either.
  let total: number | "many" = head.plus && head.n === 1 && nounBefore(line, head.i) ? 2 : head.n;
  if (total === "many") return { value: total, i: head.i, j: head.j, strong: true };
  for (const x of rest) {
    // "Bốn người mà bị có hai": the ones who are hurt.
    if (typeof x.n === "number" && before(line, x.i, "bị (?:{adv} |nặng |thương |thì |có |hết )*")) {
      total = x.n;
      continue;
    }
    if (x.n === "many") return { value: "many", i: x.i, j: x.j, strong: true };
    // Another kind of people counts as well, the same ones once more are a part of those before.
    if (x.plus || (!x.apart && x.noun && head.noun && x.noun !== head.noun)) total += x.n;
    else if (x.apart && x.n > total) total = x.n;
  }
  return { value: total, i: head.i, j: items[items.length - 1].j, strong: true };
}
const nounBefore = (line: Line, i: number) => HUMAN.split("|").some((h) => line.all(v(h)).some((f) => f.j < i));

function peopleVi(line: Line, asked: FactId | null, taken: Taken): Mark<number | "many"> | null {
  if (asked === "people" && !line.has(v("nhiều|đếm không xuể|vô số"))) {
    const counted = countVi(line);
    if (counted) return counted;
  }
  const out: Mark<number | "many">[] = [];
  const add = (f: { i: number; j: number }, value: number | "many", strong = true) => out.push({ value, i: f.i, j: f.j, strong });
  const ILL = "bị|thương|nằm|ngất|bất tỉnh|chết|kẹt|mắc kẹt|văng|đuối|ngạt|đau|bị thương|gãy|chảy máu|xỉu|co giật|không thở|cần cấp cứu|nguy";
  const MEN = "người|nạn nhân|đứa nhỏ|đứa|mẹ con|vợ chồng|anh em|bà cháu|ông cháu|cha con|bố con|ba con|cháu|em|bé|công nhân|học sinh|khách|anh|chị|cô|bác|chú|thanh niên|bạn|ca";
  for (const f of line.all(v(`(?<n>\\d+|mấy|nhiều|rất nhiều|vài|cả) (?:{adv} )*(?<p>${MEN})(?<s> (?:{adv} |đều |đang |đó |lận |một chỗ |chạy |đi |xe máy |tuổi )*(?:${ILL}))?`))) {
    const raw = f.m.groups!.n;
    const strong = !!f.m.groups!.s;
    const helps = after(line, f.j, "(?:{adv} |đang )*(?:phụ|giúp|đứng|xung quanh|ngồi|xúm|ở đây|coi|xem|bên ngoài|hàng xóm)");
    if (helps && !strong) continue;
    if (/^\d+$/.test(raw)) {
      const n = Number(raw);
      if (n > 300 || taken(f.i) || (n === 1 && !strong && asked !== "people" && !after(line, f.j, "thôi"))) continue;
      add(f, n, strong || asked === "people" || before(line, f.i, "(?:bị|thương|có|là|thấy|trúng|tông|quẹt|quẹt trúng)(?: {adv})*"));
    } else if (!inside(line, f.i, f.i + 1, "cả|mấy") || asked === "people") add(f, "many", strong);
  }
  for (const f of line.all(v("(?:nhiều|đông|mấy chục|cả chục|hàng chục|chục) (?:người|nạn nhân)(?: lắm)?|cả (?:xe|nhóm|nhà|lớp|đám)(?: {adv})* bị"))) if (!after(line, f.j, "~2 (?:xung quanh|coi|đứng|phụ|giúp)")) add(f, "many", asked === "people" || before(line, f.i, "~4 bị ~4") || inside(line, f.j - 1, Math.min(line.toks.length, f.j + 4), "bị|nằm|thương"));
  for (const f of line.all(v("cả (?:hai|2|đôi)|cả 2 (?:người|đứa|vợ chồng|mẹ con)"))) add(f, 2);
  for (const f of line.all(v("(?:có |chỉ |chỉ có |mỗi |mới có |một |1 )+(?:mình |mỗi |1 |một |con |có )*(?<p>ông|bà|ba|mẹ|bố|chồng|vợ|anh|chị|chú|bác|nó|bé|cô|cụ|thằng|con em|em trai|em gái|con trai|con gái|con tôi|bạn|cháu)(?: (?:tôi|em|con|nội|ngoại|nó|ấy|mình|bảy|ba|hai|tư|năm|sáu|đó|này|\\d))*(?: (?:bị thương|bị|thôi|hà|à|á|ạ))*"))) {
    if (before(line, f.i, "~2 (?:ở nhà|phụ|nhà có)")) continue;
    const only = inside(line, f.i, f.j, "chỉ|mỗi|mình|thôi|mới có");
    const ill = inside(line, f.i, f.j, "bị|thôi");
    if ((only && (ill || asked === "people")) || (asked === "people" && only)) add(f, 1);
  }
  if (asked === "people") {
    for (const f of line.all(v("(?:một|1) mình (?:{kin})|(?:có |chỉ )?mình (?:{kin})|(?:một|1) (?:người|mình|đứa)"))) add(f, 1, false);
    if (!out.length) for (const f of line.all(v("(?<n>\\d+)(?! (?:tuổi|phút|giờ|tháng))"))) add(f, Number(f.m.groups!.n), false);
    if (!out.length) for (const f of line.all(v("nhiều|đông|cả đám|hết|cả nhà"))) add(f, "many", false);
  }
  // "Nãy nói một người mà giờ là hai": the number at the end.
  const end = line.all(v("(?:là|thành|lên|giờ|thêm|à không|không) (?<n>\\d+|hai|ba|bốn)(?: người)?(?: thôi| lận)?$"))[0];
  if (end && line.has(v("người"))) {
    const words: Record<string, number> = { hai: 2, ba: 3, bon: 4 };
    const raw = line.toks[end.i + (inside(line, end.i, end.i + 2, "à không") ? 2 : 1)]?.word ?? "";
    const value = /^\d+$/.test(raw) ? Number(raw) : words[strip(raw)];
    if (value) return { value, i: end.i, j: end.j, strong: true };
  }
  if (!out.length) return null;
  out.sort((a, b) => a.j - b.j || Number(a.strong) - Number(b.strong));
  // "Hai người, một người bị nặng": one of the two.
  const first = out.find((m) => typeof m.value === "number" && m.value > 1);
  const last = out[out.length - 1];
  if (first && last.value === 1 && last.i > first.i && !line.has(v("nhầm|à không|không phải|xin lỗi|giờ còn|chỉ còn|còn"))) return { ...first, strong: true };
  const strong = out.filter((m) => m.strong);
  const now = strong.length ? strong[strong.length - 1] : out[out.length - 1];
  if (!asked && !now.strong && !line.has(v(ILL))) return null;
  return now;
}

/* ------------------------------------------------------------------- acts */

const ACTS: [ActId, string][] = [
  ["repeat", "(?:hỏi|nói|đọc) lại (?:{adv} )*câu|chưa nghe (?:{adv} )*(?:kịp|rõ)|không nghe (?:{adv} )*(?:thấy )?gì|nói (?:to|lớn) (?:{adv} )*(?:lên|chút)|(?:cái )?gì cơ|(?:nói|nhắc|đọc) (?:{adv} )*lại(?: (?:đi|được không|giúp|giùm|coi|xem))?|(?:tôi|em|con|cháu|mình) (?:{adv} )*nghe (?:{adv} )*(?:không|chưa|chẳng) (?:{adv} )*(?:rõ|ra|được|thấy|kịp|hiểu)|nghe không (?:rõ|ra|được)|không nghe (?:{adv} )*(?:rõ|gì|được|thấy|kịp)|(?:nói|hỏi) (?:cái )?(?:gì|chi|sao)(?: vậy| thế| cơ| đó)?$|(?:chị|anh|cô) nói (?:gì|chi|sao)|nói (?:to|chậm|lớn) (?:lên|lại|hơn|thôi)|không hiểu"],
  ["how-long", "(?:nửa tiếng|\\d+ phút|nãy giờ|lâu) ~3 (?:chưa|không) (?:thấy )?(?:xe|ai)|chưa thấy (?:xe|ai) (?:{adv} )*(?:đâu|tới|hết)|mấy phút (?:{adv} )*(?:nữa|thì)|(?:sao )?(?:giờ này|nãy giờ) (?:{adv} )*(?:chưa|không) (?:thấy )?(?:ai|xe|tới|đến)|xe (?:{adv} )*(?:đi )?(?:tới|đến) đâu|sao lâu|lâu dữ|(?:bao giờ|khi nào|chừng nào|mấy giờ|bao lâu|khi mô|lâu chưa|gần đến chưa|bao lâu nữa|mấy phút nữa)|(?:xe|cấp cứu|bác sĩ) (?:{adv} |cấp cứu |cứu thương )*(?:đến|tới|đi) (?:{adv} |đâu )*(?:chưa|đâu|giờ nào)|sao (?:{adv} )*(?:lâu|chưa (?:đến|tới))|xe (?:đang )?ở đâu|còn (?:bao )?xa"],
  ["hold-on", "(?:giữ|cầm) máy (?:{adv} )*(?:nha|nhé|giùm|em|tôi|chút|đó|đi)|(?:khoan|chờ|đợi) (?:{adv} |đã |chút |xíu |tí |một |1 |tôi |em |con |lát |ti )*(?:đã|chút|xíu|tí|lát|em|tôi|con|cháu)|^ (?:khoan|khoan đã|chờ|đợi)|để (?:{adv} )*(?:em|tôi|con|cháu)? ?(?:{adv} )*(?:hỏi|coi|xem|chạy|đặt|nhìn|bật|mở|ra|kiểm|đi) ~5 (?:đã|cái đã|chút)"],
  ["ok", "^ (?:{adv} )*(?:được|ok|rồi) (?:\\| )?để (?:tôi|em|con|cháu|mình) (?:làm|thử)|(?:vâng|dạ|rồi) (?:rõ|nghe rõ) rồi|^ (?:ok|được|được rồi|vâng|dạ vâng|dạ|hiểu rồi|ừ|rồi)(?: (?:ạ|em|chị|anh|rồi|em hiểu|hiểu|à|nha))*$|(?:tôi|em|con|cháu) (?:hiểu|biết|nghe) (?:rồi|được rồi)|(?:tôi|em|con|cháu) (?:sẽ |sẽ thử )?(?:làm|thử) (?:{adv} )*(?:liền|ngay|thử|theo|được|đi)|^ (?:vâng|dạ|ok) (?:{adv} )*(?:em |tôi |con |cháu )?(?:hiểu|làm|nghe|biết)|đã hiểu"],
  ["doing", "(?:đang|vẫn|vẫn đang) (?:{adv} )*(?:làm|theo lời)|(?:đè|ép|ấn|giữ) (?:{adv} )*(?:chặt|liên tục|hoài) (?:{adv} )*(?:rồi|nè|đây|nãy giờ)?|(?:tôi|em|con|cháu|mình|bọn em|tụi em|mọi người|vợ tôi|chồng tôi|đang|vẫn|vẫn đang|thay phiên nhau) (?:{adv} |đang |thay phiên nhau )*(?:ấn|ép|nhấn|thổi ngạt|hà hơi|lật|đặt|giữ|băng|quấn|xối|xả|đếm|ép tim|nhồi tim|đẩy người|vỗ|đè)|1 2 3 4|(?:đang|vẫn) (?:ép|ấn|nhấn|thổi)"],
  ["cannot", "(?:yếu|nhỏ con|đau tay) (?:{adv} )*(?:ấn|ép|đè|làm) (?:{adv} )*không (?:xuống|nổi|được)|(?:ấn|ép|đè) (?:{adv} |tim )*không xuống|(?:làm|ấn|ép|nhấc|bế|lật|quỳ|đỡ|bấm|đẩy|cúi|khiêng|với|mở|chạy|kéo|bế lên|giữ|vác|xoay) (?:{adv} |tim )*{not} (?:{adv} )*(?:nổi|được|kham|xuể|ra)|{not} (?:{adv} |thể |có )*(?:làm|ấn|ép|nhấc|lật|quỳ|khiêng|kéo|bế|dám|giữ|biết làm|biết cách|xoay) (?:{adv} |tim |thế nào |sao )*(?:được|nổi|làm|tiếp|đâu|nữa)?|không biết (?:làm|cách|ép|ấn)|{kin} (?:{adv} )*nặng (?:quá|lắm)"],
  ["tired", "(?:mệt )?đứt hơi|(?:đuối|kiệt sức|đuối sức|rã rời|mỏi nhừ) (?:{adv} )*(?:rồi|quá|lắm|hết)|mỏi tay|(?:tôi|em|con|cháu|tay|mình|ấn|ép|người) (?:{adv} |ấn |ép |nãy giờ |tim )*(?:mệt|mỏi tay|mỏi|đuối sức|đuối|rã rời|hết hơi|hết sức|kiệt sức|đứt hơi|hết nổi|run)|mệt (?:quá|lắm|rồi|lử|đứ|muốn xỉu)|mỏi (?:tay|quá|lắm|nhừ)|hết (?:hơi|sức) rồi|thở không ra hơi|đuối sức|thở hết nổi"],
  ["afraid", "lỡ ~5 (?:chết|gãy|sai|đau|nặng hơn) ~2 (?:thì sao|sao|không)|(?:sợ|lo|ngại|e) (?:{adv} |làm |mình |lỡ |sẽ |xương |lắm )*(?:gãy|đau|chết|hại|xương|trật|hư|sai|nguy|lây|đụng|làm|máu|bị|tội)|(?:tôi|em|con|cháu) (?:{adv} )*(?:sợ|run) (?:{adv} )*(?:quá|lắm)|không dám|gãy xương ~3 (?:không|sao|thì sao)"],
  ["alone", "không (?:{adv} |một |1 |có )*bóng (?:người|ai)|vắng (?:tanh|hoe|ngắt|teo|quá)|không còn ai (?:{adv} )*(?:khác|ngoài|nữa)|(?:chẳng|không|đâu) có ai (?:ở đây|xung quanh|hết|cả|ngoài)|(?:xung quanh|quanh đây|ở đây) (?:{adv} )*không (?:có )?ai|(?:có )?một mình (?:tôi|tui|em|con) (?:xoay|lo|ở)|(?:có |chỉ có |đang |ở |ở nhà |sống |mỗi |một |1 )+(?:một |1 )?mình(?: (?:em|tôi|con|cháu))?(?! (?:{kin}) (?:bị|thôi))|{not} (?:{adv} )*(?:có ai|ai)(?: {adv})* (?:phụ|giúp|ở đây|bên cạnh|quanh đây|ở nhà)|chỉ có (?:tôi|em|con|cháu)(?: (?:à|thôi|hà))"],
  ["helper-here", "(?:tới|đến|qua|chạy lại|vô) (?:{adv} )*(?:phụ|giúp) (?:{adv} )*rồi|(?:nó|họ|người ta|ảnh|ổng|cổ|chỉ) (?:{adv} )*(?:phụ|giúp) (?:được|rồi)|(?:người|bạn|cô chú|anh chị) (?:đi đường )?(?:{adv} )*dừng (?:lại )?(?:{adv} )*(?:phụ|giúp)|(?:có|được|may có|có thêm|thêm|mọi người|bà con|hàng xóm|chú|anh|chị|bác|cô|bạn|vợ|chồng|đứa|mấy|người) (?:{adv} |hàng xóm |chú |bác |cô |bảo vệ |hai |bảy |tư |năm |ba |qua |đến |tới |chạy |vào |sang |\\d |kia |mấy |đang )*(?:phụ|giúp|thay phiên|tiếp tay|hỗ trợ|thay cho|thay)(?! (?:em với|tôi với|với|con với|cháu với))|thay phiên(?: nhau)?|có người (?:đến|tới|phụ|giúp|vào)|(?:hàng xóm|bảo vệ|người nhà|mọi người) (?:{adv} |tôi |em )*(?:qua|đến|tới|chạy đến|chạy qua|sang)"],
  ["doctor-here", "(?:cô|anh|chị|chú|bác|ông|bà) (?:y tá|điều dưỡng|bác sĩ|y sĩ) ~3 (?:chạy|qua|tới|đến|ghé|vô|vào)|(?:có|gặp|đây|may có|là|tìm được|có một|có 1) (?:{adv} |một |1 |vị )*(?:bác sĩ|y tá|y sĩ|điều dưỡng|dược sĩ|sinh viên y|hộ lý|nhân viên y tế)|(?:tôi|em) là (?:bác sĩ|y tá|điều dưỡng)|(?:bác sĩ|y tá|y sĩ|điều dưỡng) (?:{adv} |trạm xá |trạm y tế |phường |trường |của trường )*(?:đến|tới|ở đây|đang|ngay|qua|vào|chạy)"],
  ["aed-here", "(?:đem|mang|lấy|vác) (?:{adv} |cái )*máy (?:{adv} )*(?:tới|đến|về|lên|ra) (?:{adv} )*(?:rồi|nè|đây)|(?:đem|mang|lấy|đưa|cầm|vác) (?:{adv} |cái )*máy (?:aed|sốc|khử rung) ~3 (?:lên|tới|đến|về|rồi|nè|ra)|(?:có|mang|đem|lấy|đưa|kiếm|tìm|thấy|mượn|cầm|vác) (?:{adv} |về |cái |đến |tới |một |1 |ra |được )*(?:máy sốc tim|máy sốc|máy sốt tim|máy khử rung|máy phá rung|máy tim|aed|sốc tim)|(?:máy sốc|máy khử rung|máy phá rung|aed|máy tim|máy sốt tim|máy sốc tim) (?:tim |điện |{adv} |đây )*(?:đến|tới|đây|nè|rồi|mở|bật|có|về)"],
  ["aed-no-shock", "(?:không|khỏi) (?:{adv} )*(?:cần |phải )?sốc(?: điện| tim)?(?! tim)|máy (?:{adv} )*(?:kêu|nói|báo|bảo|biểu) (?:{adv} )*(?:ép|tiếp tục|không)"],
  ["aed-shock", "(?:máy|nó) (?:{adv} )*(?:kêu|nói|báo|bảo|biểu|đòi) (?:{adv} |là |phải |cần )*(?:sốc|bấm|nhấn)|cần (?:phải )?sốc|(?:bấm|nhấn) (?:cái )?nút (?:sốc|cam|đỏ|đang chớp|nhấp nháy)|nút (?:{adv} )*(?:chớp|nhấp nháy|sáng)|đang sạc"],
  ["aed-clear", "đang phân tích|(?:máy|nó) (?:{adv} )*(?:kêu|nói|báo|bảo|biểu) (?:{adv} )*(?:tránh|đừng (?:{adv} |ai )*(?:chạm|đụng)|không (?:{adv} |ai |được )*(?:chạm|đụng))|(?:không|đừng) (?:{adv} |ai |được )*(?:chạm|đụng) (?:{adv} )*vào người bệnh"],
  ["ask-drink", "(?:nên|có|được|cần) (?:{adv} )*cho (?:{kin} |{adv} )*(?:uống|ăn|ngậm|bú)|cho (?:{kin} |{adv} |ấy )*(?:ngậm|bú|uống|ăn) ~4 (?:được không|được hông|không|hông|hả|được chưa)|(?:tôi|em|con|cháu|tui) (?:{adv} |có )*(?:uống|ăn) ~3 (?:được không|được hông|không|hông)|(?:nên|được|cần|phải|có) (?:{adv} )*cho ~3 (?:uống|ăn)|cho (?:{kin} |{adv} |ấy )*(?:uống|ăn) ~3 (?:được không|được hông|được hok|không|hông|hả|sao)"],
  ["aed-coming", "(?:có |nhờ |kêu |cho )?(?:người|ai đó|bạn|ảnh|chị ấy|anh ấy|nó|bảo vệ|em trai|em gái|con tôi) (?:{adv} )*(?:chạy |đi |đang )+(?:{adv} )*(?:lấy|kiếm|tìm|mượn) (?:{adv} |cái )*(?:máy|aed)|(?:nhờ|kêu|cho) (?:người|ai đó|bạn|{kin}) (?:{adv} )*(?:đi )?(?:lấy|kiếm|tìm) (?:{adv} |cái )*(?:máy|aed)"],
  ["ask-drive", "(?:gọi|kêu|đi|bắt) (?:{adv} )*(?:taxi|grab|xe ôm|xe) ~2 (?:chở|đưa)|(?:chở|đưa|đem) (?:{adv} |{kin} )*(?:thẳng |luôn |tới |đến |vô |vào |ra |đi )*(?:bệnh viện|viện|trạm xá|cấp cứu)|(?:tự|tôi|em|con|cháu|tui) (?:{adv} |tự )*(?:chạy xe|lái xe|đi xe) ~3 (?:được không|được hông|không|hông|hả)|(?:nên|được|cần|phải|có|hay|tự|để) (?:{kin} |{adv} |tự )*(?:chở|đưa|đem|mang) ~3 (?:bệnh viện|viện|trạm xá|trạm y tế|phòng khám)|(?:chở|đưa|đem) ~4 (?:bệnh viện|viện|trạm xá) ~2 (?:được không|không|hông|hả|nhanh hơn)"],
  ["ask-move", "(?:đỡ|bế|khiêng|dìu|xốc|cõng|kéo) ~4 (?:được chưa|được không|được hông|nha|nhé)$|(?:nên|được|cần|phải|có) (?:{adv} )*(?:bế|khiêng|di chuyển|dời|đỡ|nhấc|xốc|kéo|vác|cõng|dìu) (?:{kin}|{adv}|vào|vô|lên|dậy|ra)|(?:bế|khiêng|di chuyển|dời|đỡ|nhấc|xốc|cõng|vác|dìu) ~5 (?:được không|được hông|hả|không$)"],
  ["despair", "không (?:{adv} )*muốn (?:{adv} )*sống|muốn (?:{adv} )*chết|tự tử|tự vẫn|tự sát|chết cho rồi|sống (?:{adv} )*làm gì"],
  ["cold", "(?:{kin}) (?:{adv} |ấy |thấy |bị )*(?:lạnh|rét)(?! (?:ngắt|toát|tanh))(?: {adv})*|(?:lạnh|rét) (?:quá|lắm|run)"],
  ["baby-out", "(?:em bé|bé|đứa nhỏ|nó) (?:{adv} )*(?:ra|sinh|lọt) (?:{adv} )*(?:rồi|luôn)|(?:sinh|sanh|đẻ) (?:{adv} )*(?:rồi|xong)|em bé ra"],
  ["no-change", "không (?:{adv} |thấy |có |được )*(?:gì )?(?:thay đổi|tác dụng|ăn thua|hiệu quả|khá hơn|đỡ)(?: gì)?|(?:vẫn|cũng) (?:{adv} )*(?:vậy|y vậy|như cũ|không (?:thở|tỉnh|nhúc nhích|phản ứng|động đậy|dậy))|chưa (?:thấy )?(?:thay đổi|tỉnh|thở lại|phản ứng)(?: gì)?|không thấy gì hết"],
  ["phone-dying", "pin (?:{adv} )*(?:đỏ|yếu|cạn)|sập nguồn|(?:pin|máy|điện thoại) ~4 \\d+ (?:phần trăm|%)|(?:máy|điện thoại|pin) (?:{adv} |tôi |em |con )*(?:sắp|gần|muốn) (?:hết|cạn|tắt)|(?:sắp|gần|muốn) (?:{adv} )*hết pin|(?:pin|điện thoại) (?:{adv} |còn |tôi |em )*(?:yếu|sắp tắt|sắp hết|\\d+ (?:phần trăm|%)?)|còn (?:{adv} )*\\d+ (?:phần trăm|%)|hết pin"],
  ["no-aed", "(?:không|chẳng|đâu) (?:{adv} )*(?:nơi|chỗ|đâu|ai) (?:nào )?(?:{adv} )*(?:có )?(?:cái )?máy|làm gì có (?:cái )?(?:máy|aed)|{not} (?:{adv} |thấy |có |kiếm |tìm |cái |ra |ai )*(?:máy sốc|máy khử rung|máy phá rung|aed|máy sốt tim|máy tim|máy đó|máy nào)|(?:máy sốc|aed|máy khử rung|máy sốc tim) (?:{adv} |tim |điện )*(?:không có|không|chưa (?:có|thấy))"],
  ["crew-here", "(?:bên |đội |tổ )?cấp cứu (?:{adv} |lên |xuống )*(?:tới|đến|vô|vào) (?:{adv} )*(?:phòng|nhà|cửa|nơi|rồi)|^ (?:{adv} )*xe (?:{adv} )*(?:tới|đến|vô|vào) (?:{adv} )*rồi|(?:nghe|thấy) (?:{adv} )*(?:tiếng )?(?:còi hụ|còi hú|đèn xanh đỏ)|(?:mấy )?(?:anh|chị|người) (?:bên )?cấp cứu (?:{adv} )*(?:tới|đến|vô|vào)|(?:xe cấp cứu|xe cứu thương|cấp cứu|xe 115|115|bác sĩ 115|nhân viên y tế|đội cấp cứu|cứu thương) (?:{adv} |vào |đậu |đỗ |ngoài |trước |cửa )*(?:đến|tới|toi|vào|đậu|đỗ|ở trước|trước cửa)(?: (?:{adv}|nơi|nhà|cửa|trước|đến))*|(?:thấy|nghe) (?:{adv} |tiếng )*(?:xe cấp cứu|xe cứu thương|còi hú|xe 115|còi xe|còi cấp cứu|còi)|họ đến rồi|xe (?:{adv} )*(?:đến|tới) (?:rồi|nơi)"],
  ["bye", "(?:cúp|tắt|gác|ngắt|dập|cất) (?:{adv} )*(?:máy|điện thoại)(?: (?:nha|đây|ạ|đã|trước|được))*(?! (?:không|đâu|xuống))|tạm biệt|bye|chào (?:chị|anh|em|cô)$|chào (?:{kin} )?(?:nha|nhé|ạ)$|thôi nha (?:chị|anh|em)"],
];

const CHANGES: [ActId, string][] = [
  ["stopped-breathing", "(?:ngưng|ngừng|tắt|dừng|nín) (?:hẳn |{adv} )*thở|{not} (?:{adv} )*thở (?:{adv} )*(?:nữa|luôn)|(?:giờ|tự nhiên|tự dưng|lại) (?:{adv} )*(?:không|ngừng|ngưng|hết) (?:{adv} |thấy )*thở"],
  ["breathes-again", "thở (?:được )?(?:lại|trở lại)|bắt đầu (?:{adv} )*thở"],
  ["woke-up", "(?:tỉnh|mở mắt) (?:{adv} |ra |táo )*(?:lại|dậy|rồi|ra|dần)|(?:đã|vừa|mới|giờ) (?:{adv} )*(?:tỉnh|mở mắt)|hồi tỉnh|(?:nói|cử động|phản ứng) (?:được |chuyện )*(?:lại|trở lại) (?:được )?rồi"],
  ["passed-out", "(?:giờ|tự nhiên|tự dưng|lại|vừa|mới|xong) (?:{adv} |lả đi )*(?:bất tỉnh|ngất|xỉu|im luôn|im re|lịm|không trả lời|không phản ứng|không biết gì|hôn mê|gọi không|mất ý thức|không tỉnh|không nói)|{not} (?:{adv} )*(?:trả lời|phản ứng|tỉnh|nói|biết gì) (?:{adv} |gì )*nữa|lả đi|lịm (?:đi|luôn)"],
  ["vomits", "(?:ói|nôn)(?! (?:nao|nóng))"],
  ["got-worse", "càng (?:ngày |lúc )càng (?:{adv} )*(?:lịm|mệt|yếu|tái|tím|đau|lả|lạnh|khó)|(?:mặt|môi|người) (?:{adv} )*càng (?:lúc |ngày )?càng|yếu dần|lịm dần|(?:nặng|tệ|xấu|nguy|yếu) (?:{adv} )*(?:hơn|dần)|càng (?:ngày |lúc )?càng (?:tệ|nặng|xấu|yếu|khó|tím|nhiều|mệt|đỏ)|(?:tím|tái|xanh|nhợt|trắng) (?:{adv} )*(?:dần|tái|lại|bệch)|(?:trở|chuyển) (?:nặng|xấu)|không (?:{adv} )*(?:khá|đỡ|ổn) hơn"],
  ["got-better", "thở (?:{adv} |được )*dễ (?:{adv} )*hơn|dễ thở (?:{adv} )*hơn|(?:hồng hào|tỉnh táo|dễ chịu|thở dễ) (?:{adv} )*(?:lại|hơn)|(?:đỡ|khá|khoẻ|khỏe|ổn|tốt|khá hơn) (?:{adv} |nhiều |lại )*(?:rồi|nhiều|hơn|lên)|khá lên"],
  ["thing-out", "(?:cục|miếng|hạt|hột|xương|kẹo|viên|cái đó|dị vật|đồ ăn|thịt|đồng xu|nó) (?:{adv} |kẹo |thịt |đó |nhãn |cơm |xương |chôm chôm )*(?:văng|lòi|ra|rớt|rơi|tuột|bật|trôi|phun|lọt)(?: ra)?(?: (?:rồi|được|{adv}))*|(?:khạc|ho|nhổ|ói|nôn|nhả|phun|lấy) (?:{adv} |được )*(?:ra|cục|xương|miếng|dị vật) (?:{adv} )*(?:rồi|ra|được|cục|xương|miếng)?"],
  ["fit-over", "(?:hết|ngưng|ngừng|dừng|thôi|không|không còn|bớt) (?:{adv} )*(?:co )?giật|(?:co )?giật (?:{adv} )*(?:xong|hết|ngưng|ngừng|dừng)|cơn (?:co giật |động kinh )?(?:{adv} )*(?:qua|hết) rồi"],
];

function actsVi(line: Line, asked: FactId | null, acts: Set<ActId>, out: Understanding) {
  const has = (s: string) => line.has(v(s));
  const f = out.facts;
  const facts = Object.keys(f).length;
  const n = line.toks.length;
  for (const [a, s] of ACTS) if (has(s)) acts.add(a);
  for (const [a, s] of CHANGES) if (has(s)) acts.add(a);
  const no = (a: ActId, when: boolean) => when && acts.delete(a);

  no("repeat", facts > 1 || (acts.has("repeat") && has("(?:{kin}) (?:{adv} )*(?:không|chưa) (?:{adv} )*(?:nghe|nói)") && !has("(?:tôi|em|con|cháu) (?:{adv} )*(?:không )?nghe")));
  no("ok", facts > 0 || out.unknown.length > 0 || ["repeat", "cannot", "doing", "alone", "crew-here"].some((a) => acts.has(a as ActId)) || (!!asked && n <= 3));
  no("cannot", f.awake?.value === "no" || !!f.breathing || acts.has("repeat") || facts > 1 || !!out.unknown.length || has("(?:tay|chân|đầu) (?:{adv} |trái |phải )*không (?:nhấc|cầm|cử động)|không đứng dậy|đi không nổi"));
  no("cannot", acts.has("cannot") && has("(?:{kin}) (?:{adv} )*(?:không )?(?:nhấc|đứng|đi|cầm|nói|làm)") && !has("(?:tôi|em|con|cháu|tay) ~4 (?:không|nặng)"));
  no("tired", (facts > 0 && !has("ấn|ép|nhấn")) || (!!f.breathing && f.breathing.value !== "none" && !has("ấn|ép|nhấn")) || (has("(?:ông|bà|mẹ|bố|vợ|chồng|anh|chị|bé) (?:{adv} |ấy |nội |ngoại |tôi |em )*mệt") && !has("ấn|ép|nhấn")));
  if (acts.has("afraid") && has("không dám|lỡ|sợ (?:làm )?(?:sai|gãy|đau)")) {
    acts.delete("cannot");
    acts.delete("tired");
  }
  no("afraid", facts > 1 || !has("sợ|lo|lỡ|không dám|run|gãy xương ~3 (?:không|sao)"));
  no("alone", asked === "people" || (!!f.people && !has("(?:một|1|mỗi|có) mình (?:tôi|em|con|cháu)")) || (has("(?:ông|bà|mẹ|bố|chú|cô|anh|chị) (?:{adv} |nội |ngoại |tôi |em )*(?:sống |ở )*(?:một|1) mình") && !has("mình (?:tôi|em|con|cháu)")));
  no("helper-here", facts > 1 || has("(?:cứu|giúp) (?:em|tôi|con|cháu|mẹ|ba|bố)?(?: {adv})* ?với|ai (?:{adv} |đó )*(?:giúp|phụ|cứu)|{not} (?:{adv} )*(?:có )?ai") || acts.has("crew-here") || acts.has("doctor-here"));
  no("doctor-here", has("(?:cần|gọi|kêu|xin|tìm|có ai) (?:{adv} |một |là )*(?:bác sĩ|y tá)|không (?:{adv} )*(?:có )?bác sĩ|bác sĩ (?:{adv} )*(?:không|bảo|nói|kê|dặn)"));
  // "Không cần sốc" has the words of a shock in it. Nobody may be told to press the button then.
  no("aed-shock", acts.has("aed-no-shock"));
  no("baby-out", has("(?:sắp|gần|chuẩn bị|chưa|đang|muốn|mới) (?:{adv} )*(?:sinh|sanh|đẻ|ra)|(?:sinh|sanh|đẻ) (?:{adv} )*(?:hôm|tuần|tháng|ngày)"));
  no("aed-clear", acts.has("aed-shock") || acts.has("aed-no-shock"));
  no("aed-coming", acts.has("no-aed") || has("(?:có nên|nên|hay để) ~3 (?:lấy|kiếm|tìm)|(?:tới|về) (?:{adv} )*rồi"));
  no("aed-here", acts.has("aed-coming"));
  no("aed-here", acts.has("no-aed") || has("cần|ở đâu|có máy ~3 không"));
  no("crew-here", acts.has("how-long") || has("(?:chờ|đợi|tới khi|đến khi|cho tới|cho đến) ~4 (?:xe|cấp cứu|115)") || has("(?:chưa|bao giờ|khi nào|nhanh|mau|với|không|đi)$") || (facts > 0 && !has("xe cấp cứu|xe cứu thương|115")) || has("(?:gọi|kêu|cho|cần) (?:{adv} )*(?:xe )?(?:cấp cứu|cứu thương|115)"));
  no("how-long", facts > 1);
  no("bye", has("đừng (?:{adv} )*(?:cúp|tắt|gác|ngắt)"));
  no("helper-here", acts.has("how-long") || has("chừng nào|khi nào|bao giờ"));
  no("hold-on", facts > 0 || out.unknown.length > 0);
  no("doing", facts > 2 || acts.has("hold-on") || has("(?:tôi|em|con|cháu) (?:{adv} )*(?:không|chưa) (?:{adv} )*(?:ấn|ép)") || !!f.phone || (acts.has("tired") && !has("vẫn|đang")) || (!!f.people && asked === "people"));
  no("breathes-again", !["yes", "normal"].includes(f.breathing?.value ?? "") || !has("thở (?:{adv} )*(?:lại|trở lại)|bắt đầu ~1 thở"));
  no("stopped-breathing", f.breathing?.value !== "none" || (asked === "breathing" && !has("ngưng|ngừng|tắt|tự nhiên|giờ")) || (facts > 1 && !has("giờ|vừa|mới|lại|ngưng|ngừng")) || !has("ngưng|ngừng|tắt|giờ|vừa|lại|tự nhiên|mới"));
  no("woke-up", f.awake?.value !== "yes" || facts > 2 || has("(?:vẫn|còn|vẫn còn) (?:{adv} )*tỉnh|có mở mắt") || !has("lại|rồi|ra|giờ|vừa|mới|hồi tỉnh"));
  no("passed-out", f.awake?.value !== "no" || (facts > 1 && !(has("giờ|mới|vừa|lại") && !f.place)) || (!!f.happened && !has("giờ|lại (?:ngất|bất tỉnh|xỉu)")) || has("đang (?:họp|đá banh|học|ăn|chào)|ngủ"));
  no("vomits", has("(?:không|chưa|buồn) (?:{adv} )*(?:ói|nôn)"));
  no("got-worse", facts > 0 && !has("(?:nặng|tệ|xấu) hơn|càng"));
  no("got-better", facts > 1 || has("{not} (?:{adv} |thấy )*(?:đỡ|khá|ổn)") || !has("đỡ|khá|khoẻ|khỏe|ổn hơn|hồng hào|tỉnh táo|dễ chịu|dễ thở|dễ (?:{adv} )*hơn"));
  no("thing-out", !has("cục|miếng|hạt|hột|xương|kẹo|viên|dị vật|đồ ăn|thịt|đồng xu|hóc|nghẹn|khạc|sặc") || has("máu (?:{adv} )*(?:chảy|phun|ra)|(?:văng|rơi|rớt) (?:ra )?(?:khỏi|đường|xe)|gãy|vỡ|(?:hóc|mắc|nghẹn|kẹt) (?:{adv} |cục |miếng )*(?:hạt|hột|xương|kẹo|viên|dị vật)(?! ~3 ra)|thuốc"));
  no("fit-over", has("(?:không|chưa) (?:{adv} )*(?:ngừng|ngưng|hết|dừng) (?:{adv} )*(?:co )?giật|điện giật"));
  if (acts.has("fit-over") && !f.happened) f.happened = { value: ["seizure"], quote: line.quote(0, n) };
  const other = [...acts].filter((a) => a !== "yes" && a !== "no" && a !== "ok");
  if (acts.has("aed-coming")) acts.delete("helper-here");
  if (!facts && !other.length && !out.unknown.length && !acts.has("no") && has("cứu|nhanh|làm ơn|gấp|mau|cấp cứu|đến ngay|đến liền|xe qua|trời ơi|giúp|với|liền đi")) {
    acts.delete("ok");
    acts.add("help");
  }
}

/* -------------------------------------------------------------------- who */

const WHO = v("(?<p>ông|bà|ba|mẹ|bố|cha|chồng|vợ|anh|chị|chú|bác|dì|cậu|mợ|em|con|cháu|bé|bạn|người|cụ|cô|thằng|đứa|nhỏ|khách|nạn nhân|nó|sếp|thầy|hàng xóm|dượng|thím)(?: (?:trai|gái|nội|ngoại|rể|dâu|họ|ruột|bé|già|cụ|hàng xóm|bảo vệ|tài xế|khách|công nhân|đàn ông|đàn bà|phụ nữ|thanh niên|học sinh|cùng phòng|nhỏ|thợ|chồng|vợ|bán hàng|xe ôm|em|nhà))*(?: (?:tôi|em|con|cháu|mình|nhà tôi|nhà em|của em|của tôi|kia|này|ấy))?");

function whoVi(line: Line): { value: Who; i: number } | null {
  const good = line.all(WHO).filter((x) => {
    const one = x.j - x.i === 1;
    // "Chị ơi", "chú ơi": the one who is called, not the one who is ill.
    if (one && after(line, x.j, "ơi|ạ|à|nha|$")) return false;
    if (after(line, x.i, "em|con|cháu") && (one || after(line, x.i, "(?:em|con|cháu) (?:tôi|em|con|cháu|mình|nhà)(?! (?:trai|gái))"))) {
      if (one || !after(line, x.i, "con (?:tôi|em|mình)|cháu (?:tôi|em)")) return false;
    }
    if (one && before(line, x.i, "dạ|thưa|vâng|cảm ơn|cám ơn|chào|nhờ|với|cho|giúp|alo|ơi|nói")) return false;
    if (one && after(line, x.i, "ba (?:người|đứa|lần|phút|bốn)|người (?:lớn|ta|nóng|cứ|thì|lạnh)")) return false;
    if (one && after(line, x.i, "nhỏ|bạn") && x.i > 0) return false;
    return true;
  });
  const x = good[0];
  if (!x) return null;
  const male = after(line, x.i, "ông|ba|bố|cha|chồng|anh|chú|cậu|thằng|dượng") || inside(line, x.i, x.j, "trai|đàn ông");
  const female = after(line, x.i, "bà|mẹ|vợ|chị|dì|mợ|cô|thím") || inside(line, x.i, x.j, "gái|đàn bà|phụ nữ");
  return { value: { says: line.quote(x.i, x.j), sex: inside(line, x.i, x.j, "gái") ? "female" : male ? "male" : female ? "female" : null, grown: grownVi(line, x.i) }, i: x.i };
}

export { lineVi };
