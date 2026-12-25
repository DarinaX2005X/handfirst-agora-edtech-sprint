import { ADVICE, type AdviceId } from "../advice";
import { said, text } from "../say";
import type { Advice } from "../types";
import type { ActId, EmergencyId, StateId } from "./types";

/** What people around shout. Most of it is wrong, some of it is right, and the player has to tell. */
export interface Shout extends Advice {
  /** False: do not do it. True: a good idea from the crowd. */
  good: boolean;
  /** The act it asks for, when there is one. */
  act: ActId | null;
  emergencies: readonly EmergencyId[];
  states: readonly StateId[];
}

const ARREST: StateId[] = ["unresponsive-gasping", "unresponsive-not-breathing"];
const DOWN: StateId[] = ["unresponsive-unchecked", ...ARREST];
const ALL: EmergencyId[] = ["cardiac-arrest", "choking", "bleeding"];
const HEART: EmergencyId[] = ["cardiac-arrest"];
const CHOKING: EmergencyId[] = ["choking"];
const BLEEDING: EmergencyId[] = ["bleeding"];
const WOUND: StateId[] = ["awake-bleeding", "awake-bleeding-through", "awake-pale-confused", "bleeding-held"];

const wrong = (id: AdviceId, act: ActId | null, emergencies: EmergencyId[], states: StateId[]): Shout => ({ ...ADVICE[id], good: false, act, emergencies, states });

const good = (shout: Omit<Shout, "good">): Shout => ({ ...shout, good: true });

export const SHOUTS: readonly Shout[] = [
  wrong("dont-touch", null, HEART, DOWN),
  wrong("still-breathing", null, HEART, ["unresponsive-gasping"]),
  wrong("prick-fingers", "prick-fingers", HEART, DOWN),
  wrong("rub-oil", "rub-oil", HEART, DOWN),
  wrong("give-water", "give-water", HEART, [...DOWN, "unresponsive-breathing"]),
  wrong("spoon-between-teeth", "put-something-between-teeth", HEART, ["unresponsive-unchecked", "unresponsive-gasping"]),
  wrong("take-my-motorbike", "ride-to-hospital-on-motorbike", ALL, ARREST),
  wrong("broken-ribs", null, ALL, ARREST),
  wrong("sit-him-up", "sit-up", HEART, DOWN),
  wrong("feel-the-pulse", "check-pulse", ALL, ARREST),
  wrong("only-doctors", null, HEART, ARREST),
  wrong("wet-ground", null, HEART, ARREST),
  wrong("cover-her", null, HEART, ARREST),
  wrong("only-fainted", "splash-water", HEART, ["unresponsive-unchecked"]),
  wrong("only-drunk", "leave", HEART, ["unresponsive-unchecked"]),
  wrong("too-late", "leave", ALL, ARREST),
  wrong("take-a-rest", null, ALL, ARREST),
  wrong("leave-on-back", null, HEART, ["unresponsive-breathing"]),
  wrong("drink-it-down", "give-water", CHOKING, ["awake-coughing", "awake-cannot-cough"]),
  wrong("swallow-rice", null, CHOKING, ["awake-coughing", "awake-cannot-cough"]),
  wrong("finger-in-mouth", "blind-finger-sweep", CHOKING, ["awake-cannot-cough", ...ARREST]),
  wrong("stroke-the-chest", null, CHOKING, ["awake-coughing", "awake-cannot-cough"]),
  wrong("hold-upside-down", null, CHOKING, ["awake-cannot-cough"]),
  wrong("pat-gently", null, CHOKING, ["awake-cannot-cough"]),
  wrong("squeeze-while-coughing", "abdominal-thrusts", CHOKING, ["awake-coughing"]),
  wrong("squeeze-pregnant-belly", "abdominal-thrusts", CHOKING, ["awake-cannot-cough"]),
  wrong("squeeze-baby-belly", "abdominal-thrusts", CHOKING, ["awake-cannot-cough"]),
  wrong("no-hospital", null, CHOKING, ["choking-cleared"]),
  wrong("tobacco-on-wound", "put-something-on-wound", BLEEDING, WOUND),
  wrong("pull-it-out", "remove-object", BLEEDING, WOUND),
  wrong("let-me-see", null, BLEEDING, WOUND),
  wrong("loosen-tourniquet", "loosen-tourniquet", BLEEDING, ["bleeding-held", "awake-pale-confused"]),
  wrong("rinse-it-first", "rinse-wound", BLEEDING, ["awake-bleeding"]),
  wrong("tie-it-off-at-once", "tourniquet", BLEEDING, ["awake-bleeding"]),
  wrong("just-raise-it", "lift-limb", BLEEDING, ["awake-bleeding"]),

  good({
    id: "machine-at-the-station", who: "passer-by", act: "send-for-aed", emergencies: HEART, states: DOWN,
    shout: text("There is a defibrillator in the metro station!", "Dưới ga metro có máy sốc tim đó!"),
    reply: text("Run and bring it, please.", "Anh chạy xuống lấy giùm em với."),
    why: said("The sooner the machine is here, the better. In Ho Chi Minh City machines have been given to Metro line 1.", "Có máy càng sớm càng tốt. Ở TP.HCM, tuyến Metro số 1 đã được trao máy.", "erc-everyone", "metro-aed"),
  }),
  good({
    id: "phone-on-speaker", who: "passer-by", act: "speaker-on", emergencies: ALL, states: [...DOWN, "awake-cannot-cough", ...WOUND],
    shout: text("Put it on speaker so that everybody hears it!", "Bật loa ngoài lên cho ai cũng nghe!"),
    reply: text("Yes. Hold it close to me.", "Đúng rồi. Cầm lại gần em chút."),
    why: said("Both hands stay free, and the operator can count with you.", "Hai tay vẫn rảnh, và điều phối viên có thể đếm nhịp cho bạn.", "rcuk-bls", "skds-street"),
  }),
  good({
    id: "let-me-take-over", who: "passer-by", act: "swap", emergencies: ALL, states: ARREST,
    shout: text("I have learned this, let me take over!", "Tui có học cái này, để tui thay cho!"),
    reply: text("Kneel down there. On three.", "Anh quỳ xuống bên đó đi. Em đếm tới ba."),
    why: said("Pushes get weaker after a minute or two. A quick change is a real help.", "Ép một hai phút là lực yếu đi. Đổi người nhanh là giúp thật.", "sja-cpr", "msd-cpr"),
  }),
  good({
    id: "bend-her-forward", who: "vendor", act: "back-blows", emergencies: CHOKING, states: ["awake-cannot-cough"],
    shout: text("Bend her forward and hit her on the back, hard!", "Cho cúi xuống rồi vỗ mạnh vô lưng!"),
    reply: text("Yes. Hold her shoulders for me.", "Dạ. Cô đỡ vai chị ấy giùm con."),
    why: said("Bent forward, with firm blows between the shoulder blades: that is right.", "Cho cúi người và vỗ mạnh giữa hai bả vai: vậy là đúng.", "rcuk-first-aid", "sja-choking"),
  }),
  good({
    id: "press-harder", who: "passer-by", act: "press-wound", emergencies: BLEEDING, states: ["awake-bleeding", "awake-bleeding-through"],
    shout: text("Press harder, take both hands!", "Đè mạnh lên, đè hai tay!"),
    reply: text("Yes. Give me another cloth.", "Dạ. Đưa em thêm cái khăn."),
    why: said("Both hands, as hard as you can, right on the spot where it bleeds.", "Hai tay, đè hết sức, ngay chỗ máu chảy ra.", "acs-bleeding"),
  }),
  good({
    id: "somebody-to-the-corner", who: "vendor", act: "send-someone-to-meet-ambulance", emergencies: ALL, states: [...DOWN, ...WOUND, "awake-cannot-cough"],
    shout: text("They will never find this alley, somebody go to the corner!", "Hẻm này khó kiếm lắm, ai ra đầu hẻm đón xe đi!"),
    reply: text("Good idea. Please go, both of you.", "Đúng đó. Hai anh ra giùm em."),
    why: said("The crew loses less time when somebody waits where the ambulance can stop.", "Có người đứng đón chỗ xe đậu được thì nhân viên cấp cứu đỡ mất thời gian.", "nguyen-tri-phuong-115"),
  }),
];
