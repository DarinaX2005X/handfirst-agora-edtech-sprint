import type { FactId } from "../types";
import { numbersVi } from "./numbers";
import { inner, Line, split, unstutter, words, type Tok } from "./text";

/*
 * Vietnamese arrives in four shapes: with every tone mark, with wrong ones ("không thờ nữa", "chảy mấu"),
 * without any ("khong tho nua") and as chat shorthand ("ko tho dc"). The rules are written in real
 * Vietnamese. A word of a rule meets a word of the caller when
 *   - it is the same word,
 *   - the caller writes without marks and the letters are the same,
 *   - the caller's word has other marks and is no word of its own, so it can only be a mistake,
 *   - it is one of the mistakes that recognition is known to make (CONFUSED).
 * For this a word of the sentence is stored as "thở/tho", with a sign behind it: ? without marks, ! no word.
 */

export const strip = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").normalize("NFC");

/** Everyday words. They mean themselves and are never read as a misspelt other word. */
const KNOWN = new Set(
  `ai anh ái ải an ăn ân ấn án ẩn ánh ảnh ao áo ào ảo ba bà bá bả bã bạ bạc bác bạn bán bàn bản bám bắn bằng băng bẳng bảng báo bảo bao bão bay bày bảy bẫy bây bầy bấy bắt bắc bất bật bậc bé bè bẻ bẽ bể bế bên bến bền bệnh bếp bi bí bị bỉ bình bính bịnh biển biến biên biết biệt bò bó bỏ bố bộ bổ bơ bờ bở bơi bồi bối bội bóng bỏng bong bông bồng bỗng bống bổng bốn bồn bơm bớt bột bú bù bụ bụi bùn bụng bung bùng búng buồn buôn buông buồng bữa bưa bức bực bước bưởi bướm
  ca cá cà cả cạ các cách cạch cái cải cãi cam cám cảm cấm cầm cằm cặm can cán cạn cản cần cân cận cắn căn cặn cẳng càng cang canh cành cánh cảnh cạnh cao cáo cào cạo cảo cắt cát cạt cất cật cay cáy cày cây cấy cậy cha chà chả chạ chai chải chài chái chạy chảy cháy chày cháu chàu châu chậu chan chán chàn chân chăn chắn chẵn chặn chằn chanh chánh chát chất chật chặt chắt chăm chằm chậm chấm chạm chắc chặc chằng chẳng chặng chăng chè che chẻ chém chen chèn chén chết chệt chi chì chí chỉ chị chia chìa chiếc chiên chiến chiều chiếu chim chìm chín chính chỉnh chịu chịt cho chó chò chỗ chờ chợ chớ chở chọc chóc chồi chối chơi chọi chọn chòng chóng chống chồng chồm chộp chót chớt chui chúi chùi chùa chua chưa chứa chữa chuẩn chuẩn chục chúc chức chung chúng chủng chuối chuồn chuông chuồng chụp chút chuyến chuyện chuyển cô có cỏ cò cổ cố cỗ cơ cớ cờ cỡ co cọ cọc cóc cốc cộc cọng còng công cống cộng cổng cõng coi còi cõi cối cỗi cởi con còn cỏn cơn cồn cốn cơm cùi củi cục cúc cực cũ cú củ cu cụ của cua cùa cửa cứa cưa cung cúng cùng cũng cuộc cuốn cuộn cuối cưới cười cưỡi cướp cứng cứ cử cừ cứu cựu cửu cừu
  da dạ dà dã dài dai dại dãi dải dám dan dàn dán dân dần dẫn dặn dâng dao dạo dạy dày dây dậy đã đá đà đả đạc đặc đại đai đài đái đãi đàm đám đảm đạm đầm đấm đậm đẫm đang đáng đàng đảng đắng đằng đặng đăng đánh đành đạo đáo đảo đào đạp đáp đập đắp đất đắt đặt đạt đâu đầu đậu đấu đẩu đau đáu đây đấy đầy đẩy đậy dễ dê dế để đẻ đè đẽ đề đệ đêm đếm đệm đen đèn đến đền đều đêu đi đì đĩ điếc điện điên điền điển điểm điệm điếm điều điểu điệu đinh đình đính định đỉnh đó đỏ đò đo đồ đổ đỗ độ đô đố đỡ đơ đờ đớ đợ đoạn đoàn đoán đọc độc đốc đội đợi đời đới đổi đối đồi đói đòi đôi đời đón đòn đơn đớn đồn đốn độn đồng đông động đống đóng đứa đưa đứng đừng đựng đúng đụng đùng đức đứt đực đuối đuổi đuôi đùi đui dư dự dữ dứa dưa dựa dừa du dù dụ dùng dung dụng dừng dũng dưới dượng dương dưỡng đường đượng được đước duột
  e em ém êm ế é ép ếch gà gã gạ gái gãi gan gàn gần gân gạo gào gáo gạch gác gấp gặp gập gắt gặt gật gãy gầy gáy gẫy gây gậy ghê ghế ghẻ ghé ghi ghì gì gỉ gia già giá giả giã giặc giấc giải giãi giảm giám gian giàn giản gián giận giặt giật giấy giây giầy giày giết gió giỏ giỗ giờ giơ giờ giỏi giới giọng giống giông giòng giọt giúp giữ giữa giường gò gõ gỗ gọi gói gỏi gối gội gọn gọng góp gộp gót gốc góc gục gửi gùi gừng gươm gương
  ha hà há hả hạ hạc hai hái hài hải hại hạt hát hấp hắt hắc hằm hầm hẻm hàng hãng háng hạng hành hạnh hào hao hão hạo hay hây hậu hầu hẹn hèn hen hết hệt hễ hẹp hét hì hỉ hí hiền hiện hiên hiến hiểm hiếm hiểu hiếu hiệu hình hít ho hò hó hồ hố hô hổ hộ họ hỏ hơ hở hờ hợ hoa hoá hoà hoả hoạ hóa hòa hỏa họa hoài hoại hoàn hoạn hoàng hoảng hoang học hóc hốc hộc hỏi hói hôi hồi hội hối hổi hơi hời hợi hom hôm hòm hỏm hôn hồn hỗn hơn hờn hồng hông hỏng họng hổng hộp họp hớp hợp hốt hột hớt hư hứ hừ hú hù hũ hủ huấn huệ hung hùng húng hút hụt huy huyện huyết huýt hứng hưng hướng hương hưởng
  ít in im ì ị kê kế kể kề kệ kẻ kẽ kè kém kèm kéo kẹo kèo kẹp kẹt két kết kêu kệt khá khả khà khác khạc khách khắc khám khảm khan khàn khăn khẳng kháng khao khảo khát khát khắp khâu khẩu khất khẽ khe khé khét khen khi khí khỉ khích khiêng khiến khiếp khít khịt kho khó khò khổ khô khố khờ khoa khoá khóa khoai khoái khoan khoản khoảng khoang khoe khoẻ khỏe khỏi khói khôi khối khởi khơi khóc khọt khốc khô không khổng khống khu khú khụ khúc khục khung khuya khuyên khuỵu khuỷu kia kích kịch kịp kiếm kiểm kiệm kiến kiên kiếp kiệt kiết kiểu kiệu kìa kín kinh kính kình ký kỹ kỳ kỷ kĩ kì kí
  la lá là lả lã lạ lái lại lai lãi lạnh lành lánh làm lắm lấm lầm lẫm lâm lan làn lán lân lần lẫn lấn lận lăn lặn lặng lằng lắng lăng láng làng lạng lang lao lão lạo láo lát lạt lắt lật lất lầu lâu lậu lẩu lau láu lấy lây lầy lẩy lẫy lạy lay láy lên lền lé lè lẻ lẽ lẹ lệ lễ lê lề lết lệch liên liền liễn liếm liệm liệt liếc liệng liều liễu liệu lịm linh lình lính lĩnh lít lìa lia líu lịu lo lò ló lỗ lộ lố lồ lô lỡ lờ lớ lơ lòi lối lội lỗi lời lợi lôi lồi lọc lóc lộc lốc lớn lợn lộn lớp lợp lõm lỏng lòng lóng lông lồng lộng lũ lú lù lụa lúa lùa lửa lựa lừa lứa lưa lúc lục lực lui lùi lụi lung lũng lùng lủng lưng lửng lượng lượt lướt lương lười lưỡi lưới luôn luồn luống luộc luật luận luyện lưu lữ lụt lút
  ma má mà mạ mả mã mai mái mài mải mại màn mạn mán man mãn mặn mắn màng màng mạng mang máng mắng măng mặt mắt mất mật mặc mắc máy mấy may mày mây mậy mẩy màu mẫu mẩu mậu máu mau mẻ mé mè mẹ mẽ me mê mề mệ mế mền mềm mém men mèo mèo méo mệt mét mết mi mí mì mỉ mị miền miễn miệng miếng miệt miết miếu mỉm mím mìn mình minh mò mó mỏ mồ mô mộ mổ mỗ mỡ mở mơ mớ mờ mợ mọc móc mộc mốc mới mời mỏi mọi mỗi môi mồi mòi mối mơi mon món mòn môn mồm mông mỏng mong móng mộng một mốt mọt mớt mùa mua múa mưa mủ mũ mù mụ mục mực mức mùi mũi múi mười muội muối muỗi mươi muộn muốn mượn mướt mừng mứt mút mụt
  na ná nà nả nách nài nại nải nam nấm nằm nắm năm nặm nàn nạn nản nàng nắng nặng năng nâng nạng nao nào não náo nát nạt nảy nẩy này nay nấy nấu nâu nạc nấc nặc né nè nẻ nê nể nên nền nện nén ném nếm nét nếu ngã ngả ngà ngạ ngài ngại ngãi ngái ngạc ngách ngạch ngàn ngán ngăn ngắn ngang ngành ngạnh ngạt ngát ngắt ngất ngay ngày ngáy ngây ngấy ngầy ngậm ngắm ngẫm ngấm ngầm ngáp ngập ngắc ngã ngẩng nghe nghé nghề nghệ nghẹn nghen nghẽn nghỉ nghĩ nghi nghì nghìn nghiêm nghiện nghiệp nghiêng nghiến nghịch ngó ngõ ngỏ ngò ngô ngố ngộ ngỗ ngơ ngờ ngỡ ngớ ngoài ngoại ngoái ngoan ngoáp ngoặt ngọc ngọt ngón ngon ngọn ngộn ngồi ngôi ngói ngòi ngợi ngơi ngồn ngộp ngớp ngột ngớt ngóng ngọng ngổng ngủ ngụ ngu ngũ ngừa ngửa ngứa ngựa ngực ngục ngược ngừng ngưng ngửi người nguội nguồn nguy nguyên nguyền nguyện nha nhà nhả nhã nhá nhạc nhắc nhấc nhai nhái nhài nhại nhãi nhảm nhàm nhám nhãn nhàn nhạn nhân nhận nhấn nhẫn nhắn nhăn nhẵn nhanh nhánh nhành nhao nhào nhão nhạo nháo nhát nhạt nhặt nhất nhật nhảy nháy nhậy nhầy nhậu nhau nháu nhe nhẹ nhé nhẽ nhè nhen nhẹn nhện nhí nhì nhỉ nhị nhiệt nhiêu nhiều nhiệm nhiễm nhiên nhìn nhịn nhịp nhíp nho nhỏ nhọ nhó nhổ nhỗ nhờ nhớ nhỡ nhơ nhọc nhóc nhoè nhói nhồi nhóm nhọn nhốt nhột nhốt nhúc nhục nhức nhũ nhủ nhú như nhu nhừ nhữ nhựa nhưng nhúng nhừng những nhược nhượng nhường nhuộm nhún nhúm nhút ni nỉ nia niềm niên niết niêu nín ninh nịt nó nò nỏ nọ nổ nỗ nộ nồ nở nợ nơ nỡ nói nòi nỏi nổi nối nội nôi nồi nỗi nơi nới nọc nóc nốc nọng nóng nòng nông nồng nòn non nón nôn nốt nọt núi nữ nữa nửa nưa nức nực nước nương nướng nứt nút nuốt nuôi nuông ý
  ó ò ọ ổ ố ồ ô ở ơ ớ ờ ỡ ợ ốc ọc óc ói oi ỏi ối ôi ổi ơi ới ốm ôm om on ổn ơn ồn òn ông ống ổng ong óng ọp ốp ớt ót phá phà phả pha phạm phẩm phạt phát phân phần phấn phận phẫn phấn phải phai phái phăng phẳng phe phè phép phì phí phi phỉ phía phiên phiến phiền phiếu phim phin phình phím phó phò phố phổ phô phở phơ phớ phòng phỏng phóng phong phồng phổi phơi phối phôi phục phúc phụ phu phú phù phủ phũ phun phùn phút phụt phức phước phượng phương phường
  qua quá quà quả quạ quai quái quải quan quán quản quăn quẩn quần quân quận quấn quang quãng quăng quành quanh quảnh quạt quát quặt quất quậy quầy quấy quẫy que què quê quế quệ quen quên quét quẹt quẹo quệt quốc quy quý quỳ quỹ quỷ quỵ quyền quyết quyển quyên quyến
  ra rã rạ rá rà rách rạch rác rắc rắn rán ràng ráng răng rằng rặng rảnh rành rao rào ráo rạo ráp rập rất rát rạt rau râu rầu rẫy rẻ rẽ rè rế rể rễ rề rên rền réo rét rết rẹt riêng rỉ rì rít rịt rò rõ ró rổ rỗ rồ rộ rờ rỡ rớ rơ rọc róc rốc rồi rối rỗi rơi rời rợi rọi rói ròi rọn rớm rơm rợn rộn rón rong ròng rống rộng rỗng rồng rọt rót rốt rột rớt rợt rủ rũ rú ru rù rụ rùa rửa rữa rựa rục rúc rực rui rủi run rún rung rụng rừng rưng rước rượi rượu ruột ruồi ruộng rút rụt ruỗi
  sa sà sá sả sạ sách sạch sai sải sãi sài sau sáu sấu sâu sàn sản san sạn sẵn sân sần săn sắn sáng sàng sang sảng sắng sặc sắc sắm sấm sắp sập sấp sát sạt sắt sất say sảy sấy sây sẩy se sẽ sẻ sẹ sẹo sét sề sệ sên sến sểnh sĩ sỉ sì sinh sính sình so sò sọ sổ số sồ sô sở sợ sơ sờ sớ sọt sót sốt sột sớt sỏi sói sói sôi sồi sối sới sợi sởi sóc sọc sốc sộc sớm sơm sơn sờn són sòn sống sông sổng song sòng sóng sự sư sử sứ sừ sữ sửa sữa sứa sưa súc sục sức sung súng sùng sưng sừng sững suối suốt suýt suy sủi sùi sụi sụn sụp sút sụt
  ta tá tà tả tạ tai tài tái tải tại tãi tái tám tạm tắm tấm tâm tầm tăm tẩm tan tàn tán tản tạn tận tần tấn tân tẩn tăng tặng tầng tầng tạng tang táng tàng tảng tảnh tanh tánh tào táo tạo tảo tao tạp tập tấp tắp tắt tát tạt tất tật tắc tấc tay tây tày táy tẩy tấy té tè tẽ tẻ tê tế tề tệ tể tẹt tên tến tết tệt tham thảm thám thàm thăm thắm thẳm thấm thẫm thậm thầm thâm tha thà thả thá thái thải thai thắc thác thạc thạch thách than thán thản thân thần thận thẩn thằn thăn thang tháng thàng thắng thẳng thằng thăng thành thánh thanh thảnh thao tháo thảo thạo thấp tháp thập thắp thật thất thắt thay thấy thầy thấu thẩy the thẻ thẽ thé thể thế thề thệ thêm thềm thèm then thẹn thét thêu thi thì thí thị thỉ thìa thiên thiền thiện thiến thiệt thiết thiệp thiếp thiếu thiểu thiều thìn thình thính thỉnh thịnh thích thịt thít tho thọ thò thó thỏ thô thổ thồ thố thờ thở thơ thợ thớ thỡ thọc thoi thói thỏi thòi thôi thổi thối thời thới thơi thoát thoáng thoang thoải thoại thoả thỏa thôn thốn thộn thông thống thồng thóp thớt thốt thót thọt thu thù thú thủ thụ thua thùa thuê thuế thuốc thuộc thuở thuổng thuyền thuyết thùng thủng thúng thung thư thứ thử thự thừa thưa thứa thực thức thước thưởng thương thường thượng ti tí tì tỉ tị tỷ tỉa tía tia tích tịch tiếc tiệc tiệm tiêm tiềm tiền tiên tiến tiện tiễn tiếng tiếp tiết tiệt tiêu tiểu tiếu tiều tim tím tìm tin tín tịn tỉnh tính tình tĩnh tinh tịnh tít tịt to tò tỏ tó tổ tố tồ tô tộ tờ tớ tơ tợ toa toà tòa toả tỏa toác toạc toán toàn toan toáng tóc tóp tóe toé toẹt tóm tôm tốn tồn tổn tôn tông tống tồng tổng tới tôi tối tồi tội tơi tời tới tỏi tòi tốc tộc tột tốt tớt trà trá trả tra trách trạch trái trải trại trai trám trăm trầm trạm tràn trán tràn trần trân trận trắng trăng tráng trạng trang tràng tranh tránh trao trào tráo trát trắc trật trặc trau trâu trầu tre trẻ trẽ tré treo trèo trẹo tréo trên trệt trễ trề trệ trếch trì trí trị tri trĩ triền triển triệt triệu triều trinh trình trịnh trích trịch trò trỏ trọ trổ trố trộ trở trợ trơ trớ trờ trọc tróc trốc trộc trôi trồi trỗi trối trội trời trói trọi tròi tròn trọn trộn trốn trơn trờn trông trồng trống trọng trong tròng tróng trót trốt trớt trù trú trụ trừ trữ trứ trưa trực trúc trước trượt trường trưởng trương trướng trúng trùng trung trủng trục trút trụt truyền truyện truy tử tứ tự tư từ tu tù tú tủ tụ tựa tua tủa tuần tuấn tuân tuất tuệ tui tủi tụi túi túc tục tức tung tùng tụng túng tủng từng tưng tuổi tuối tươi tưới tuyến tuyên tuyệt tuyết tuột tuốt tương tường tưởng tượng tướng tượng tụt tút tuy tuỳ tùy tuỷ tủy
  ủ ú ù u ụ ưa ừa ức ực ủi úi ung ùng ứng ưng ước ướt ươm ướm ương uống uốn uổng uy úp út uỷ ủy va và vá vả vã vạ vác vách vạch vài vai vải vại vái vàm vạm vấn vẫn vận vân vần vẩn vặn vạn ván văn vằn vắn vàng vang váng vãng vắng vâng văng vẳng vành vanh vào vạt vát vặt vắt vật vất vất vay vảy váy vây vấy vẩy vậy vẫy ve vé vè vẻ vẽ vẹo vẹt vét vẹn vén về vê vế vệ vết vệt vì vi ví vị vỉ vĩ via vỉa việc viết việt viện viên viền viễn viêm vị vinh vĩnh vịnh vít vịt vỏ vò võ vó vọ vỗ vô vồ vố vỡ vợ vờ vở vớ vỡ vơ vóc vọc vốc vọi vòi vói với vời vợi vơi vôi vội vồi vốn vớt vợt vọt vót vong vòng võng vọng vồng vụ vú vũ vù vu vua vừa vữa vựa vui vùi vụt vút vực vung vùng vụng vững vừng vườn vướng vương vượng vượt vuốt vuông
  xa xá xà xả xã xạ xác xạc xách xạch xài xam xám xàm xạm xâm xấm xanh xăng xẻ xe xé xẹ xẹt xét xem xen xẻng xẻo xéo xẹo xếp xệ xì xi xí xỉ xị xích xịch xiếc xin xỉn xinh xíu xỉu xịu xiu xít xịt xó xỏ xỏ xò xô xổ xố xộ xơ xớ xờ xợ xoa xóa xoá xoã xõa xoài xoay xoáy xoắn xoăn xoong xóc xốc xộc xóm xồm xôm xong xông xống xổng xối xôi xơi xới xớt xót xoẹt xu xú xù xụ xưa xứ xử xừ xứa xúc xức xui xúi xuất xuân xuống xuồng xương xưởng xướng xưng xứng xung xúm xụm xun xút xụt xuỵt xuyên yên yến yếu yêu yểu ỷ ỳ`.split(/\s+/),
);

/** Mistakes of recognition and of the hand that make another real word. */
const CONFUSED: Record<string, string> = {
  thở: "thờ thớ thợ thỡ", máu: "mấu mẩu màu mậu mầu", ngất: "ngắt ngấc ngắc ngác", giật: "dật giặt giựt rật", xỉu: "sỉu xỉủ xìu", sốc: "sốt xốc sóc", tỉnh: "tĩnh", gãy: "gẫy gảy gãi", suyễn: "suyển suyến",
  quỵ: "quị quy", đuối: "đuổi đúi", nước: "nướt nướng", bỏng: "bổng", phỏng: "phổng", hóc: "hốc hoc", đứt: "đức", dị: "vị di", choáng: "choán", sưng: "xưng", rết: "rếch", ngừng: "ngưng", ngưng: "ngừng", dây: "giây",
};
for (const list of Object.values(CONFUSED)) for (const w of list.split(" ")) KNOWN.add(w);

/** Chat shorthand and the words of the regions. */
const SHORT: Record<string, string> = {
  ko: "không", k: "không", hok: "không", hông: "không", hổng: "không", hỏng: "không", hem: "không", kg: "không", kh: "không", khg: "không", kô: "không", nỏ: "không", hong: "không", khum: "không",
  dc: "được", đc: "được", đuoc: "được", dk: "được", r: "rồi", ròi: "rồi", rùi: "rồi", gòi: "rồi", z: "vậy", rứa: "vậy", dậy_: "vậy", vầy: "vậy", bme: "bố mẹ", ng: "người", ngừi: "người", vk: "vợ", ck: "chồng", e: "em", a: "anh", c: "chị",
  j: "gì", bn: "bạn", sđt: "số điện thoại", sdt: "số điện thoại", đt: "điện thoại", dt: "điện thoại", qtroi: "quá trời", lun: "luôn", chừ: "giờ", bh: "bây giờ", bgio: "bây giờ", eng: "anh", tui: "tôi", tau: "tôi", choa: "tôi",
  ổng: "ông", bả: "bà", ảnh: "anh", vô: "vào", zô: "vào", zo: "vào", nhìu: "nhiều", vs: "với", bv: "bệnh viện", cc: "chung cư", thiệt: "thật", bịnh: "bệnh", mồm: "miệng", oke: "ok", okie: "ok", okay: "ok", okê: "ok", mún: "muốn", bik: "biết", bít: "biết", bit: "biết",
  tới: "đến", nhen: "nha", nghen: "nha", nhé: "nha", nhớ_: "nha", hen_: "nha", ak: "à", ah: "à", uh: "ừ", uhm: "ừ", ừm: "ừ", mệ: "bà", mạ: "mẹ", má: "mẹ", bầm: "mẹ", tía: "bố", ngộp: "ngạt", té: "ngã", rớt: "rơi", lầu: "tầng", heo: "heo", kêu_: "gọi", dọt: "chạy", cúp: "tắt", bựa: "bữa", lẹ: "nhanh", mau_: "nhanh",
};
/** Without marks these are ambiguous, so the shorthand only counts when the rest of the text has none either. */
const SHORT_BARE: Record<string, string> = { te: "té", ma: "mà", oi: "ơi", u: "ừ" };

/** Words that are right without a mark. In a text with marks they mean themselves. */
const BARE = new Set("ba ma ta ca la da ra xa tay hai hay hoa nam nay ngay mai may sai sau dau con cho cha em anh tim tin xe che me toi mau nhau cau lau thau bay cay say an in on van than tan can lan ban khi chi thi nhi gi di ly to tu cu thu ho lo no so co mo bo do vo kho nho cao dao bao sao rao vao bong phong hong long trong xong dong sung chung cung hung dung tung xuong nghe che khe ve te ke oi roi moi noi ngoi hoi tai cai thai dai sai lai hen den ben quen ten tien lien nghien hoai xoay may tuong thuong duong dang mang sang hang khang nang nhanh canh xanh lanh cam nam lam tam ham gan ga gas xi quanh ngang cua mua chua tua thua xua bia kia chia lia thue hue thoi doi troi choi hot hoc sac cap tap bi mi vi ti si nga pha gia qua hoa khoa toa".split(" "));

const LETTERS = /^\p{L}+$/u;

function store(k: Tok, word: string, toned: boolean): Tok {
  if (!LETTERS.test(word)) return { ...k, t: word };
  const base = strip(word);
  let sign = "";
  if (word === base) sign = !toned || !BARE.has(word) ? "?" : "";
  else if (!KNOWN.has(word)) sign = "!";
  return { ...k, t: `${word}/${base}${sign}` };
}

export function lineVi(raw: string, asked: FactId | null): Line {
  const list = numbersVi(split(raw), asked);
  const letters = list.filter((k) => LETTERS.test(k.t));
  const marked = letters.filter((k) => k.t !== strip(k.t)).length;
  const toned = letters.length > 0 && marked / letters.length > 0.3;
  const out: Tok[] = [];
  list.forEach((k, i) => {
    const next = list[i + 1]?.t ?? "";
    const before = strip(list[i - 1]?.t ?? "");
    const digit = /^\d/;
    let w = k.t;
    if (/^h[oô]ng$/.test(w) && /^(xuong|ben|vung|gay|trong|co|nghen|hoc)$/.test(before)) w = w === "hông" ? "hông" : "họng";
    else if (w === "t" && digit.test(list[i - 1]?.t ?? "")) w = "tuổi";
    else if (w === "p" && digit.test(next)) w = "phường";
    else if (w === "q" && digit.test(next)) w = "quận";
    else if ((w === "k" || w === "a" || w === "c" || w === "e") && (k.glued || digit.test(next) || (k.cap && /^(toa|khu|block|lo|nha|lop)$/.test(before)))) w = k.t;
    else if (w === "tới" && /(nay|sang|chieu|toi)$/.test(before)) w = "tới";
    else if (w === "má" && /^(ke|ap|hai|go)$/.test(before)) w = "má";
    else if (w === "lẹ" && next === "lẹ") w = "nhanh";
    else if (w in SHORT) w = SHORT[w];
    else if (!toned && w in SHORT_BARE && !(w === "ma" && before === "") && !(w === "te" && next === "bao")) w = SHORT_BARE[w];
    if (w === "té") w = "ngã";
    for (const x of w.split(" ")) out.push(store(k, x, toned));
  });
  return new Line(raw.normalize("NFC"), unstutter(out));
}

/** The word itself, without the letters behind the stroke. */
export const bare = (t: string) => t.replace(/\/.*$/, "");

/* ------------------------------------------------------------- the rules */

const PART: Record<string, string> = {
  not: "không|chưa|chẳng|chả|đâu có|không có|không hề|không còn|chưa thấy",
  adv: "rất|quá|lắm|đang|vẫn|còn|vẫn còn|cũng|đã|vừa|mới|bị|tự nhiên|tự dưng|hơi|hết|luôn|cứ|đều|thì|là|nó|ông|bà|ba|anh|chị|cô|ấy|tôi|em|con|lại|được|hoàn toàn|cả|mà|rồi|nữa|giờ|bây giờ|thật|ghê|dữ|này|kìa|kia|đó|nè|ạ|à|á|nha|luôn luôn|mẹ|bố|người",
  kin: "ông|bà|ba|mẹ|bố|cha|chồng|vợ|anh|chị|chú|bác|dì|cậu|mợ|nó|bé|bạn|người|cụ|cô|thằng|đứa|khách|nạn nhân|thím|nhỏ|cháu|em|con|sếp|thầy|dượng|mình|con em|em bé|cu|nhóc",
  body: "đầu|tay|chân|cổ|lưng|bụng|ngực|mặt|miệng|mũi|tai|hông|vai|gối|đùi|xương|ngón|ngón tay|da|mắt cá|xương sườn|sườn|cẳng|cẳng chân|bàn chân|bàn tay|cánh tay|khuỷu|hàm|răng|đầu gối|cổ tay|cổ chân|trán|gáy|mắt|họng|xương đùi|xương hông|vùng kín|mông",
  lot: "nhiều|quá trời|quá chừng|đầm đìa|xối xả|bê bết|tùm lum|khắp|lênh láng|lai láng|thành tia|phun|ào ào|ồ ạt|quá nhiều|ghê|ghê lắm|kinh khủng|khủng khiếp|ướt|đẫm|be bét|thành vũng|mãi|hoài|không cầm|không ngừng|không dứt|dữ|dữ lắm|ròng ròng|xịt|tuôn|từng đợt|như suối|cả vũng",
};

function meet(word: string): string {
  const base = strip(word);
  const more = CONFUSED[word] ? `|(?:${CONFUSED[word].split(" ").join("|")})/[^/ ]+` : "";
  return word === base ? `(?:${word}/${base}[?!]?|[^/ ]+/${base}!${more})` : `(?:${word}/${base}[?!]?|${base}/${base}\\?|[^/ ]+/${base}!${more})`;
}

const made = new Map<string, RegExp>();
/** A pattern in real Vietnamese becomes one that also meets the words without marks and with wrong ones. */
export function v(source: string, end: "" | "before" | "after" = ""): RegExp {
  const key = end + source;
  let re = made.get(key);
  if (!re) {
    let s = source;
    for (let k = 0; k < 4 && /\{[a-z]+\}/.test(s); k++) s = s.replace(/\{([a-z]+)\}/g, (all, n: string) => (n in PART ? `(?:${PART[n]})` : all));
    s = s.replace(/\\[a-zA-Z]|\(\?<[a-z]+>|\[[^\]]*\]|\p{L}+/gu, (x) => (/^[\\([]/.test(x) ? x : meet(x)));
    re = !end ? words(s) : new RegExp(end === "before" ? `(?<= )(?:${inner(s)}) ?$` : `^ (?:${inner(s)})(?:(?= |$)|(?<= ))`);
    made.set(key, re);
  }
  re.lastIndex = 0;
  return re;
}

/** Whether these words stand directly in front of token i. */
export function before(line: Line, i: number, source: string): boolean {
  return v(source, "before").test(` ${line.words(Math.max(0, i - 7), i)}`);
}
/** Whether these words begin at token j. */
export function after(line: Line, j: number, source: string): boolean {
  return v(source, "after").test(` ${line.words(j, Math.min(line.toks.length, j + 8))} `);
}
/** Whether the words from i to j contain this. */
export function inside(line: Line, i: number, j: number, source: string): boolean {
  return v(source).test(` ${line.words(i, j)} `);
}
