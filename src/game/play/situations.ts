import { situation, type Answer, type Situation, type SituationChange, type Text, type Truth } from "@/call";
import { fullAddress, houseAt, type Address, type House } from "../places/address";
import type { EmergencyId } from "./types";

const t = (en: string, vi: string): Text => ({ en, vi });
type Means = Answer["means"];
const say = (en: string, vi: string, facts?: Means["facts"], ...acts: NonNullable<Means["acts"]>): Answer => ({ text: t(en, vi), means: { ...(facts && { facts }), ...(acts.length && { acts }) } });

/** In the game things change when they happen, not after so many sentences. This one never comes. */
const NEVER: SituationChange = { id: "never", after: Infinity, see: t("", ""), truth: {}, tells: [] };

const street = situation("street")!, table = situation("restaurant")!, crash = situation("crash")!;
const adult = (years: number): Truth["age"] => ({ years, group: "adult" });

/**
 * Where are you? The street, the number and what stands there, each time the true one first and then what one
 * could mix it up with: the street round the corner, the house next door, the shop on the other side.
 */
function where(a: Address, x: number, hard: boolean): Pick<Situation, "address"> & { asks: NonNullable<Situation["asks"]>; house: House } {
  const house = houseAt(a, x);
  // Whoever lies nearly in front of the next house is found there as well. Then it is no wrong answer.
  const elsewhere = a.houses.filter((h) => h !== house && (x < h.x0 - 0.4 || x > h.x1 + 0.4));
  const streetOf = (name: string): Answer => ({ text: a.said(name), means: { street: a.said(name) } });
  const numberOf = (n: string): Answer => ({ text: t(`Number ${n}`, `Số ${n}`), means: { number: n } });
  const nearTo = (shop: Text): Answer => ({ text: t(upper(shop.en), upper(shop.vi)), means: { near: shop } });
  const numbers = [...elsewhere.map((h) => h.number), ...a.beyond];
  return {
    house,
    address: { street: a.said(a.here), number: t(house.number, house.number), near: house.shop },
    asks: {
      // On hard both plates hang on the same pole, so both are to choose from.
      street: [a.here, ...(hard ? [a.corner, ...a.others.slice(0, 2)] : [a.corner, ...a.others])].map(streetOf),
      number: [house.number, ...numbers].map(numberOf),
      near: [house.shop, ...a.across].map(nearTo),
    },
  };
}
const upper = (s: string) => s[0].toUpperCase() + s.slice(1);

/** The three emergencies as somebody on the phone knows them, for whoever lies at x in this street. */
export function callAt(a: Address, emergency: EmergencyId, x: number, hard = false): Situation {
  const { house, address, asks } = where(a, x, hard);
  const place = fullAddress(a, house);
  const here = { address, stranger: true, changes: [NEVER] };
  switch (emergency) {
    case "cardiac-arrest":
      return {
        ...street, ...here, say: {}, asks,
        id: "game-arrest",
        better: t("I am at {place}. A man of about sixty has collapsed. He does not answer and only gasps now and then.", "Tôi ở {place}. Có chú khoảng sáu mươi tuổi ngã quỵ, gọi không trả lời, lâu lâu mới ngáp một cái."),
        who: t("a man", "một chú"),
        he: "chú ấy",
        truth: { place, happened: ["collapse"], awake: "no", breathing: "odd", people: 1, age: adult(60), bleeding: "none", danger: [] },
        // Nobody can know these from a distance. The run tells when somebody has looked.
        hidden: { awake: t("He does not react when you shake him.", "Lay mà chú ấy không phản ứng."), breathing: t("He gasps once, then his chest lies still.", "Chú ấy ngáp một cái rồi ngực im luôn.") },
      };
    case "choking":
      return {
        ...table, ...here, say: {}, asks,
        id: "game-choking",
        better: t("I am at {place}. A man of about thirty is choking on food. He is awake, but he cannot speak, cough or breathe.", "Tôi ở {place}. Có anh khoảng ba mươi tuổi mắc nghẹn đồ ăn. Còn tỉnh nhưng không nói, không ho, không thở được."),
        form: "m",
        who: t("a man", "một anh"),
        he: "anh ấy",
        truth: { place, happened: ["choking"], awake: "yes", breathing: "hard", people: 1, age: adult(30), bleeding: "none", danger: [] },
      };
    case "bleeding":
      return {
        ...crash, ...here, say: {},
        id: "game-crash",
        better: t("I am at {place}. A motorbike has crashed, two people are hurt. One is awake and bleeds heavily from the forearm. Motorbikes are still driving past us.", "Tôi ở {place}. Xe máy bị tai nạn, hai người bị thương. Một người còn tỉnh, cẳng tay chảy máu nhiều. Xe vẫn chạy sát bên."),
        who: t("a rider", "một anh chạy xe"),
        he: "anh ấy",
        truth: { place, happened: ["traffic", "bleeding"], awake: "yes", breathing: "yes", people: 2, age: adult(30), bleeding: "heavy", danger: ["traffic"] },
        asks: {
          ...asks,
          happened: [
            say("A motorbike has run into somebody", "Xe máy tông trúng một người", { happened: ["traffic"] }),
            say("A car has run over a bicycle", "Xe hơi cán trúng xe đạp", { happened: ["traffic"] }),
            say("Somebody has fallen off a ladder", "Có người té từ trên thang xuống", { happened: ["fall"] }),
            say("A pot of hot oil has tipped over", "Chảo dầu nóng đổ trúng người", { happened: ["burn"] }),
          ],
          bleeding: [
            say("A lot, it pours out of his forearm", "Nhiều lắm, máu ở cẳng tay tuôn ra", { bleeding: "heavy" }),
            say("A lot, it pours out of his leg", "Nhiều lắm, máu ở chân tuôn ra", { bleeding: "heavy" }),
            say("A little, a graze on his forehead", "Chút xíu thôi, trầy nhẹ ở trán", { bleeding: "some" }),
            say("Nothing, there is no blood anywhere", "Không có, không thấy máu ở đâu hết", { bleeding: "none" }),
          ],
          danger: [
            say("Motorbikes drive right past us", "Xe máy chạy sát bên tụi tôi", { danger: ["traffic"] }),
            say("Something is burning beside us", "Có lửa cháy ngay bên cạnh", { danger: ["fire"] }),
            say("A torn wire lies on the ground", "Có dây điện đứt nằm dưới đất", { danger: ["electricity"] }),
            say("Nothing, it is safe here", "Không có gì, ở đây an toàn", { danger: [] }),
          ],
        },
      };
  }
}

/**
 * What happens while somebody is on the line. The news has a button of its own beside the answers: whoever presses
 * it makes the dispatcher drop his question. What has come of it he then asks for, and one has to look again.
 */
export const CHANGES = {
  faints: {
    id: "faints", after: 0,
    see: t("His knees give way. He does not react any more.", "Anh ấy khuỵu gối và không còn phản ứng nữa."),
    truth: { awake: "no", breathing: "none" },
    tells: ["passed-out"],
    news: say("Wait, he has just passed out!", "Khoan, ảnh vừa bất tỉnh rồi!", undefined, "passed-out"),
  },
  out: {
    id: "out", after: 0,
    see: t("It has come out. He breathes.", "Đồ ăn văng ra rồi. Anh ấy thở."),
    truth: { awake: "yes", breathing: "normal" },
    tells: ["thing-out", "breathes-again"],
    news: say("Wait, it has come out!", "Khoan, đồ ăn văng ra rồi!", undefined, "thing-out"),
  },
  pale: {
    id: "pale", after: 0,
    see: t("Blood comes through the cloth. He has turned pale and answers slowly.", "Máu thấm qua khăn. Mặt anh ấy tái đi, trả lời chậm dần."),
    truth: { awake: "dazed" },
    tells: ["got-worse"],
    news: say("Wait, the blood comes through the cloth!", "Khoan, máu thấm qua khăn rồi!", undefined, "got-worse"),
  },
  machine: {
    id: "machine", after: 0,
    see: t("Somebody has brought a defibrillator.", "Có người đem máy sốc tim tới."),
    truth: {},
    tells: ["aed-here"],
    news: say("Wait, the defibrillator is here!", "Khoan, máy sốc tim tới rồi!", undefined, "aed-here"),
  },
  breathes: {
    id: "breathes", after: 0,
    see: t("He moves, and his chest rises by itself.", "Có nhúc nhích, ngực tự nhấp nhô."),
    truth: { breathing: "normal" },
    tells: ["breathes-again"],
    news: say("Wait, he is moving again!", "Khoan, nhúc nhích lại rồi nè!", undefined, "breathes-again"),
  },
} satisfies Record<string, SituationChange>;
