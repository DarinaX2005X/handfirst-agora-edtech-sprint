import type { ActId as Act, EmergencyId, Facts as RuleFacts, StateId } from "@/lessons/rules";
import { createCall } from "./call";
import type { LineId } from "./lines";
import type { Check, FactId, Lang, Text } from "./types";

/**
 * Whole calls, walked through for every kind of person and every emergency. A made up caller answers what
 * the dispatcher asks, out of what is true for this person, and says each change when it comes. Used by
 * the tests, and by `scripts/call/walks.ts` to read the calls from beginning to end.
 */

const t = (en: string, vi: string): Text => ({ en, vi });

export type PersonId = "man" | "woman" | "pregnant" | "pregnant, said at once" | "large" | "wheelchair" | "child" | "toddler" | "baby" | "nobody says how old" | "teen" | "grandmother";

export interface Person {
  id: PersonId;
  /** For the rules of the lessons. */
  who: NonNullable<RuleFacts["who"]>;
  /** How the caller names the person first. */
  says: Text;
  /** What is only told when it is asked for, or later. */
  age: Text;
  pregnant: Text;
}

const no = t("no", "không");
export const PEOPLE_WALKED: Person[] = [
  { id: "man", who: "adult", says: t("my father", "ba tôi"), age: t("he is 58", "58 tuổi"), pregnant: no },
  { id: "woman", who: "adult", says: t("my wife", "vợ tôi"), age: t("she is 34", "34 tuổi"), pregnant: no },
  { id: "pregnant", who: "pregnant", says: t("my wife", "vợ tôi"), age: t("she is 31", "31 tuổi"), pregnant: t("yes seven months", "dạ có bầu bảy tháng") },
  { id: "pregnant, said at once", who: "pregnant", says: t("my wife who is seven months pregnant", "vợ tôi đang có bầu bảy tháng"), age: t("she is 31", "31 tuổi"), pregnant: t("yes", "dạ có") },
  { id: "large", who: "adult", says: t("a very fat man", "một chú mập lắm"), age: t("about 50", "khoảng 50"), pregnant: t("no but i can't reach around him", "không mà tôi ôm không hết") },
  { id: "wheelchair", who: "adult", says: t("my father who sits in a wheelchair", "ba tôi ngồi xe lăn"), age: t("he is 70", "70 tuổi"), pregnant: no },
  { id: "child", who: "child", says: t("my son", "con trai tôi"), age: t("he is six years old", "bé 6 tuổi"), pregnant: no },
  { id: "toddler", who: "child", says: t("my daughter", "con gái tôi"), age: t("she is 18 months old", "bé 18 tháng"), pregnant: no },
  { id: "nobody says how old", who: "child", says: t("my daughter", "con gái tôi"), age: t("please hurry", "nhanh lên"), pregnant: t("please hurry", "nhanh lên") },
  { id: "baby", who: "baby", says: t("my daughter", "con gái tôi"), age: t("she is four months old", "bé 4 tháng"), pregnant: no },
  { id: "teen", who: "adult", says: t("my daughter", "con gái tôi"), age: t("she is 15", "15 tuổi"), pregnant: no },
  { id: "grandmother", who: "adult", says: t("my grandmother", "bà ngoại tôi"), age: t("she is 81", "81 tuổi"), pregnant: no },
];

export interface Change {
  /** After so many turns of the caller. */
  at: number;
  say: Text;
  state?: StateId;
  answers?: Partial<Record<FactId | Check, Text>>;
}

export interface Emergency {
  id: string;
  rules: EmergencyId;
  state: StateId;
  /** What is said behind the name of the person. */
  says: Text;
  answers: Partial<Record<FactId | Check, Text>>;
  changes: Change[];
  facts?: RuleFacts;
  /** One of each of these has to be said before the end. */
  needs: LineId[][];
  /** The current is on, or the place burns, until this question was answered with a yes. */
  unsafe?: Check;
}

const ok = t("okay i am doing it", "dạ tôi đang làm");
const OUT = { awake: t("no not at all", "không"), breathing: t("no", "không") };
const AWAKE = { awake: t("yes", "còn"), breathing: t("yes normally", "thở bình thường") };
const PUSH: LineId[] = ["heart.4", "heart.baby"];
const PRESS: LineId[] = ["blood.press", "blood.press.child"];
const SIDE: LineId[] = ["side.1", "side.pregnant", "side.baby"];
const BLOWS: LineId[] = ["choke.back", "choke.child", "choke.baby", "choke.chair"];
const PULLS: LineId[] = ["choke.pull", "choke.pull.chest", "choke.pull.child", "choke.baby.chest"];

export const EMERGENCIES: Emergency[] = [
  { id: "arrest", rules: "cardiac-arrest", state: "unresponsive-not-breathing", says: t("collapsed", "bị ngã quỵ"), answers: OUT, changes: [], needs: [PUSH] },
  { id: "gasps", rules: "cardiac-arrest", state: "unresponsive-gasping", says: t("fainted and does not wake up", "ngất xỉu gọi không dậy"), answers: { ...OUT, breathing: t("only a gasp now and then", "lâu lâu ngáp một cái") }, changes: [], needs: [PUSH, ["clear.gasps"]] },
  { id: "arrest, breathes again", rules: "cardiac-arrest", state: "unresponsive-not-breathing", says: t("collapsed", "bị ngã quỵ"), answers: OUT, changes: [{ at: 7, say: t("wait there is breathing again", "khoan thở lại rồi"), state: "unresponsive-breathing", answers: { breathing: t("yes evenly", "thở đều") } }], needs: [PUSH, SIDE] },
  { id: "arrest, with a machine", rules: "cardiac-arrest", state: "unresponsive-not-breathing", says: t("collapsed", "bị ngã quỵ"), answers: OUT, changes: [{ at: 7, say: t("the defibrillator is here", "máy sốc tim tới rồi") }, { at: 8, say: t("it says shock advised", "máy kêu cần sốc điện") }, { at: 9, say: t("now it says no shock advised", "giờ máy nói không cần sốc") }], needs: [PUSH, ["aed.on"], ["aed.shock"], ["aed.no-shock"]] },
  { id: "arrest, wakes up, and again", rules: "cardiac-arrest", state: "unresponsive-not-breathing", says: t("collapsed", "bị ngã quỵ"), answers: OUT, changes: [{ at: 7, say: t("awake again now the eyes are open", "tỉnh lại rồi mở mắt rồi"), state: "answers-again", answers: AWAKE }, { at: 9, say: t("now unconscious again and not breathing", "giờ lại bất tỉnh rồi không thở nữa"), state: "unresponsive-not-breathing", answers: OUT }], needs: [PUSH, ["side.awake", "side.awake.baby"]] },
  { id: "faint", rules: "cardiac-arrest", state: "unresponsive-breathing", says: t("fainted", "bị ngất"), answers: { awake: no, breathing: t("yes normally", "thở bình thường") }, changes: [], needs: [SIDE, ["side.2"]] },
  { id: "faint, then the breathing stops", rules: "cardiac-arrest", state: "unresponsive-breathing", says: t("fainted", "bị ngất"), answers: { awake: no, breathing: t("yes normally", "thở bình thường") }, changes: [{ at: 6, say: t("the breathing has stopped now", "giờ ngưng thở rồi"), state: "unresponsive-not-breathing", answers: OUT }], needs: [PUSH] },
  { id: "fall, unconscious", rules: "cardiac-arrest", state: "unresponsive-breathing", says: t("fell from the roof and does not wake up", "té từ mái nhà xuống gọi không dậy"), answers: { awake: no, breathing: t("yes normally", "thở bình thường"), bleeding: no }, facts: { fell: true }, changes: [], needs: [["side.fell"]] },
  { id: "choking", rules: "choking", state: "awake-cannot-cough", says: t("is choking", "bị mắc nghẹn"), answers: { cough: no, awake: t("yes", "còn"), breathing: t("no", "không thở được") }, changes: [], needs: [BLOWS, PULLS, ["choke.on", "choke.baby.on"]] },
  { id: "choking, coughs loudly", rules: "choking", state: "awake-coughing", says: t("is choking but coughs loudly", "bị mắc nghẹn mà còn ho to"), answers: { cough: t("yes", "còn"), awake: t("yes", "còn") }, changes: [{ at: 6, say: t("now the cough is very weak", "giờ ho yếu lắm"), state: "awake-cannot-cough", answers: { cough: no } }], needs: [["choke.cough"], BLOWS, PULLS] },
  { id: "choking, passes out", rules: "choking", state: "awake-cannot-cough", says: t("is choking and cannot speak", "bị mắc nghẹn không nói được"), answers: { cough: no, awake: t("yes", "còn"), breathing: t("no", "không thở được") }, changes: [{ at: 6, say: t("passed out now and does not react any more", "giờ ngất rồi không phản ứng nữa"), state: "unresponsive-not-breathing", answers: OUT }], needs: [PUSH] },
  { id: "choking, it comes out", rules: "choking", state: "awake-cannot-cough", says: t("is choking and cannot speak", "bị mắc nghẹn không nói được"), answers: { cough: no, awake: t("yes", "còn"), breathing: t("no", "không thở được") }, changes: [{ at: 6, say: t("the piece of meat came out", "cục thịt văng ra rồi"), state: "choking-cleared", answers: AWAKE }], needs: [["choke.out"]] },
  { id: "bleeding", rules: "bleeding", state: "awake-bleeding", says: t("cut an arm and there is blood spurting out", "bị kính cắt vào tay máu phun ra"), answers: { ...AWAKE, bleeding: t("yes a lot", "nhiều lắm") }, facts: { limb: true }, changes: [{ at: 6, say: t("the blood comes through the cloth it does not stop", "máu thấm qua khăn không cầm được"), state: "awake-bleeding-through" }], needs: [PRESS, ["blood.through", "blood.through.small"]] },
  { id: "bleeding, passes out", rules: "bleeding", state: "awake-bleeding", says: t("cut a leg and is bleeding heavily", "bị cắt vào chân máu chảy nhiều lắm"), answers: { ...AWAKE, bleeding: t("yes a lot", "nhiều lắm") }, facts: { limb: true }, changes: [{ at: 6, say: t("now unconscious and not breathing", "giờ bất tỉnh rồi không thở nữa"), state: "unresponsive-not-breathing", answers: OUT }], needs: [PRESS, PUSH] },
  { id: "seizure", rules: "cardiac-arrest", state: "unresponsive-unchecked", says: t("is having a seizure", "đang co giật"), answers: { awake: no, breathing: t("i can't tell", "tôi không biết") }, changes: [{ at: 5, say: t("the shaking has stopped", "hết giật rồi"), state: "unresponsive-breathing", answers: { awake: no, breathing: t("yes evenly", "thở đều") } }], needs: [["fit.1"], ["change.fit-over"], SIDE] },
  { id: "seizure, then an arrest", rules: "cardiac-arrest", state: "unresponsive-unchecked", says: t("is having a seizure", "đang co giật"), answers: { awake: no, breathing: t("i can't tell", "tôi không biết") }, changes: [{ at: 5, say: t("the shaking has stopped", "hết giật rồi"), state: "unresponsive-not-breathing", answers: OUT }], needs: [["fit.1"], PUSH] },
  { id: "drowned", rules: "cardiac-arrest", state: "unresponsive-not-breathing", says: t("was pulled out of the pool", "bị đuối nước mới vớt lên"), answers: { ...OUT, danger: t("no it is safe", "không an toàn rồi"), people: t("only one", "một người") }, changes: [], needs: [PUSH, ["heart.drowned", "heart.child.breaths"]] },
  { id: "electric shock", rules: "cardiac-arrest", state: "unresponsive-not-breathing", says: t("got an electric shock and does not answer", "bị điện giật gọi không trả lời"), answers: { ...OUT, power: t("not yet", "chưa"), people: t("only one", "một người") }, changes: [{ at: 5, say: t("the power is off now", "cúp cầu dao rồi"), answers: { power: t("yes it is off", "cúp rồi") } }], needs: [["safe.electricity"], ["ask.power"], PUSH], unsafe: "power" },
  { id: "fire", rules: "cardiac-arrest", state: "unresponsive-not-breathing", says: t("does not wake up and the house is on fire", "gọi không dậy mà nhà đang cháy"), answers: { ...OUT, safe: t("no", "chưa") }, changes: [{ at: 5, say: t("we are all outside now", "tụi tôi ra ngoài hết rồi"), answers: { safe: t("yes", "rồi") } }], needs: [["safe.fire"], ["safe.stay"], PUSH], unsafe: "safe" },
  { id: "chest pain, then an arrest", rules: "cardiac-arrest", state: "awake-unwell", says: t("has strong pain in the chest", "đau ngực dữ lắm"), answers: { awake: t("yes", "còn"), breathing: t("fast", "thở gấp") }, changes: [{ at: 7, say: t("does not answer any more and has stopped breathing", "gọi không trả lời nữa ngưng thở rồi"), state: "unresponsive-not-breathing", answers: OUT }], needs: [["chest.1", "rest.1", "watch.1"], PUSH] },
  { id: "stroke", rules: "cardiac-arrest", state: "awake-unwell", says: t("has a crooked mouth and cannot lift one arm", "bị méo miệng tay không nhấc lên được"), answers: AWAKE, changes: [], needs: [["stroke.1", "watch.1"], ["stroke.2", "watch.1"]] },
  { id: "allergy", rules: "cardiac-arrest", state: "awake-unwell", says: t("is allergic and the whole face is swelling", "bị dị ứng sưng hết mặt"), answers: { awake: t("yes", "còn"), breathing: t("with difficulty", "khó thở") }, changes: [], needs: [["allergy.1"]] },
  { id: "asthma", rules: "cardiac-arrest", state: "awake-unwell", says: t("has an asthma attack", "lên cơn suyễn"), answers: { awake: t("yes", "còn"), breathing: t("very hard", "khó thở lắm") }, changes: [], needs: [["air.1", "air.baby"]] },
  { id: "burn", rules: "cardiac-arrest", state: "awake-unwell", says: t("was burned with hot water", "bị phỏng nước sôi"), answers: AWAKE, changes: [], needs: [["burn.1"]] },
  { id: "poison", rules: "cardiac-arrest", state: "awake-unwell", says: t("swallowed too many pills", "uống nhiều thuốc ngủ"), answers: { ...AWAKE, danger: no, people: t("only one", "một người") }, changes: [], needs: [["poison.1"]] },
  { id: "low sugar", rules: "cardiac-arrest", state: "awake-unwell", says: t("is diabetic and the sugar is too low", "bị tiểu đường đang hạ đường huyết"), answers: AWAKE, changes: [], needs: [["sugar.1", "watch.1"]] },
  { id: "faint, and vomits", rules: "cardiac-arrest", state: "unresponsive-breathing", says: t("fainted", "bị ngất"), answers: { awake: no, breathing: t("yes normally", "thở bình thường") }, changes: [{ at: 6, say: t("vomiting now", "giờ bị ói"), state: "unresponsive-breathing" }], needs: [SIDE, ["side.vomit"]] },
  { id: "arrest, afraid for the ribs", rules: "cardiac-arrest", state: "unresponsive-not-breathing", says: t("collapsed", "bị ngã quỵ"), answers: OUT, changes: [{ at: 7, say: t("i am afraid to break the ribs", "tôi sợ gãy xương sườn") }], needs: [PUSH, ["heart.ribs", "heart.ribs.child"]] },
  { id: "hit by a car, awake", rules: "cardiac-arrest", state: "awake-unwell", says: t("was hit by a car and is awake", "bị xe đụng còn tỉnh"), answers: { ...AWAKE, danger: t("no it is safe", "không an toàn rồi"), bleeding: no, people: t("only one", "một người") }, changes: [], needs: [["crash.1", "crash.baby"]] },
  { id: "broken arm", rules: "cardiac-arrest", state: "awake-unwell", says: t("has a broken arm", "bị gãy tay"), answers: { ...AWAKE, bleeding: no }, changes: [], needs: [["injury.1"]] },
  { id: "unwell", rules: "cardiac-arrest", state: "awake-unwell", says: t("is feeling very ill", "bị chóng mặt"), answers: { ...AWAKE, happened: t("feeling very ill", "bị chóng mặt") }, changes: [], needs: [["rest.1", "watch.1"]] },
  { id: "heat", rules: "cardiac-arrest", state: "awake-unwell", says: t("has a heat stroke", "bị say nắng"), answers: AWAKE, changes: [], needs: [["heat.1"]] },
];

/** Somebody calls for himself. He is spoken to, and hears nothing that needs a second person. */
export const CALLERS: Person[] = [
  { id: "man", who: "adult", says: t("", ""), age: t("i am 58", "tôi 58 tuổi"), pregnant: no },
  { id: "pregnant, said at once", who: "pregnant", says: t("i am six months pregnant and", "tôi có bầu sáu tháng"), age: t("i am 31", "tôi 31 tuổi"), pregnant: t("yes", "dạ có") },
  { id: "teen", who: "adult", says: t("", ""), age: t("i am 14", "tôi 14 tuổi"), pregnant: no },
];
const mine = (id: string, says: Text, needs: LineId[][], answers: Emergency["answers"] = {}, changes: Change[] = []): Emergency => ({ id, rules: "cardiac-arrest", state: "awake-unwell", says, needs, answers: { danger: t("no it is safe", "không an toàn rồi"), bleeding: no, people: t("only me", "một mình tôi"), ...answers }, changes });
export const HIS_OWN: Emergency[] = [
  mine("a fall", t("i fell off my bike and my leg is broken", "tôi té xe gãy chân rồi"), [["self.still"]], {}, [{ at: 6, say: t("i am so cold", "tôi lạnh quá") }]),
  mine("a wound", t("i cut my arm and the blood is pouring out", "tôi bị kính cắt vào tay máu phun ra"), [["self.blood"], ["self.blood.lie"]], { bleeding: t("yes a lot", "nhiều lắm") }),
  mine("pain in the chest", t("i have strong pain in my chest", "tôi đau ngực dữ lắm"), [["self.sit"]]),
  mine("asthma", t("i have an asthma attack", "tôi lên cơn suyễn"), [["self.air"]]),
  mine("an allergy", t("i was stung by a wasp and my tongue is swelling", "tôi bị ong chích sưng hết mặt rồi"), [["self.allergy"], ["self.allergy.lie"]]),
  mine("pills", t("i took a lot of pills", "tôi uống nhiều thuốc ngủ lắm"), [["self.poison"], ["self.alone"]]),
  mine("low sugar", t("i am diabetic and my sugar is too low", "tôi bị tiểu đường đang hạ đường huyết"), [["self.sugar"]]),
  mine("a burn", t("i burned my hand with hot oil", "tôi bị phỏng dầu nóng ở tay"), [["burn.1"]]),
];

/** What a line tells the hands to do, in the words of the rules. */
export const ACT_OF: Partial<Record<LineId, Act[]>> = {
  "heart.2": ["lay-down"], "heart.chair": ["lay-down"], "heart.baby.lay": ["lay-down"], "heart.3": ["compress"], "heart.4": ["compress"], "heart.child": ["compress"], "heart.baby": ["compress"], "heart.count": ["compress"], "heart.on": ["compress"],
  "side.1": ["recovery-position"], "side.pregnant": ["recovery-position"], "side.baby": ["recovery-position"],
  "choke.cough": ["encourage-cough"], "choke.back": ["back-blows"], "choke.child": ["back-blows"], "choke.chair": ["back-blows"], "choke.baby": ["back-blows"],
  "choke.pull": ["abdominal-thrusts"], "choke.pull.child": ["abdominal-thrusts"], "choke.pull.chest": ["chest-thrusts"], "choke.baby.chest": ["chest-thrusts"], "choke.baby.on": ["back-blows", "chest-thrusts"], "choke.on": ["back-blows"],
  "blood.press": ["press-wound"], "blood.press.child": ["press-wound"], "blood.lie": ["press-wound"], "blood.lie.pregnant": ["press-wound"], "blood.lie.woman": ["press-wound"],
};

/** Everything that brings somebody's hands to the patient. */
export const HANDS = /^(heart\.(?!1$|aed$)|aed\.(?!none$)|side\.(?!2$)|choke\.|blood\.|chest\.|air\.|allergy\.|crash\.|injury\.|burn\.|fit\.1|heat\.|sugar\.|poison\.|stroke\.2|rest\.|watch\.|cold\.|water\.|birth\.|may\.(?!drive$)|self\.(?!(?:door|alone|age|drive|happened|bleeding|wait|changed|illness|stay)$)|speaker$)/;

export interface Step {
  by: "D" | "L";
  text: string;
  lines: LineId[];
  /** The state of the person when this was said. */
  state: StateId;
  /** The caller has not yet said that the danger is over. */
  unsafe: boolean;
}

export async function walk(person: Person, e: Emergency, lang: Lang, turns = 16): Promise<Step[]> {
  let now = 0;
  const call = createCall({ lang, situation: null, now: () => (now += 1000) });
  const steps: Step[] = [];
  let state = e.state;
  let unsafe = !!e.unsafe;
  const answers = { ...e.answers };
  call.onEvent((x) => {
    if (x.type === "dispatcher") steps.push({ by: "D", text: x.utterance.text, lines: x.utterance.parts.flatMap((p) => ("slot" in p ? [] : [p.id])), state, unsafe });
  });
  call.start();
  const place = lang === "en" ? "16 Maple Avenue" : "số 16 đường Lê Lợi";
  const inside = call as unknown as { mind: { check: Check | null; asking: FactId | null } };
  const general: Record<string, Text> = {
    place: t(place, place), age: person.age, pregnant: person.pregnant, confirm: t("yes", "đúng rồi"), phone: t("this number", "số này"), people: t("only one person", "một người"),
    bleeding: no, danger: t("no it is safe", "không an toàn"), happened: t("i told you", "tôi nói rồi"), awake: t("yes", "còn"), breathing: t("yes", "còn thở"), power: t("yes it is off", "cúp rồi"), safe: t("yes", "rồi"), cough: no,
  };
  const pending = [...e.changes];
  let turn = 0;
  const say = async (text: string) => {
    turn++;
    steps.push({ by: "L", text, lines: [], state, unsafe });
    await call.say(text);
  };
  await say(`${place} ${person.says[lang]} ${e.says[lang]}`);
  while (turn < turns) {
    if (pending[0] && turn >= pending[0].at) {
      const c = pending.shift()!;
      state = c.state ?? state;
      Object.assign(answers, c.answers);
      if (e.unsafe && c.answers?.[e.unsafe]) unsafe = false;
      await say(c.say[lang]);
      continue;
    }
    const q = inside.mind.check ?? inside.mind.asking;
    const a = q ? (answers[q] ?? general[q]) : ok;
    await say(a[lang]);
  }
  return steps;
}
