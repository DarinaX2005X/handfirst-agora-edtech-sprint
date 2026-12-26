import { said, text } from "../say";
import type { LessonId, Said, Text } from "../types";
import type { ActId, EmergencyId, Limit } from "./types";

/** Numbers about the body, for the simulation. Each says whether medicine or the game has set it. */
export const BODY = {
  /** Cardiac arrest without compressions: after this time damage to the brain is likely. */
  brainDamage: { seconds: 300, basis: "source", why: said("Brain damage is likely when an arrest lasts longer than five minutes without compressions.", "Ngưng tim quá năm phút mà không được ép tim thì não dễ bị tổn thương.", "msd-cpr") },
  /** The Vietnamese health ministry's paper says four minutes. The game may begin to show it here. */
  brainSuffers: { seconds: 240, basis: "source", why: said("After about four minutes the brain begins to suffer lasting damage.", "Sau khoảng bốn phút não bắt đầu tổn thương vĩnh viễn.", "skds-street") },
  deathLikely: { seconds: 480, basis: "source", why: said("Without compressions death is likely after more than eight minutes.", "Quá tám phút không được ép tim thì khả năng tử vong rất cao.", "msd-cpr") },
  /** Choking: without oxygen the brain can be damaged after four to six minutes. */
  chokingBrainDamage: { seconds: 240, basis: "source", why: said("Without oxygen the brain can be damaged in four to six minutes.", "Thiếu oxy thì não có thể tổn thương trong bốn tới sáu phút.", "medline-choking") },
  /** How long somebody who gets no air at all stays on his feet. No source gives a firm number. */
  chokingCollapse: { seconds: 90, basis: "game" },
  /** How long a spurting wound on an arm takes until the person is pale and confused, without pressure. */
  bleedingPale: { seconds: 120, basis: "game" },
  bleedingCollapse: { seconds: 240, basis: "game" },
  /** The first gasps end after a while. */
  gaspsEnd: { seconds: 120, basis: "game" },
} as const satisfies Record<string, Limit>;

/** Shares and rates with their sources. */
export const RATES = {
  /** Each minute until the shock takes about this share of the chance to survive. */
  lossPerMinute: { value: 0.1, why: said("Each minute of delay until the shock lowers the chance to survive by about ten percent.", "Cứ trễ một phút sốc điện thì cơ hội sống giảm khoảng mười phần trăm.", "erc-everyone") },
  /** Compressions and a defibrillator by bystanders multiply the chance by two to four. */
  bystanders: { from: 2, to: 4, why: said("Compressions and a defibrillator in the hands of bystanders raise the chance to survive two to four times.", "Người xung quanh ép tim và dùng máy sốc tim giúp cơ hội sống tăng gấp hai tới bốn lần.", "rcuk-bls") },
  perMinute: { min: 100, max: 120, why: said("100 to 120 pushes a minute.", "100 tới 120 lần mỗi phút.", "rcuk-bls") },
  depth: { min: 5, max: 6, why: said("On an adult at least five centimetres, at most six.", "Với người lớn, ít nhất 5 cm, nhiều nhất 6 cm.", "rcuk-bls") },
  longestPause: { seconds: 10, why: said("Pushing is never interrupted for more than ten seconds.", "Không bao giờ ngưng ép quá mười giây.", "msd-cpr-doctors") },
  swapAfter: { seconds: 120, why: said("Change over every two minutes at the latest.", "Trễ nhất hai phút là phải đổi người.", "skds-cardiac-arrest", "msd-cpr") },
  roundOfTheMachine: { seconds: 120, why: said("After a shock the machine lets you push for two minutes before it looks again.", "Sau mỗi lần sốc, máy để bạn ép hai phút rồi mới phân tích lại.", "sja-defibrillator") },
} as const;

/** What an act log has to hold for the end of a round. Seconds are counted from the start of the emergency. */
export interface Log {
  acts: readonly { act: ActId; at: number }[];
  /** When the person stopped answering, for choking and bleeding that end in an arrest. */
  arrestAt?: number;
  /** Seconds of the longest pause without a push after the pushing had begun. */
  longestPause?: number;
  /** Median rate of the pushes in a minute. */
  rate?: number;
  /** How often the hands let go of the wound. */
  letGo?: number;
  /** When a defibrillator stood beside the patient. */
  aedHereAt?: number;
  /** A bleeding from a limb that pressure did not hold. */
  bleedsThroughAt?: number;
}

export interface Matter {
  id: string;
  skill: LessonId;
  /** Title for the list at the end. */
  what: Text;
  limit: Limit;
  /** True when it was done in time. Null when it did not come up in this round. */
  met: (log: Log) => boolean | null;
  /** The one sentence for the end screen when this was missing or late. */
  missed: Said;
}

const first = (log: Log, ...acts: ActId[]) => log.acts.find((a) => acts.includes(a.act))?.at;
const inTime = (at: number | undefined, from: number, limit: number) => at !== undefined && at - from <= limit;
const CALLS: ActId[] = ["call-ambulance", "send-someone-to-call"];
const PUSH: ActId[] = ["compress", "resume-compressions"];

const push = (from: (log: Log) => number | undefined, seconds: number): Matter => ({
  id: "push-soon",
  skill: "compressions",
  what: text("Pushing begins early", "Ép tim sớm"),
  limit: { seconds, basis: "game" },
  met: (log) => {
    const start = from(log);
    return start === undefined ? null : inTime(first(log, ...PUSH), start, seconds);
  },
  missed: said("The hands on his chest came too late. As soon as somebody does not answer and does not breathe normally, push.", "Đôi tay đặt lên ngực trễ quá. Hễ ai không trả lời và thở không bình thường là ép tim liền.", "rcuk-bls", "msd-cpr"),
});

const pauses: Matter = {
  id: "short-pauses",
  skill: "compressions",
  what: text("No long pause", "Không ngưng lâu"),
  limit: { seconds: RATES.longestPause.seconds, basis: "source", why: RATES.longestPause.why },
  met: (log) => (log.longestPause === undefined ? null : log.longestPause <= RATES.longestPause.seconds),
  missed: said("There was a long pause. Say aloud who takes over next, and change within a few seconds.", "Có lúc ngưng ép quá lâu. Hãy nói lớn ai vào thay kế tiếp, và đổi người trong vài giây.", "msd-cpr-doctors", "sja-cpr"),
};

const rate: Matter = {
  id: "right-rate",
  skill: "compressions",
  what: text("The right speed", "Đúng tốc độ"),
  limit: { seconds: 0, basis: "game" },
  met: (log) => (log.rate === undefined ? null : log.rate >= RATES.perMinute.min && log.rate <= RATES.perMinute.max),
  missed: said("The pushes were too slow or too fast. Almost two a second is right.", "Ép chậm quá hoặc nhanh quá. Gần hai lần mỗi giây mới đúng.", "rcuk-bls"),
};

const call = (seconds: number, missed: Said): Matter => ({
  id: "call-soon",
  skill: "compressions",
  what: text("The ambulance is called", "Gọi cấp cứu"),
  limit: { seconds, basis: "game" },
  met: (log) => inTime(first(log, ...CALLS), 0, seconds),
  missed,
});

/** For each emergency the few things that matter most, the most important first. */
export const MATTERS: Record<EmergencyId, readonly Matter[]> = {
  "cardiac-arrest": [
    push(() => 0, 60),
    call(60, said("The ambulance was called late. Somebody who does not answer is reason enough to call.", "Gọi cấp cứu trễ. Gọi mà không trả lời là đủ lý do để gọi rồi.", "rcuk-bls")),
    pauses,
    {
      id: "shock-soon",
      skill: "defibrillator-round",
      what: text("The first shock", "Sốc điện lần đầu"),
      limit: { seconds: 300, basis: "source", why: said("A defibrillator helps most within the first three to five minutes.", "Máy sốc tim có ích nhất trong ba tới năm phút đầu.", "metro-aed") },
      met: (log) => (log.aedHereAt === undefined && first(log, "send-for-aed") === undefined ? false : first(log, "shock") === undefined ? null : inTime(first(log, "shock"), 0, 300)),
      missed: said("The defibrillator came late or not at all. Send somebody for it as soon as you begin to push.", "Máy sốc tim tới trễ hoặc không có. Vừa bắt đầu ép là nhờ người đi lấy máy liền.", "erc-everyone", "sja-defibrillator"),
    },
    rate,
    {
      id: "swap",
      skill: "compressions",
      what: text("Somebody takes over", "Có người thay"),
      limit: { seconds: RATES.swapAfter.seconds, basis: "source", why: RATES.swapAfter.why },
      met: (log) => {
        const begun = first(log, ...PUSH);
        const last = log.acts.at(-1)?.at;
        if (begun === undefined || last === undefined || last - begun < RATES.swapAfter.seconds + 30) return null;
        return inTime(first(log, "swap"), begun, RATES.swapAfter.seconds + 30);
      },
      missed: said("You pushed alone for a long time, and pushes get weaker without your noticing. Let somebody take over every one to two minutes.", "Bạn ép một mình quá lâu, tay yếu đi mà không hay. Cứ một tới hai phút thì để người khác thay.", "sja-cpr", "msd-cpr"),
    },
  ],
  choking: [
    {
      id: "blows-soon",
      skill: "back-blows",
      what: text("Blows on the back", "Vỗ lưng"),
      limit: { seconds: 20, basis: "game" },
      met: (log) => inTime(first(log, "back-blows"), 0, 20),
      missed: said("The first blow came late. When somebody can neither speak nor cough, hit between the shoulder blades at once.", "Cú vỗ đầu tiên trễ quá. Ai không nói, không ho được là phải vỗ giữa hai bả vai liền.", "rcuk-first-aid"),
    },
    {
      id: "thrusts-follow",
      skill: "abdominal-thrusts",
      what: text("Thrusts after five blows", "Ép bụng sau năm cái vỗ"),
      limit: { seconds: 45, basis: "game" },
      met: (log) => (first(log, "back-blows") === undefined ? null : inTime(first(log, "abdominal-thrusts", "chest-thrusts"), 0, 45)),
      missed: said("After five blows without success come five thrusts. The two take turns until it is out.", "Vỗ năm cái mà chưa ra thì ép năm cái. Cứ luân phiên tới khi văng ra.", "rcuk-first-aid"),
    },
    call(90, said("Nobody called in time. When a second person is there, he calls while you hit.", "Không ai gọi cấp cứu kịp. Có thêm người thì họ gọi trong lúc bạn vỗ lưng.", "msd-choking", "rcuk-first-aid")),
    push((log) => log.arrestAt, 15),
    pauses,
  ],
  bleeding: [
    {
      id: "press-soon",
      skill: "wound-pressure",
      what: text("Pressure on the wound", "Đè vết thương"),
      limit: { seconds: 20, basis: "game" },
      met: (log) => inTime(first(log, "press-wound", "pack-wound"), 0, 20),
      missed: said("The wound bled too long before somebody pressed on it. Bare hands are enough for the first seconds.", "Vết thương chảy máu lâu quá mới có người đè. Mấy giây đầu dùng tay không cũng được.", "skds-bleeding", "acs-bleeding"),
    },
    {
      id: "never-let-go",
      skill: "wound-pressure",
      what: text("The hands stay on it", "Không buông tay"),
      limit: { seconds: 0, basis: "game" },
      met: (log) => (log.letGo === undefined ? null : log.letGo === 0),
      missed: said("The hands let go, and it began to bleed again. If you have to change something, let other hands go on top of yours first.", "Tay buông ra là máu chảy lại. Cần làm việc khác thì để người khác đè lên tay bạn trước.", "brc-bleeding", "skds-parents"),
    },
    {
      id: "band-in-time",
      skill: "wound-pressure",
      what: text("The tourniquet when pressure fails", "Ga rô khi đè không cầm"),
      limit: { seconds: 120, basis: "game" },
      met: (log) => (log.bleedsThroughAt === undefined ? null : inTime(first(log, "tourniquet"), log.bleedsThroughAt, 120)),
      missed: said("The arm went on bleeding under your pressure. That is the moment for a tourniquet, five to seven centimetres from the wound, on the side towards the body, and never on a joint.", "Đè rồi mà cánh tay vẫn tuôn máu. Đó là lúc phải dùng ga rô, cách vết thương 5 tới 7 cm về phía thân người, không cột ngay khớp.", "rcuk-first-aid", "sja-life-bleeding"),
    },
    call(60, said("The ambulance was called late. Press with one person and let another one call.", "Gọi cấp cứu trễ. Một người đè, một người gọi.", "rcuk-first-aid", "sja-bleeding")),
    push((log) => log.arrestAt, 15),
  ],
};

/** The one thing that would have helped most, or null when nothing important was missing. */
export function helpedMost(emergency: EmergencyId, log: Log): Matter | null {
  return MATTERS[emergency].find((m) => m.met(log) === false) ?? null;
}
