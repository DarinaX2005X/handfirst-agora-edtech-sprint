import type { Text } from "@/lessons/types";

const t = (en: string, vi: string): Text => ({ en, vi });

/** What is said differently in Rua da Graça. Everything else people say in both places. */
export const LISBON = {
  W: {
    askAed: t("Fetch the defibrillator from the wall", "Lấy máy sốc tim treo trên tường"),
    yesMetro: t("The one beside the pharmacy, I see it!", "Cái cạnh nhà thuốc đó hả, thấy rồi!"),
    pharmacyNo: t("It hangs outside on our wall! Take it!", "Nó treo ngoài tường đó! Lấy đi!"),
    callerWrong: t("Hello, 112? Rua da Graça, number 69...", "Alô, 112 hả? Đường Rua da Graça, số 69..."),
    callerRight: t("Rua da Graça, number 96, in front of the pastelaria. They are coming!", "Rua da Graça, số 96, trước tiệm bánh. Họ tới liền!"),
    callerLate: t("They cannot find us! What is the number? 96! Ninety-six!", "Họ kiếm không ra! Số mấy? 96! Chín mươi sáu!"),
    correct: t("No! Number 96!", "Không phải! Số 96!"),
    meGrill: t("The tram is on the other side, and nothing is loose here. I can go to him.", "Xe điện ở phía bên kia, ở đây không có gì hở. Tới được."),
    daughterHistory: t("High blood pressure. He takes pills for it. This morning his chest hurt.", "Ba em cao huyết áp, có uống thuốc. Hồi sáng ba kêu đau ngực."),
  },
  A: {
    crash: t("The wheel slips on the tram rail", "Bánh xe trượt trên đường ray"),
    meTraffic: t("They come straight at us. Somebody has to stop the traffic.", "Xe chạy thẳng vô đây. Phải có người chặn xe lại."),
    sellerScream: t("Aaah! My foot! My foot! My oranges!", "Á! Chân tui! Chân tui! Cam của tui!"),
  },
  NAMES: {
    cook: t("The woman from the pastelaria", "Chị ở tiệm bánh"),
    granny: t("The woman in black", "Bà mặc đồ đen"),
    mechanic: t("The man who lays the stones", "Anh lát đá vỉa hè"),
    elder: t("The old man with the cap", "Ông cụ đội mũ"),
    driver: t("The courier", "Anh giao hàng"),
    seller: t("The woman with the oranges", "Cô bán cam"),
    filmer: t("The tourist with the phone", "Du khách cầm điện thoại"),
    eater: t("The man in green", "Anh áo xanh lá"),
    phone: t("Emergency 112", "Cấp cứu 112"),
  },
  place: t("Rua da Graça, Lisbon, a morning in June", "Rua da Graça, Lisbon, một sáng tháng Sáu"),
  address: t("96 Rua da Graça, next to the pharmacy", "số 96 Rua da Graça, cạnh nhà thuốc"),
} as const;
