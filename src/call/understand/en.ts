import type { ActId, Age, DangerId, FactId, FactValues, Lang, ProblemId, Said, Understanding, Who } from "../types";
import { numbersEn } from "./numbers";
import { isCheck } from "./text";
import { cues, EN_CUES, EN_ILL, type Cue } from "./cues";
import { chairEn, coughEn, grownEn, largeEn, pregnantEn } from "./person";
import { placeEn } from "./place.en";
import { REAL } from "./en.real";
import { distance, Line, split, unstutter, words, type Mark, type Tok } from "./text";

export const LANG: Lang = "en";

/* ------------------------------------------------------------- the words */

const OPEN: Record<string, string> = {
  "won't": "will not", wont: "will not", "can't": "can not", cant: "can not", cannot: "can not", cnat: "can not", "ain't": "is not",
  aint: "is not", dont: "do not", dnt: "do not", doesnt: "does not", didnt: "did not", isnt: "is not", wasnt: "was not",
  arent: "are not", couldnt: "could not", havent: "have not", hasnt: "has not", wouldnt: "would not", shouldnt: "should not",
  hes: "he is", shes: "she is", its: "it is", im: "i am", theres: "there is", thats: "that is", ive: "i have", il: "i will",
  theyre: "they are", whats: "what is", ones: "one is", were: "were", wen: "when", r: "are", u: "you", ur: "your", ppl: "people",
  plz: "please", pls: "please", plss: "please", an: "an", bleedin: "bleeding", thru: "through", yeh: "yes", yeah: "yes", yep: "yes",
  yup: "yes", ya: "yes", yea: "yes", aye: "yes", nope: "no", nah: "no", ok: "okay", omg: "oh my god", mam: "madam", mum: "mother",
  mom: "mother", mummy: "mother", mommy: "mother", mama: "mother", mam_: "mother", dad: "father", daddy: "father", papa: "father", dada: "father",
  grandpa: "grandfather", grandad: "grandfather", granddad: "grandfather", lolo: "grandfather", grandma: "grandmother",
  gran: "grandmother", granny: "grandmother", nan: "grandmother", nana: "grandmother", lola: "grandmother", puls: "pulse", pian: "pain", sory: "sorry", srry: "sorry", sry: "sorry", wat: "what", dont_: "do not", tuched: "touched", brokn: "broken", colapsed: "collapsed",
  drownded: "drowned", breath: "breath", yrs: "years", yr: "year", yo: "years old", asleep: "asleep", wee: "little",
};

/** Words that decide something. A misspelt word that is close to one of them becomes that word. */
const KEYS =
  "breathing breathe breath unconscious conscious bleeding collapsed collapse choking responding response fainted seizure convulsions ambulance accident electricity electrocuted allergic asthma swallowed confused chest pain heart stroke burned burning drowned drowning drooping defibrillator awake swelling poison fighting coming pushing getting talking dying dizzy fever quickly please hurry emergency broken touched something properly everywhere throat blood stopped years sorry teenager trousers vomiting unresponsive ankle".split(" ");
/** What recognition makes of a word that decides something. Only where the words around it allow no doubt. */
const HEARD: [string, string][] = [
  ["(?:not|no|stopped|is|she|he|still) (?<x>briefing|breeding|breading|braiding|breezing|brething|breething|breathin|reading)", "breathing"],
  ["(?:having|had|a|of|is) (?:a )?(?<x>hard attack|heart a tack|heart attach|art attack|hard attach|hard a tack|heart attacks)|^ (?<y>hard attack)", "heart attack"],
  ["(?<x>joking|chocking|shocking|jogging|chucking) (?:on|with)", "choking"],
  ["(?:a|of|having|had) (?<x>caesar|ceasar|cesar|seizer|sea sure|seashore|sizure|siezure)", "seizure"],
  ["(?<x>on conscious|and conscious|an conscious|unconscience|uncautious|on conscience)", "unconscious"],
  ["(?:she|he|just|has|have) (?<x>painted|feinted|fated|fended)", "fainted"],
  ["(?:not|is|he|she) (?<x>a week|a wake)", "awake"],
  ["(?:is|he|she|still) (?<x>bleating|bleding|pleading|bleeting)", "bleeding"],
  ["(?<x>chess|jest|chased) (?:pain|hurts)", "chest"],
  ["(?:his|her|my|the|in) (?<x>trout|throught)", "throat"],
  ["(?<x>diffib|defib|defibrilator|defibulator|a e d|aed|heart machine|shock machine)", "defibrillator"],
].map(([s, to]) => [s, to]);

function open(list: Tok[]): Tok[] {
  const out: Tok[] = [];
  for (const k of list) {
    let w = OPEN[k.t] ?? k.t;
    if (w === k.t && k.t.includes("'")) {
      const [a, b] = [k.t.slice(0, k.t.lastIndexOf("'")), k.t.slice(k.t.lastIndexOf("'") + 1)];
      const head = OPEN[a] ?? a;
      if (k.t.endsWith("n't")) w = `${k.t.slice(0, -3)} not`;
      else if (b === "s") w = /^(he|she|it|there|that|what|who|here|where|one|everybody|somebody|nobody)$/.test(a) ? `${a} is` : `${head} s`;
      else if (b === "re") w = `${a} are`;
      else if (b === "m") w = `${a} am`;
      else if (b === "ve") w = `${a} have`;
      else if (b === "ll") w = `${a} will`;
      else if (b === "d") w = `${a} had`;
      else w = `${a}${b}`;
    } else if (w === k.t && !REAL.has(w) && w.length >= 5) {
      if (/in$/.test(w) && KEYS.includes(`${w}g`)) w = `${w}g`;
      else if (!KEYS.includes(w)) {
        const max = w.length >= 8 ? 2 : 1;
        let best = max + 1;
        for (const key of KEYS) {
          if (key[0] !== w[0] && key.slice(1, 3) !== w.slice(1, 3)) continue;
          const d = distance(w, key, max);
          if (d < best) {
            best = d;
            w = d <= max ? key : w;
          }
        }
      }
    }
    for (const t of w.split(" ")) out.push({ ...k, t });
  }
  return out;
}

/** Lets the similar sounding words of recognition become what was meant. The number of words may change. */
function hear(list: Tok[]): Tok[] {
  let toks = list;
  for (const [source, to] of HEARD) {
    const line = new Line("", toks);
    for (const f of line.all(w(source)).reverse()) {
      const at = f.m.indices!.groups!.x ?? f.m.indices!.groups!.y;
      const [i, j] = line.span(at[0], at[1]);
      const made = to.split(" ").map((t) => ({ ...toks[i], t, to: toks[j - 1].to }));
      toks = [...toks.slice(0, i), ...made, ...toks.slice(j)];
    }
  }
  return toks;
}

export function lineEn(raw: string, asked: FactId | null): Line {
  const toks = unstutter(hear(numbersEn(open(split(raw)), asked)));
  return new Line(raw.normalize("NFC"), toks);
}

const PART: Record<string, string> = {
  be: "is|are|was|were|be|has|s|am|got|been",
  not: "not|no|never|nor|without",
  adv: "really|very|so|just|still|also|now|even|quite|completely|totally|properly|maybe|again|already|suddenly|really really",
  breath: "breath|breathe|breathes|breathing|breathed|breaths",
  he: "he|she|they|it|him|her|father|mother|brother|sister|wife|husband|son|daughter|baby|man|woman|lady|boy|girl|child|kid|friend|guy|person|grandmother|grandfather|customer|guest|patient|uncle|aunt|neighbour|neighbor|colleague|driver|rider|everybody|nobody|someone|somebody|mate|buddy|flatmate|student|teacher|partner|boyfriend|girlfriend|one|people",
  body: "head|neck|back|arm|arms|leg|legs|hand|hands|foot|feet|ankle|knee|hip|wrist|shoulder|finger|fingers|toe|rib|ribs|nose|jaw|elbow|collarbone|skull|bone|thigh|spine|face|eye|ear|chest|stomach|belly|skin",
  poss: "his|her|my|the|their|a|its|our|your",
  lot: "a lot|lots|lot|loads|so much|too much|very much|much|heavily|heavy|badly|bad|everywhere|all over|pouring|spurting|gushing|squirting|streaming|soaked|pool|puddle|like crazy|non stop|terribly|buckets",
  correction: "no wait|wait no|wait|no|sorry|no sorry|sorry no|i mean|actually|oh god|not true|correction",
};
const w = (s: string) => words(s, PART);

/* ----------------------------------------------------------- who it is about */

const BODY = new RegExp(`^(?:${PART.body}|heart)$`);
const OTHER = new RegExp(`^(?:${PART.he})$`);

/** The person a word at token i speaks about: the nearest one before it. */
function subject(line: Line, i: number): "self" | "other" | null {
  for (let k = i - 1; k >= 0 && k > i - 12; k--) {
    const t = line.toks[k].t;
    if (t === "|") return null;
    if ((t === "me" || t === "my") && k + 1 < i && i - k <= 4 && BODY.test(line.toks[k + 1].t)) return "self";
    if (t === "me" && /^(i|my)$/.test(line.toks[k + 1]?.t ?? "")) return "self";
    if (t === "i") {
      // "I can not breathe" against "I can not see if he breathes": the verb decides.
      const rest = line.words(k + 1, i);
      if (/^(can|do|am|have|had|just|could)( not)?( really| even| almost| nearly| just)*$/.test(rest) || rest === "") return "self";
      continue;
    }
    if (OTHER.test(t) && t !== "it") return "other";
  }
  return null;
}

/** "My sister is crying" says nothing about the mother who lies on the floor. */
function stranger(line: Line, i: number): boolean {
  const kin = new RegExp(`^(?:${PART.he.replace("he|she|they|it|him|her|", "").replace("|one|people", "|children|people|parents")})$`);
  const ill = line.toks.find((k) => kin.test(k.t))?.t;
  for (let k = i; k >= 0 && k > i - 5; k--) {
    const t = line.toks[k].t;
    if (/^(he|she|they)$/.test(t)) return false;
    if (kin.test(t)) return t !== ill;
  }
  return false;
}

/* ------------------------------------------------------------------ rules */

type Rule<V> = [string, V, "weak"?];

const AWAKE: Rule<"yes" | "no" | "dazed">[] = [
  ["(?:{he}) (?:has |have |just |suddenly |{adv} )*(?:went|gone|go|goes|going|is|s|fell) (?:all |completely |totally |{adv} )*limp|(?:slumped|slumping) (?:over|down|forward|sideways)|out like a light|eyes (?:just )?rolled back", "no"],
  ["(?:all |completely |really |totally |getting |gets |got |sounds |seems |is |she s |he s )+(?:muddled|confused)|does not know (?:what (?:day|year|month) (?:it is|is it)|who (?:he|she|i) (?:is|am)|where (?:he|she) is|{poss} (?:own )?name)|(?:thinks|believes) (?:that )?(?:i am|it is|we are) (?:her|his|my|the|a|19|nineteen|in)|talks? to people who are not", "dazed"],
  ["(?:{he}) (?:is |s |{adv} )*(?:sitting up|coughing and crying|crying|sobbing|swearing|moaning about|complaining|asking (?:what|where|why|for|me|who)|wide awake|red like a lobster and screaming|and screaming)|(?:is|and|now) (?:{adv} )*(?:crying|screaming|swearing)|(?:has |have |s )?come to(?= (?:{he})| now| again|$)", "yes", "weak"],
  ["can not get (?:a |any |one )?(?:word|sound|answer|reaction|response) out of (?:him|her|them)", "no"],
  ["unconscious|unresponsive", "no"],
  ["not (?:{adv} )*(?:conscious|awake|responsive|responding|respond|react|reacting|answering|answer|waking|moving(?! (?:his|her|the|my|one))|move(?! (?:his|her|the|my|one)))", "no"],
  ["(?:no|not any|without|zero) (?:response|reaction|reactions|answer|sign of life|signs of life|consciousness)", "no"],
  ["(?:does|do|did|will|can|would|is|are|has|have|she|he|they) not (?:{adv} )*(?:wake|answer|answering|respond|responding|react|open (?:{poss} )?eyes|come round|come to|move(?! (?:his|her|the|my|one|properly))|moving(?! (?:his|her|the|my|one))|say (?:a |any )?(?:thing|word|anything)|speak to me|talk to me|hear me|waking)", "no"],
  ["(?:{he}) (?:no|not) (?:wake|answer|move|react|talk|speak|open eyes|respond)", "no"],
  ["(?:not|never) (?:{adv} )*(?:coming|come|came) (?:round|to|around)", "no"],
  ["(?:does|did|can|could) not (?:{adv} )*(?:feel|hear|notice) (?:it|me|anything|a thing|us)", "no"],
  ["(?:lying|lies|laying|lay|lie) (?:there )?(?:{adv} |perfectly |absolutely )*(?:still|motionless|lifeless)|motionless|(?:he|she|they|father|mother|man|woman) (?:is |looks |look |seems |may be |might be |looks like |s )*(?:dead|gone again)|(?:out cold|out for the count)", "no"],
  ["(?:can not|could not) (?:be )?(?:wake|woken|rouse|get (?:him|her) to wake|get an answer|get any response|get a reaction)", "no"],
  ["(?:fainted|faint|faints|fainting|passed out|pass out|passing out|blacked out|knocked out|lost consciousness|lost his consciousness|lost her consciousness) (?! on| wall)", "no"],
  ["(?:nothing|no reply) (?:he |she )?(?:gives|give) (?:me )?nothing", "no"],
  ["(?:poked|shook|shaking|shouted|shout|shouting|call|called|calling|pinched|pinching) ~5 (?:and )?(?:nothing|no answer)", "no"],
  ["did not say a thing|nobody answers when i shake", "no"],
  ["(?:closed|close|shut) them again", "no", "weak"],
  ["eyes (?:just )?(?:rolled|are closed|is closed|closed|rolling)", "no", "weak"],
  ["(?:confused|confuse|drowsy|dazed|disoriented|disorientated|incoherent|delirious|groggy|half awake|half conscious|semi conscious|mumbling|mumbles|mumble|muttering|(?:sort|kind) of awake|partly awake|half asleep|sleepy|sleepily)", "dazed"],
  ["(?:in a daze|out of it|not (?:(?:really |all |quite |fully )+there|(?:really |all |quite |fully )*(?:with it|with us|himself|herself))|in and out|drifting off|drifts off|keeps drifting|not making (?:any )?sense|makes no sense|does not make sense|talking nonsense|talks nonsense|talking rubbish|does not know where (?:he|she) is|ask me who are you|asks me who i am)", "dazed"],
  ["(?:barely|hardly|not really|only just|slightly) (?:conscious|awake|responding|responsive|responds|respond|answering|reacting|answers)", "dazed"],
  ["(?:opens|open|opened) (?:{poss} )?eyes ~6 (?:back to sleep|sleeps again|closes them again|falls asleep)", "dazed"],
  ["(?<!not )(?<!not really )(?<!not {adv} )(?<!half )(?<!barely )(?<!of )(?<!partly )(?:awake|conscious|responsive|alert)", "yes"],
  // "She breathes normally and is talking to me": who it is was said before.
  ["(?<!not )and (?:is |s )?(?:{adv} )*(?:talking|speaking|answering|smiling|laughing)(?: (?:to|with|at))? (?:me|us|again|normally)", "yes"],
  ["(?:{he}) (?:is |are |can |s )?(?:{adv} )*(?:talk|talking|talks|answers|answering|crying|cries|cry|screaming|screams|scream|speaking|responding|yelling|shouting|shouts|joking|nodding|nods|nodded|laughing|complaining)", "yes"],
  ["(?<!not )(?<!nobody )(?:woke|wakes|waking|came) (?:up|round|to|around)(?: again)?", "yes"],
  ["(?:opened|opens|opening) (?:{poss} )?eyes", "yes", "weak"],
  ["eyes (?:are |is )?(?:{adv} )?open", "yes", "weak"],
  ["(?:he|she) (?:wake|awake)", "yes"],
  ["(?:he|she|they) (?:is |are )?(?:okay|fine|alright|better|normal) (?:now|again)", "yes"],
  ["(?:he|she) (?:says|tells me|told me|asks|looks at me|is looking at me|knows)", "yes", "weak"],
];

const BREATHING: Rule<FactValues["breathing"]>[] = [
  ["(?:do not|not) (?:{adv} )*(?:think|believe|sure|certain) (?:that |if |whether )?(?:{he}) (?:is |are |s |{adv} )*(?:still )?(?:{breath})|(?:might|may|must|could) not (?:be )?(?:{adv} )*(?:{breath})|can not (?:{adv} )*(?:see|hear|feel|notice) (?:{he}|any|a) (?:{adv} )*(?:{breath})|doubt (?:that |if )?(?:{he}) (?:is )?(?:{breath})", "none"],
  ["mirror ~4 (?:not|no) ~3 (?:fog|steam|mist)(?: up)?|(?:chest|belly|tummy) (?:is |s |{adv} )*(?:dead still|completely still|not (?:rising|going up)|flat and still)", "none"],
  ["(?:can not|not able to|could not) (?:{adv} )*(?:take|get|catch|draw) (?:{adv} |any |enough |in |{poss} )*(?:air|breath|oxygen)|(?:fighting|struggling|gulping|sucking|gasping|begging) for (?:every |each |any )?(?:breath|air)", "hard"],
  ["breathing (?:{adv} )*(?:same as (?:always|usual|before)|as (?:always|usual)|like (?:always|normal))|in and out (?:nice|steady|slow and steady|regular|evenly)", "normal"],
  ["(?:not|no|never|without|stopped|stop|stops|quit|ceased) (?:{adv} |any |a |more |his |her )*(?:{breath})", "none"],
  ["(?:{breath}) (?:has |have |is |s )?(?:just )?(?:stopped|stop|gone|over|zero)", "none"],
  ["(?:no|not any) (?:air|oxygen)(?: is)?(?: coming| going| comes| at all)?(?: out| from)?", "none"],
  ["(?:chest|belly|stomach) (?:is |does |s |are )?(?:not|no) (?:{adv} )*(?:moving|move|going|rising|rise|raising|movement)", "none"],
  ["can not (?:feel|hear|see) (?:any |his |her |the )*(?:{breath}|air)", "none"],
  ["(?:now|and now|then) nothing", "none", "weak"],
  ["(?:can not|could not|can hardly|can barely|hardly can) (?:{adv} )*(?:{breath}|get (?:any |enough |{poss} )?(?:air|breath)|catch (?:his|her|my) breath)", "hard"],
  ["(?:struggling|struggle|struggles|fighting|fights|fight|battling) (?:for|to|with) (?:{poss} )?(?:{breath}|air)", "hard"],
  ["(?:trouble|difficulty|difficulties|problem|problems|difficult|hard|hardly) (?:with |to |in |of |for him to |for her to )?(?:{poss} )?(?:{breath})", "hard"],
  ["(?:{breath}) (?:is |s )?(?:{adv} |with )*(?:fast|hard|heavily|heavy|quickly|quick|difficult|difficulty|trouble|badly|rapidly|laboured|problem|problems)", "hard"],
  ["(?:short|shortness|out) of breath|wheezing|wheezes|wheeze|wheezy|panting|hyperventilating|gasping for (?:air|breath)|suffocating|(?:{breath}) like (?:after|he ran|she ran|a dog|he has run|she has run|he had)", "hard"],
  ["(?:snorting|snorts|snort|gargling|gargles|bubbling|bubbles|croaking|(?:strange|weird|funny|horrible|terrible|awful|odd|scary) (?:noise|noises|sound|sounds|breathing|way)|sounds (?:{adv} )*(?:horrible|terrible|awful|strange|weird|like water|bad)|like a fish|gasp|gasps|gasping|snoring|snores|snore|gurgling|gurgles|gurgle|gurgly|rattling|rattles|agonal|grunting)", "odd"],
  ["(?:barely|hardly|scarcely|weakly|shallow|slowly|slow|strangely|irregular|irregularly) (?:{breath})", "odd"],
  ["(?:{breath}) (?:is |are |s |but |it is |sounds |very |{adv} )*(?:slowly|slow|weird|weirdly|strange|strangely|funny|weak|weakly|shallow|irregular|irregularly|not normal|not normally|not right|noisy|badly wrong|wrong|once|now and then|sometimes|from time to time|only sometimes)", "odd"],
  ["(?:normal|normally|ok|okay|good) (?:well )?not (?:{adv} )?(?:normal|normally|ok|okay|good)", "odd"],
  ["(?:one|1|a) (?:big |deep |small |single |little )*breath ~6 (?:nothing|then|stops|again|long time)", "odd"],
  ["(?:once|only|one breath|a breath|breath) ~3 (?:every|each|per) ~2 (?:seconds|secs|sec|minute|minutes)", "odd"],
  ["(?:{breath}) (?:is |are |s |it is |sounds |{adv} )*(?:normal|normally|ok|okay|fine|good|well|regular|regularly|steady|steadily|calmly|calm|quietly|alright|evenly|even)", "normal"],
  ["normal (?:{breath})", "normal"],
  ["(?:{breath})", "yes", "weak"],
  ["(?:feel|hear|see) (?:some |the |his |her )*air (?:from|coming|on|out)", "yes"],
  ["(?:chest|belly|stomach) (?:is |goes |s )?(?:{adv} )*(?:moving|going up|rising|goes up)", "yes"],
];

const BLEEDING: Rule<"none" | "some" | "heavy">[] = [
  ["(?:not|isn t) (?:{adv} )*(?:much|a lot|too much|so much|bad|heavily|heavy)(?: of)?(?: blood| bleeding)?", "some"],
  ["(?:nosebleed|nose bleed|bleeding nose)", "some"],
  ["(?:nosebleed|nose bleed) (?:that |which |it |and |has |{adv} )*(?:will|does|is|can) not (?:{adv} )*(?:stop|stopping)|(?:soaking|soaked|coming|running|pouring) (?:right )?through|(?:puddle|river|lot|lots|loss) of blood|(?:lost|losing) (?:{adv} |a |so )*(?:lot|much|lots|litres?|liters?)", "heavy"],
  ["(?:no|not any|without|zero) (?:{adv} |more |visible )*(?:blood|bleeding|bleed)|(?:can not|do not|could not|did not) (?:{adv} )*(?:see|find|notice) (?:any |much |{adv} )*(?:blood|bleeding)", "none"],
  ["not (?:{adv} )*(?:bleeding|bleed|blood)", "none"],
  ["(?:bleeding|blood) (?:has |have |is |s )?(?:{adv} )*(?:stopped|over|gone)", "none"],
  ["(?:blood|bleeding|bleeds|bleed) (?:is |was |s |it is |are |coming |comes |come |out |running |all |and |has |him |from |of |under |on |off |{poss} |{body} |it |he |she |we |{adv} )*(?:{lot})", "heavy"],
  ["(?:{lot}|full|covered|soaked|pool|losing) (?:of |in |with |and |his |her |from |off |{adv} |a |losing )*(?:blood|bleeding)", "heavy"],
  ["(?:bleeding|blood|it) (?:still |just )?(?:will|does|do|did|is|can) not (?:{adv} )*(?:stop|stopping|be stopped)", "heavy"],
  ["blood (?:is |s )?(?:still )?(?:go|goes|going|coming|comes) (?:right )?through", "heavy"],
  ["can not stop (?:the |this )?(?:blood|bleeding)", "heavy"],
  ["(?:bleeding|bleeds|bleed|bled|blood)", "some", "weak"],
];

const PROBLEM: Rule<ProblemId>[] = [
  ["(?:in|into|started|having) (?:labour|labor)|(?:{poss} |the )?waters? (?:has |have |just |{adv} )*(?:broke|broken|breaking)|(?:baby|head) (?:is |s |{adv} )*(?:coming(?! (?:round|to|back|home))|crowning|showing)|(?:see|feel) (?:the |a |its |his |her |baby s )*(?:head|hair)(?: coming| already| now)|see the head|(?:giving|gives|gave|give) birth|(?:having|delivering) (?:the|a|our|her|my) baby(?: now| here| right now)?|contractions|about to (?:deliver|give birth)", "birth"],
  ["(?:swallowed|swallow|swallows|inhaled) (?:a |an |some |the )*(?:coin|marble|toy|button|bead|lego|bone|fish bone|peanut|grape|nut|sweet|magnet|ball|stone|key|ring)|(?:went|gone|go|goes) down the wrong (?:way|pipe|hole)|(?:fish )?bone in (?:the |{poss} )?throat|marble in (?:the |{poss} )?mouth", "choking"],
  ["(?:nosebleed|nose bleed)", "bleeding", "weak"],
  ["side of (?:{poss} )?(?:face|mouth|body) (?:is |has |s |are |gone |went |looks |all |{adv} )*(?:droopy|drooping|drooped|down|numb|weak|dead|hanging|paralysed|paralyzed|limp|slack|falling)|(?:{body}|side) (?:is |are |has |s |gone |went |{adv} )*(?:paralysed|paralyzed|numb|weak|limp|useless)|paralysed|paralyzed|can not (?:move|feel|use|lift) (?:{poss} |the )*(?:left|right|one|whole) (?:side|arm|hand|leg)", "stroke"],
  ["foam(?:ing)? (?:at|from|in|out|coming|on)|eyes (?:have |has |are |{adv} )*(?:rolled|rolling|turned|gone) (?:back|up|white|into)|twitching|(?:she|he) is shaking (?:again|uncontrollably|violently|badly|like crazy)|shaking uncontrollably", "seizure"],
  ["(?:acid|chemical|chemicals|bleach|oven cleaner) (?:has |was |is |got |went |{adv} )*(?:splashed|spilled|spilt|thrown|on|in|into|over)", "burn"],
  ["chest (?:feels|felt|feeling|gets|got|is getting) (?:{adv} |like |really |a bit )*(?:tight|heavy|bad|painful|funny|crushed|pressure|something)", "chest-pain"],
  ["(?:tongue|lips|lip|face|throat|eyes|neck|mouth) (?:is |are |s |has |have |{adv} |all |getting |whole )*(?:swelling|swollen|puffed|swells|puffy|blown up)|swollen (?:face|tongue|lips|throat|eyes)|hives|rash all over", "allergy"],
  ["(?:pulled|pull|took|dragged|got|fished|brought) (?:a |the |my |him |her |them |this |little |young |[^ |]+ )*(?:out of|from) (?:the )?(?:river|sea|lake|pool|water|pond|canal|swimming pool|well|bath|bathtub)|(?:fell|fallen|fall|falls|jumped|slipped|went) (?:in|into|in to) (?:the |a )*(?:river|sea|lake|pool|water|pond|canal|swimming pool|well|bath|bathtub|drain)", "drowning"],
  ["(?:touched|touching|touch|hit|grabbed|holding) (?:a |the |an |some )*(?:power line|power cable|live wire|high voltage|electric fence|transformer)|high voltage|(?:got|was|were|been) (?:a |badly )?(?:zapped|shocked)", "electricity"],
  ["(?:car|bus|truck|lorry|train|van|taxi|motorbike|motorcycle|scooter|bike|bicycle|cyclist|pedestrian) (?:versus|vs|against|into|has gone into|went into)|(?:car|bus|truck|lorry|van|taxi|minibus|jeep|tractor) (?:has |have |just |{adv} )*(?:rolled|flipped|turned|tipped|went|gone) (?:over|upside)|(?:got|been|was|were|is|he|she|just) (?:run|ran|knocked) (?:over|down)(?: by| at| on| and|$)|crashed into|crashed (?:his|her|the|my|our) (?:car|bike|scooter|motorbike)|hit and run|head on", "traffic"],
  ["(?:cyclist|pedestrian|biker|motorcyclist|motorcycle|motorbike|scooter|bike|car|bus) (?:crash|crashed|accident|s been|has been|got|was) ?(?:hit|knocked|run|struck|crushed)?", "traffic"],
  ["(?:brick|bricks|stone|rock|tree|branch|beam|tile|box|boxes|shelf|something|glass|wall|ceiling|metal|pipe|tv|wardrobe|machine|ladder) (?:has |have |just |{adv} )*(?:fell|fallen|falls|fall|dropped|collapsed|came down) (?:down )?(?:on|onto|over)", "injury"],
  ["(?:{body}) (?:has |have |is |are |got |s |been |was |were |{adv} |nearly |almost )*(?:cut off|chopped off|sliced|torn off|ripped|missing|amputated|caught in|stuck in|trapped)", "injury"],
  ["(?:dog|dogs|cat|monkey|horse|cow|animal|pig|shark) (?:has |have |just |{adv} )*(?:bit|bitten|bites|bite|attacked|kicked|mauled)|(?:bitten|bit|kicked|attacked) by (?:a |the |my |his |some )*(?:[^ |]+ )?(?:dog|cat|monkey|horse|cow|animal)|dog bite", "injury"],
  ["(?:snake|scorpion|spider|jellyfish) (?:has |just |{adv} )*(?:bit|bitten|bites|bite|stung|sting)|(?:bitten|bit|stung) by (?:a |the |some )*(?:[^ |]+ )?(?:snake|scorpion|spider|jellyfish)|(?:snake|scorpion|spider) ?bite|snakebite", "poison"],
  ["(?:inhaled|inhaling|inhale|breathed in|breathing in) (?:the |some |a lot of |too much |all |that )*(?:smoke|gas|fumes|chemical|chemicals|chlorine)|(?:ate|eaten|eat|eats|swallowed) (?:some |a |the |poisonous |wild |red |{adv} )*(?:berries|mushrooms|mushroom|plant|leaves|rat poison|soap)", "poison"],
  ["(?:from|in|because of|by) the (?:{adv} )?heat|(?:working|standing|walking|been) (?:out )?in the (?:hot )?(?:sun|heat)", "heat"],
  ["(?:choking|chokes|choked|choke)", "choking"],
  ["(?:stuck|lodged|something|coin|food|meat|sweet|bone|grape|toy|piece|caught) (?:in|down) (?:{poss} |baby |babys |s |{he} )*throat", "choking"],
  ["(?:can not|could not) swallow ~3 stuck", "choking"],
  ["(?:blood|bleeding|bleeds|bleed|bled)", "bleeding", "weak"],
  ["(?<!heat )(?<!sun )(?:stroke|strokes)", "stroke"],
  ["(?:face|mouth|cheek) (?:is |s |has |are |became |become |looks |like |this |all |to )*(?:hanging|drooping|droops|drooped|droopy|crooked|dropped|hangs|falling|sagging|twisted|lopsided|one side|numb)", "stroke"],
  ["(?:can not|could not|unable to) (?:{adv} )*(?:lift|raise|move) (?:{poss} )?(?:left |right |one )?(?:arm|hand|side|leg)", "stroke"],
  ["(?:can not|could not|unable to) (?:{adv} )*(?:speak|talk|say (?:the |any )?words?) (?:properly|right|clearly|well|normally|the words)", "stroke"],
  ["(?:speech|talking|words|speaking|voice) (?:is |are |s |has )?(?:{adv} |become |became |all )*(?:slurred|slurring|strange|mixed up|funny|unclear)|slurring|slurred", "stroke"],
  ["(?:one|left|right) side (?:of ~3 )?(?:is |s |has |gone )*(?:numb|weak|paralysed|paralyzed|dead)", "stroke"],
  ["(?:seizure|seizures|convulsion|convulsions|convulsing|epilepsy|epileptic|fitting|spasms|jerking)", "seizure"],
  ["(?:having|had|has|have|in|with|a) (?:a |an |another )?(?:fit|fits|epi)", "seizure"],
  ["(?:shaking|trembling|jerking|twitching) (?:all over|everywhere|badly|on the floor|and (?:his|her) eyes|whole body)|(?:whole |all )?body (?:is |s )?shaking", "seizure"],
  ["(?:scald|scalded|scalds|scalding)", "burn"],
  ["(?:burned|burnt|burn|burns) (?:{poss} |himself|herself|myself|themselves|itself|hand|face|arm|leg|with|on (?:the |{poss} )?{body}|all over)", "burn"],
  ["(?:{he}|{body}) (?:{be} |{adv} |badly |{poss} )*(?:burned|burnt|a burn|burns)", "burn"],
  ["(?:boiling|hot) (?:water|oil|tea|coffee|soup|milk) ~3 (?:on|over|into)", "burn"],
  ["heart attack|cardiac", "chest-pain"],
  ["chest (?:is |s |are |area )?(?:{adv} )*(?:pain|pains|hurts|hurting|hurt|ache|aches|tight|pressure|heavy|burning)", "chest-pain"],
  ["(?:pain|pains|pressure|tightness|ache|hurts|hurting|hurt|stabbing|heavy|weight|squeezing) (?:is |in |on |inside |across |{poss} |{adv} |left |side |of |middle )*chest", "chest-pain"],
  ["(?:asthma|asthmatic|inhaler)", "breathing-trouble"],
  ["(?:allergic|allergy|anaphylactic|anaphylaxis|epipen)", "allergy"],
  ["(?:bee|wasp|hornet) ?(?:sting|stung|stings)|stung by", "allergy"],
  ["(?:drowned|drowning|drowns|drown)", "drowning"],
  ["(?:from|out of|under|in) (?:the )?(?:river|sea|lake|pool|water|pond|canal|bath|bathtub) ~4 (?:(?:not|no|stopped) (?:{adv} )*(?:{breath}|moving|responding|reacting|awake|answering)|blue|unconscious|limp|lifeless|floppy)", "drowning"],
  ["(?:take|took|taken|pulled|pull|got|dragged|get|fished|brought) (?:him|her|them|a \\w+|the \\w+|my \\w+) (?:out )?(?:from|out of|out) (?:the )?(?:river|sea|lake|pool|water|pond|canal|swimming pool)", "drowning"],
  ["(?:electric|electrical|electricity) (?:shock|shocked|shocks)|electrocuted|shocked by electricity|electrocution", "electricity"],
  ["(?:got|gets|get|had|has|have|a) (?:a |an )?shock (?:from|and|when|of)", "electricity"],
  ["(?:touched|touching|touch|grabbed|holding) (?:a |the |an |some )*(?:electric |live |power |electrical )?(?:wire|wires|cable|socket)", "electricity"],
  ["playing with (?:the |a )*(?:socket|wire|electricity)", "electricity"],
  ["(?:hit|struck|run over|ran over|knocked down|knocked over|knocked off|crushed|bumped) (?:by |from |with )(?:a |an |the |some |one |{poss} )*(?:\\w+ )?(?:car|bus|truck|lorry|tram|train|van|taxi|motorbike|motorcycle|scooter|bike|bicycle|vehicle|jeepney|matatu|rickshaw|minibus|tuk)", "traffic"],
  ["(?:car|bus|truck|lorry|tram|train|van|taxi|motorbike|motorcycle|scooter|jeepney|matatu|rickshaw|minibus|vehicle|bike|cars|buses|trucks|lorries|motorbikes|motorcycles|scooters|vans|bikes|vehicles) (?:has |have |just |had |into |each other )*(?:hit|hits|collided|crashed|crash|ran over|run over|struck|knocked|collided|overturned|turned over|flipped)", "traffic"],
  ["(?:car|bus|truck|lorry|tram|train|van|taxi|road|traffic|motorbike|motorcycle|scooter|bike|boda|highway) (?:accident|crash|collision|wreck)", "traffic"],
  ["(?:accident|crash|crashed|collision) ~4 (?:car|cars|bus|truck|lorry|motorbike|road|highway|motorway|minibus|van|bikes)", "traffic"],
  ["under (?:a |the )(?:car|truck|bus|lorry|van|train)", "traffic"],
  ["(?:lorry|car|bus|truck|motorbike|van|cars) and (?:a |an |the )?(?:minibus|car|bus|truck|motorbike|van|bike|bicycle|lorry)", "traffic"],
  ["(?:fell|fallen|falls|fall|falling|felt) (?:off|of|from|out|between|into|down (?:the |a |an |some |from |into |off )*(?:stairs|stair|steps|escalator|ladder|well|hole|staircase|cliff|roof))", "fall"],
  ["(?:fell|fallen|falls|falling|had a (?:little |bad )?fall|slipped|slips|slip|tripped|tumbled)", "fall"],
  ["fall (?:down|over|and|in|on)|(?:he|she|they) fall", "fall"],
  ["(?:collapsed|collapse|collapses|collapsing|fainted|faint|faints|fainting|passed out|pass out|blacked out|keeled over)", "collapse"],
  ["(?:dropped|drops|drop|went) (?:down(?! the)|to the (?:floor|ground))", "collapse"],
  ["(?:broken|broke|break|fractured|fracture|dislocated|twisted|snapped) (?:{poss} |a |an |one |both |two |left |right )*(?:{body})", "injury"],
  ["(?:{body}) (?:is |are |s |{adv} |may be |might be |looks |has )*(?:broken|broke|fractured|dislocated|cut|crushed|smashed|cut off)", "injury"],
  ["(?:bone|bones) (?:is |are |s )?(?:{adv} )*(?:outside|out|visible|sticking|coming)", "injury"],
  ["(?:hit|hits|banged|bumped|hurt|hurts|smashed|injured|cracked|knocked) (?:{poss} |own )?(?:{body})", "injury"],
  ["(?:{body}) (?:hit|hits|banged|injury|injuries|wound)", "injury"],
  ["(?:cut|cuts|sliced|chopped) (?:himself|herself|myself|{poss} (?:\\w+ )?(?:{body}))", "injury"],
  ["(?:stabbed|stab|shot|stabbing|wound|wounded|gunshot|crushed|head injury)", "injury"],
  ["go in (?:{poss} )?(?:{body})", "injury"],
  ["(?:poison|poisoned|poisoning|overdose|overdosed|overdosing|od had|od would|od d|od ed|oded|ods|fumes|monoxide|heroin|fentanyl|shooting up|shot up)", "poison"],
  ["(?:took|taken|take|swallowed|swallow|drank|drunk|drink|ate|eaten|eat) (?:{adv} |some |all of |a bottle of |a whole |whole |box |packet |full |entire |extra |too much |too many |a lot of |lots of |all |{poss} |many |the |a |of |bottle )*(?:wrong |sleeping )?(?:pill|pills|tablet|tablets|medicine|medicines|bleach|chemical|chemicals|battery|cleaner|pesticide|something at a party|drugs|mushrooms|detergent)", "poison"],
  ["(?:took|taken) something", "poison"],
  ["(?:gas|gases) (?:smell|leak|leaking) ~9 (?:dizzy|sick|sleepy|unconscious|vomiting|faint|headache)", "poison"],
  ["(?:sugar|glucose) (?:is |was |went |has |gone |got |are |dropped |{adv} |too |very )*(?:low|down|dropped)|low (?:blood )?sugar|hypoglycemia|hypoglycaemia|a hypo|diabetic hypo", "low-sugar"],
  ["(?:diabetes|diabetic|insulin)|sugar (?:is |of |at |level |reading |was |only |{adv} )*(?:[23456]\\d)", "low-sugar"],
  ["(?:heat ?stroke|heatstroke|sun ?stroke|sunstroke|heat exhaustion|overheated|too much sun|too much heat)", "heat"],
  ["(?:all day |hours |whole day )?in the (?:hot )?sun ~9 (?:hot|dizzy|confused|faint|sick)", "heat"],
  ["(?:fever|temperature|vomiting|diarrhoea|diarrhea|sick|ill|dizzy|dizziness|flu|migraine|weak|high blood pressure|bp)", "unwell"],
  ["(?:stomach|belly|tummy|kidney|back|head) (?:is |s )?(?:{adv} )*(?:pain|ache|hurts|hurting|cramps)|(?:pain|ache) in (?:{poss} )*(?:stomach|belly|tummy|back|head)|headache|stomachache|unwell", "unwell"],
];

const DANGER: Rule<DangerId>[] = [
  ["(?:from|by|breathing|breathed|breathes|inhaled|inhaling) (?:in )?(?:{adv} |the |a |some |all |in )*(?:gas|fumes|carbon monoxide|exhaust|car exhaust|paint fumes)(?! (?:station|bill|man))", "gas"],
  ["(?:{he}|there is|men|people|child|children|dog) ~6 (?:in|into|under) the (?:river|sea|lake|water|canal|pond|ocean|sewer)(?! (?:park|side|bank|road|street))|drowning(?: right)?(?: now)? (?:in|out)|(?:is|are) drowning", "water"],
  ["(?:cars|trucks|traffic|lorries|bikes|motorbikes|buses|vehicles|they) (?:{be} |{adv} |other |keep )*(?:racing|whizzing|flying|zooming|shooting|swerving|tearing) (?:past|by|around|towards)", "traffic"],
  ["(?:stinks|stink|reeks|reek|smells|smell) (?:strongly |badly |really )?of (?:gas|petrol|fumes)|(?:carbon monoxide|gas|co) (?:alarm|detector) (?:is |{adv} )*(?:beeping|going off|ringing|on|screaming)", "gas"],
  ["(?:water|waters|flood|river|tide|sea) (?:{be} |{adv} |already )*(?:halfway|half way|up to|risin|rising|at the|over the|in the house|coming in|knee deep|waist deep)", "water"],
  ["(?:rocks|stones|bricks|tiles|mud|boulders|branches) (?:{be} |{adv} |keep |keeps )*(?:rolling|coming|tumbling|sliding|raining|dropping) (?:down|onto|on)|(?:scaffolding|wall|ceiling|roof|tree|crane|sign|pole|ladder) (?:{be} |{adv} )*(?:wobbling|swaying|cracking|leaning|creaking|loose)", "falling"],
  ["(?:waving|swinging|holding) (?:it|a knife|the knife|a gun|the gun|a machete) (?:around|about|at)|(?:he|she|they) (?:says |say |said )?(?:he|she|they|he will|they will|is going to|will) (?:will |going to )?(?:kill|hurt|stab|shoot) (?:us|me|you|everybody)|trying to (?:get|break) in|has (?:a |the )?(?:knife|gun) at", "violence"],
  ["(?:wire|cable|cord) (?:is |s |{adv} )*still in (?:his|her|the) hands?|can not let go of (?:the |it)|(?:wire|cable|plug|socket|machine) ~8 can not let go", "electricity"],
  ["(?:cars|trucks|traffic|lorries|bikes|motorbikes|buses|vehicles) (?:{be} |{adv} |other |go |keep )*(?:driving|passing|coming|going|go|pass|speeding|moving|drive|come|rushing|everywhere|flying)", "traffic"],
  ["(?:in the )?middle of (?:the |a )?(?:road|street|highway|motorway|junction)|on a busy road|busy (?:road|street)", "traffic"],
  ["(?<!fire )(?:smoke|flames|flame)", "fire"],
  ["(?:on fire|a fire|the fire|big fire|there is fire|fire is|house fire|caught fire|catching fire)", "fire"],
  ["(?:house|car|cars|building|kitchen|curtains|curtain|room|truck|bus|shop|flat|roof|bed|engine|it|one|tree|grass|bike|something) (?:{be} |{adv} )*burning", "fire"],
  ["(?:wire|wires|cable|cables|power line|electricity|power|current) (?:{be} |{adv} )*(?:hanging|live|sparking|down|on|lying|loose|touching|in the water|making)", "electricity"],
  ["(?:making )?sparks|stuck to (?:it|the wire|the cable|the machine)|live wire|live cable", "electricity"],
  ["(?:water|river|sea|flood|tide) (?:{be} |{adv} |level )*(?:rising|going up|coming|rise|getting higher|deep|higher|at our|up to|to our)", "water"],
  ["(?:flood|flooded|flooding|floods)", "water"],
  ["(?:gas|petrol|gasoline|fuel) (?:smell|leak|leaking|is leaking|smells|everywhere)|smell(?:s|ing)? (?:of |like )?(?:strong |strongly of )?(?:gas|petrol|gasoline)|gas leak", "gas"],
  ["(?:fighting|fight|fights) (?:with|each|again|outside|near|here|everyone|there)|(?:is|are|still) fighting(?! for)|(?:has|have|with|holding) (?:a |an |the |got a )*(?:knife|gun|weapon|machete|bat)|shooting|gunman|attacker|attacking|robbers?|threatening", "violence"],
  ["(?:going to|gonna|about to|may|might|could|can|will) (?:also )?(?:fall|collapse|come down|crash down)|(?:falling|loose) (?:bricks|stones|rocks|glass|tiles|debris)|(?:bricks|stones|rocks|debris|tiles|glass) (?:are |is )?(?:{adv} )?falling", "falling"],
];
const SAFE = w("(?:everything|it|we|all) (?:is |are )?(?:all )?(?:ok|okay|fine|good|clear|quiet) (?:around|here)|(?:is |are |all |now |feel |we |totally |quite )*safe|no danger|nothing dangerous|not dangerous|no (?:more )?(?:fire|smoke|traffic|gas|danger)|(?:nobody|no one is|no one|not) (?:{adv} )?fighting|out of danger|nothing (?:around|here|near)");
const OFF = w("(?:turned|turn|switched|switch|closed|cut|shut) (?:off |down )?(?:the )?(?:electricity|power|gas|current|main|mains|engine)(?: off)?");

const compiled = new Map<unknown, { re: RegExp; value: unknown; strong: boolean }[]>();
function rules<V>(list: Rule<V>[]): { re: RegExp; value: V; strong: boolean }[] {
  let done = compiled.get(list) as { re: RegExp; value: V; strong: boolean }[] | undefined;
  if (!done) {
    done = list.map(([s, value, weak]) => ({ re: w(s), value, strong: !weak }));
    compiled.set(list, done);
  }
  return done;
}

function marks<V>(line: Line, list: Rule<V>[]): Mark<V>[] {
  const out: Mark<V>[] = [];
  for (const r of rules(list)) for (const f of line.all(r.re)) out.push({ value: r.value, i: f.i, j: f.j, strong: r.strong });
  return out.sort((a, b) => a.j - b.j || a.i - b.i);
}

/** A finding that lies inside a longer one of the same list says nothing of its own. */
function outer<V>(list: Mark<V>[]): Mark<V>[] {
  return list.filter((a) => !list.some((b) => b !== a && b.i <= a.i && b.j >= a.j && (b.j - b.i > a.j - a.i || (b.strong && !a.strong))));
}

/* --------------------------------------------------------------- yes and no */

const PAST = w("(?:was|were|had been|used to be) (?:{adv} |fine |ok |okay |still )*(?:{breath}|talking|awake|conscious|okay|ok|fine|normal|speaking|answering)");
/** "It isn't a stroke", "nobody stabbed him": what is denied is no cue. */
const DENIED = words("(?:not|no|never|nobody|without|did not|only|like(?: he is| she is)?)(?: a| an| the| his| her| my| from)*(?: [^ |]+)?$");
/** What one problem explains, another one does not need to. */
function allowed(p: ProblemId, seen: Map<ProblemId, unknown>, line: Line): boolean {
  const has = (...list: ProblemId[]) => list.some((x) => seen.has(x));
  switch (p) {
    case "collapse": return !has("fall", "traffic", "choking", "drowning", "electricity", "seizure", "poison", "injury") && !line.has(w("ladder|stairs|balcony|roof"));
    case "stroke": return !has("electricity", "traffic", "fall", "injury", "burn", "allergy", "heat", "seizure", "low-sugar");
    case "seizure": return (!has("electricity", "stroke", "low-sugar") && !line.has(w("cold|fear|scared|afraid|sugar|diabetic|fever"))) || line.has(w("fit|fits|seizure"));
    case "choking": return !has("drowning", "allergy") || line.has(w("stuck|lodged|wrong way|wrong pipe"));
    case "injury": return !has("choking", "burn", "electricity");
    case "traffic": return !line.has(w("traffic is|in traffic"));
    case "burn": return !has("heat", "allergy") || line.has(w("skin|blisters?|scald|scalded"));
    case "breathing-trouble": return !has("choking", "drowning", "poison");
    case "allergy": return !has("poison", "choking");
    case "poison": return !has("allergy") || line.has(w("pills?|tablets?|bleach|cleaner"));
    case "heat": return !has("burn", "seizure", "traffic", "injury", "electricity");
    case "chest-pain": return !has("injury", "burn", "traffic", "fall", "electricity") || line.has(w("heart attack|angina"));
    case "fall": return !has("traffic", "drowning", "electricity", "burn", "seizure", "injury");
    default: return true;
  }
}

const UNSURE =
  w("(?:do not|did not|not|can not|could not|hard to|difficult to|no) (?:{adv} )*(?:know|sure|tell|see|say|remember|idea|clear)(?: for sure)?(?: (?:if|whether|how|that|what|where|who|when|which))?|no idea|no clue|dunno|i am new here|(?:he|she) is a stranger|never (?:seen|met) (?:him|her)(?: before)?|(?:have not|did not) (?:{adv} )*(?:looked|look|checked|check|counted|count|asked|ask)");

export function understandEn(said: Said): Understanding {
  const asked = isCheck(said.asked) ? null : (said.asked ?? null);
  const line = lineEn(said.text, asked);
  const n = line.toks.length;
  const out: Understanding = { facts: {}, unknown: [], acts: [], who: null, body: { pregnant: null, large: null, wheelchair: null, cough: null }, self: null, panic: 0 };
  if (!n) return out;
  out.body = { pregnant: pregnantEn(line, said.asked === "pregnant"), large: largeEn(line), wheelchair: chairEn(line), cough: coughEn(line) };
  const acts = new Set<ActId>();
  const quote = (m: { i: number; j: number }) => line.quote(m.i, m.j);

  /* Who is ill. */
  const others = line.toks.some((k, i) => OTHER.test(k.t) && k.t !== "it" && k.t !== "one" && k.t !== "people" && k.t !== "nobody" && k.t !== "somebody" && !/^(is on|s on|is at|is not here|is in america)/.test(line.words(i + 1, i + 3)));
  const own = line.has(w("(?:it is |its )?(?:myself|me who is hurt|only me|me my|about me)|i (?:am|have|had|broke|fell|slipped|think i broke|feel|cut|burned|got) (?:{adv} |a |an |my |had |hurt |been |having |the |strong |bad |terrible |awful |horrible |big |sharp |stabbing |heavy |huge |severe |burning |crushing |this |some )*(?:{body}|pain|pains|pressure|hurt|injured|sick|ill|fallen|chest|bleeding|dizzy|broken|fall|little|asthma|heart attack|stroke|allergic)|my (?:left |right )?(?:{body}) (?:is |s |{adv} )*(?:broken|broke|hurts|cut|bleeding|burned)|i (?:broke|cut|burned|slipped|fell)|(?:pain|pains|pressure|ache|burning|tightness|weight|numbness|feeling) (?:{adv} )*(?:in|on|across|behind|around) my|i (?:{adv} )*(?:got|was|been) (?:{adv} )*(?:stung|bitten|bit|burned|burnt|stabbed|shot|hit|run over)|my (?:blood )?sugar (?:is|s|has|keeps|went|dropped)|i (?:am|m|have) (?:{adv} |a |an |having |feeling )*(?:diabetic|diabetes|hypo|low (?:blood )?sugar)|my (?:tongue|throat|lips) (?:is |are |s |{adv} )*(?:swelling|swollen|closing|itching|numb|tight)|i (?:{adv} )*(?:took|have taken|swallowed|drank|ate|overdosed)(?: on)? ~5 (?:pills?|tablets?|bleach|medicine|medication|poison|berries|mushrooms|cleaner|paracetamol|drugs|something bad)"));
  out.self = own && !line.has(w("my (?:hands|arms|heart|legs) (?:are|is|hurt) (?:{adv} )*(?:shaking|beating|tired|dead|racing)")) ? (others && !line.has(w("(?:myself|only me|me my|i live alone)")) ? null : true) : others ? false : null;
  if (said.self !== undefined && said.self !== null && out.self === null) out.self = said.self;
  const patientSelf = out.self === true || (said.self === true && !others);
  /** Words about the caller do not count when somebody else is ill. */
  const about = <V,>(list: Mark<V>[]) =>
    list.filter((m) => {
      // "I can not wake him" is about him.
      if (/(?:^| )(?:wake|woken|rouse|get him|get her)(?: |$)/.test(line.words(m.i, m.j)) || /^(him|her|them)$/.test(line.words(m.j, m.j + 1))) return true;
      const s = subject(line, m.i + (/^(i|he|she|they)$/.test(line.toks[m.i].t) ? 1 : 0));
      return patientSelf ? true : s !== "self" || !(others || asked || said.self === false);
    });

  /* What the caller does not know: "I can not tell if he is breathing". */
  const unsure = line.all(UNSURE);
  const doubt = (m: { i: number }) => unsure.some((u) => u.j <= m.i && m.i - u.j <= 4 && /(if|whether|sure|tell|know)$/.test(line.words(u.i, u.j)) && !line.words(u.j, m.i).includes("|"));
  for (const u of unsure) {
    const words5 = line.words(u.i, Math.min(n, u.j + 7));
    if (/^not (sure|really sure)?$/.test(words5) && asked === null) continue;
    let fact: FactId | null = null;
    const after = line.words(u.j, Math.min(n, u.j + 7));
    if (/breath/.test(after)) fact = "breathing";
    else if (/(where|address|street|place|this is)/.test(`${line.words(u.i, u.j)} ${after}`) && /(where|address|which street|name of)/.test(`${line.words(u.i, u.j)} ${after}`)) fact = "place";
    else if (/how (many)/.test(`${line.words(u.j - 1, u.j)} ${after}`)) fact = "people";
    else if (/how old|age/.test(`${line.words(u.j - 1, u.j)} ${after}`)) fact = "age";
    else if (/what (has )?happen/.test(`${line.words(u.j - 1, u.j)} ${after}`)) fact = "happened";
    else if (/(blood|bleed)/.test(after)) fact = "bleeding";
    else if (/(awake|conscious)/.test(after)) fact = "awake";
    else if (/(number|phone)/.test(after)) fact = "phone";
    else if (asked && !/(see|say)$/.test(line.words(u.i, u.j))) fact = asked;
    else if (asked && /can not (see|say)/.test(line.words(u.i, u.j)) && !/(him|her) (breath|bleed)/.test(after)) fact = asked;
    if (fact) {
      acts.add("dont-know");
      if (!out.unknown.includes(fact)) out.unknown.push(fact);
    }
  }

  /* Short answers. */
  const first = line.toks[0].t;
  const yes = /^(yes|okay yes|correct|right|exactly|sure|yeah)$/.test(first) || line.has(w("^ yes"));
  const no = (first === "no" && !line.has(w("^ no (?:one|body|ones|pulse|blood|bleeding|danger|fire|smoke|traffic|breath|air|more|answer|reaction|response|other|water|gas)"))) || (first === "not" && n <= 3);
  /** "I don't think so", "let me check, no he is not": a no that does not stand at the beginning. */
  const lateNo = asked !== null && line.has(w("i do not think so|i do not believe so|no (?:he|she|it|they|there) (?:is|does|has|are) not$|(?:he|she|it|they|there) (?:is|does|are) not$"));
  const lateYes = asked !== null && line.has(w("(?:i think|i believe) so(?: yes)?|yes$"));
  const answersNo = (no || (lateNo && !yes)) && asked !== null && !line.has(/^ no (?:wait|idea|sorry) /);
  if ((yes || (lateYes && !no)) && asked) acts.add("yes");
  if (answersNo && asked !== "place" && asked !== "happened" && !line.has(/^ no idea /) && no) acts.add("no");

  /* Awake. */
  let awake = about(outer(marks(line, AWAKE))).filter((m) => !doubt(m));
  awake = awake.filter((m) => {
    const before = line.words(Math.max(0, m.i - 3), m.i + 1);
    const thing = line.words(Math.max(0, m.i - 3), m.i);
    if (m.value === "no" && /(wall|roof|building|house|bridge|ceiling|scaffolding|floor)( has| have| just)*$/.test(thing)) return false;
    if (m.value === "no" && /(nearly|almost)/.test(before)) return false;
    if (m.value === "no" && /(?:move|moving)$/.test(line.words(m.i, m.j)) && /(chest|belly|stomach|arm|leg|hand|foot|side|neck|finger|fingers|legs|arms|car|it)( is| does| can| s)*$/.test(line.words(Math.max(0, m.i - 3), m.i + 1).replace(/ not$/, ""))) return false;
    if (m.value === "yes" && stranger(line, m.i)) return false;
    if (/(was|were) (?:still )?(talking|awake|conscious|speaking)/.test(line.words(m.i, m.j)) || /(was|were)$/.test(thing)) return m.value === "no";
    return true;
  });
  let awakeNow = last(line, awake, "dazed");
  /* Breathing. */
  let breath = about(outer(marks(line, BREATHING))).filter((m) => !doubt(m));
  const past = line.all(PAST);
  breath = breath.filter((m) => !(["yes", "normal"].includes(m.value) && past.some((p) => p.i <= m.i && p.j >= m.i)));
  const patientOut = awake.some((m) => m.value === "no");
  if (!breath.some((m) => m.value !== "none") || past.length) {
    // "and now nothing" and "not now" only say something after breathing was mentioned.
    if (!line.has(w("{breath}"))) breath = breath.filter((m) => !/nothing$/.test(line.words(m.i, m.j)));
  }
  if (past.length && line.has(w("(?:but |and )?(?:not now|now (?:he|she) (?:is|does) not|not any more|not anymore)")) && line.has(w("(?:was|were) ~2 {breath}"))) {
    const m = line.all(w("(?:but |and )?(?:not now|now (?:he|she) (?:is|does) not|not any more|not anymore)"))[0];
    breath.push({ value: "none", i: m.i, j: m.j, strong: true });
  }
  let breathNow = last(line, breath, "odd");
  /* Bleeding. */
  let blood = outer(marks(line, BLEEDING)).filter((m) => !doubt(m));
  blood = blood.filter((m) => !/(there was|from the meat|see the|saw the)/.test(line.words(Math.max(0, m.i - 2), m.i + 1)) || m.value !== "some");
  let bloodNow = last(line, blood, "heavy");

  /* "no wait he is", "there is": a yes or a no without the word itself turns the last one round. */
  const flips = line.all(w("(?:no |wait |oh |god |actually |sorry |but |yes |now )+(?:he|she|there|it) (?:is|does|has) not|(?:no |wait |oh |god |actually |sorry |but |yes |now )+(?:he|she|there|it) (?:is|does|has)"));
  for (const f of flips) {
    const rest = line.words(f.j, f.j + 2);
    const says = [breathNow, awakeNow, bloodNow].filter((m): m is NonNullable<typeof m> => !!m && m.j <= f.i).sort((a, b) => b.j - a.j)[0];
    if (!says || (rest && !/^(\||there|he|she|i|now|just|loads|lots|and|oh)/.test(rest))) continue;
    const neg = / not$/.test(f.m[0]);
    if (says === breathNow) breathNow = { ...f, value: neg ? "none" : "yes", strong: true };
    else if (says === awakeNow) awakeNow = { ...f, value: neg ? "no" : "yes", strong: true };
    else if (says === bloodNow) bloodNow = { ...f, value: neg ? "none" : line.has(w("(?:loads|lots|a lot|so much|too much)")) ? "heavy" : "some", strong: true };
  }

  /* An answer that has only a yes, a no or a measure in it. */
  if (asked === "awake" && !awakeNow && !out.unknown.includes("awake")) {
    if (!answersNo && line.has(w("sort of|kind of|half|hardly|barely|partly|not fully"))) awakeNow = { value: "dazed", i: 0, j: Math.min(n, 3), strong: true };
    else if (answersNo || line.has(w("nothing|not at all|not really"))) awakeNow = { value: line.has(w("not really")) ? "dazed" : "no", i: 0, j: Math.min(n, 3), strong: true };
    else if (yes || lateYes || line.has(/^ (?:i think so|he is|she is|still)(?! not) /)) awakeNow = { value: "yes", i: 0, j: Math.min(n, 2), strong: true };
    else if (line.has(w("sometimes|a little|a bit|half|sort of|kind of|hardly|barely|partly|not fully"))) awakeNow = { value: "dazed", i: 0, j: Math.min(n, 3), strong: true };
  }
  if (asked === "breathing" && !out.unknown.includes("breathing")) {
    // "No, he does not answer": that is about the waking, and the breath stays open.
    if (!breathNow && !(awakeNow?.value === "no" && !line.has(w("nothing|stopped|not at all")))) {
      if (answersNo || line.has(w("nothing|not at all|not any ?more|(?:he|she|it) (?:has |just )*stopped|^ stopped"))) breathNow = { value: "none", i: 0, j: Math.min(n, 3), strong: true };
      else if (line.has(w("(?:great|much|a lot of|with) effort|with difficulty|(?:very |too |so )fast|fast and|laboured|labored|struggling|heavily|hard"))) breathNow = { value: "hard", i: 0, j: n, strong: true };
      else if (line.has(w("sometimes|now and then|from time to time|very slowly|very slow|slowly|strange|weird|barely|hardly|a little|shallow|weak|weakly|noisy|faint|irregular|not normal|not normally|rattling|every ~3 (?:seconds|secs|minutes?)"))) breathNow = { value: "odd", i: 0, j: n, strong: true };
      else if (line.has(w("normal|normally|fine|regular|regularly|okay|evenly|even|calmly|calm|steady|steadily|quietly|well"))) breathNow = { value: "normal", i: 0, j: n, strong: true };
      else if (yes || lateYes || line.has(/^ (?:i think so|he is|she is|he does|she does)(?! not) /)) breathNow = { value: "yes", i: 0, j: Math.min(n, 2), strong: true };
      else if (line.has(w("(?:very )?(?:fast|heavy|hard|heavily|quickly|badly|difficult)|(?:with |has )?(?:{adv} |great |a lot of )*(?:difficulty|difficulties|effort|trouble)"))) breathNow = { value: "hard", i: 0, j: n, strong: true };
    }
  }
  if (asked === "bleeding" && !bloodNow && !out.unknown.includes("bleeding")) {
    if (line.has(w("(?:{lot}|alot|pumping|tons|flowing|soaking|spraying|quickly|fast)")) && !answersNo && !line.has(w("not (?:{adv} )*(?:much|a lot|too much|so much|bad)"))) bloodNow = { value: "heavy", i: 0, j: n, strong: true };
    else if (answersNo || line.has(w("none|nothing"))) bloodNow = { value: "none", i: 0, j: Math.min(n, 3), strong: true };
    else if (yes || line.has(w("(?:a )?(?:little|few|drops|bit|small)|from (?:the |{poss} )?(?:{body}|mouth|nose)|scratch|not (?:{adv} )*(?:much|a lot|too much|so much|bad)"))) bloodNow = { value: "some", i: 0, j: n, strong: true };
  }
  if (bloodNow && bloodNow.value === "some" && line.has(w("(?:loads|lots) of it|(?:it is |its |is )?(?:pouring|spurting|gushing|everywhere|all over)(?! the fire)"))) bloodNow = { ...bloodNow, value: "heavy" };
  if (bloodNow && bloodNow.value === "some" && !bloodNow.strong && /(donat|pressure|sugar|type)/.test(line.words(bloodNow.j, bloodNow.j + 1))) bloodNow = null;

  /* What happened. */
  const seen = new Map<ProblemId, Mark<ProblemId>>();
  for (const m of about(marks(line, PROBLEM))) {
    const before = line.words(Math.max(0, m.i - 4), m.i);
    const text = line.words(m.i, m.j);
    if (/(?:^| )(?:not|no|never|is not|does not have|did not|without|i nearly|i almost)(?: a| an| any| my| have| having| the| get| had)*$/.test(before) && !/^(not|no|can not)/.test(text)) continue;
    if (/(any ?more|longer)$/.test(line.words(m.j, m.j + 2)) && /not/.test(before)) continue;
    if (m.value === "collapse" && /(wall|roof|building|house|bridge|ceiling|scaffolding)( has| have| just)*$/.test(before)) {
      seen.set("injury", { ...m, value: "injury" });
      continue;
    }
    if (/(what if i|if i|afraid (?:to|i|of)|scared (?:to|i)|might|i will|do not want to)(?: \w+)?$/.test(before)) continue;
    if (m.value === "burn" && /(car|house|curtains|building|kitchen)( is| are)*$/.test(before)) continue;
    if (m.value === "fall" && /^(asleep|ill|sick|apart)/.test(line.words(m.j, m.j + 1))) continue;
    if (m.value === "electricity" && /in$/.test(before)) continue;
    if (m.value === "unwell" && doubt(m)) continue;
    if (!seen.has(m.value)) seen.set(m.value, m);
  }
  // What the rules do not know by name may still be described: see cues.ts.
  if (asked !== "phone") {
    const add = (list: readonly Cue[]) => {
      for (const m of about(cues(line, list, w, DENIED))) if (!seen.has(m.value) && allowed(m.value, seen, line)) seen.set(m.value, m);
    };
    add(EN_CUES);
    if (!seen.size && (!asked || asked === "happened" || asked === "place")) add(EN_ILL);
    if (seen.has("bleeding") && !bloodNow) bloodNow = { ...seen.get("bleeding")!, value: line.has(w("spurt|spurts|spurting|everywhere|soaked|soaking|drenched|all over|keeps? coming|comming|will not stop|pad after|a lot|pouring|flooding|running red")) ? "heavy" : "some" };
  }
  if (breathNow?.value === "hard" && awakeNow?.value !== "no" && !line.has(w("(?:{breath}) (?:{adv} )*(?:fast|heavily|heavy|quickly|quick|rapidly)|wheezing|panting")) && !seen.has("choking") && !seen.has("allergy") && !seen.has("drowning")) seen.set("breathing-trouble", { ...breathNow, value: "breathing-trouble" });
  if (bloodNow?.value === "none") seen.delete("bleeding");
  else if (bloodNow && !seen.has("bleeding") && line.has(w("(?:blood|bleeding|bleeds|bleed|bled)"))) seen.set("bleeding", { ...bloodNow, value: "bleeding" });
  if (seen.has("unwell") && line.has(w("(?:gas|petrol|fumes) (?:smell|leak|leaking)|smells? (?:of |like )?(?:strong )?gas"))) seen.set("poison", { ...seen.get("unwell")!, value: "poison" });
  if (seen.has("bleeding") && !bloodNow) seen.delete("bleeding");
  // "A brick fell on his head": it is not the person who fell.
  if (seen.has("fall") && line.has(w("(?:brick|bricks|stone|rock|tree|branch|beam|tile|box|boxes|shelf|something|glass|wall|ceiling|metal|pipe|tv|wardrobe|machine|ladder) (?:has |have |just |{adv} )*(?:fell|fallen|falls|fall)"))) seen.delete("fall");
  if (seen.has("fall") && seen.has("drowning")) seen.delete("fall");
  if (seen.has("choking")) seen.delete("breathing-trouble");
  if (seen.has("traffic") && seen.has("stroke") && !line.has(w("stroke"))) seen.delete("stroke");
  if ((seen.has("fall") || seen.has("injury")) && seen.has("stroke") && !line.has(w("stroke|face|mouth|speech|slurred"))) seen.delete("stroke");
  if (seen.has("bleeding") && /(meat|donat)/.test(line.norm)) seen.delete("bleeding");
  const fall = seen.get("fall");
  if (fall && awakeNow?.value === "no" && !line.has(w("(?:fell|fallen|falls|fall|falling|felt) (?:{adv} )*(?:off|of|from|out|between|into|down (?:the |a |an |some )*(?:stairs|stair|steps|escalator|ladder|well|hole|staircase))|slipped|tripped|slip|tumbled|(?:hit|hits) (?:{poss} )?head|head hit")) && !seen.has("traffic")) {
    seen.delete("fall");
    seen.set("collapse", { ...fall, value: "collapse" });
  }
  if (fall && seen.has("traffic") && !line.has(w("(?:fell|fall|fallen) (?:off|from)"))) seen.delete("fall");
  if (seen.has("collapse") && seen.has("fall") && line.has(w("collapsed|fainted|passed out"))) seen.delete("fall");
  if (seen.has("collapse") && seen.has("drowning")) seen.delete("collapse");
  if (seen.has("electricity") && /\bin shock\b/.test(line.norm)) seen.delete("electricity");
  if (seen.has("heat")) seen.delete("stroke");
  if (seen.has("unwell") && line.has(w("(?:{adv} )*(?:weak|sick)")) && !line.has(w("fever|temperature|pain|ache|vomiting|diarrhoea|diarrhea|dizzy|ill|flu|(?:feels?|feeling|is|very) sick(?! {he})")) && !line.has(w("so (?:weak|sick)"))) seen.delete("unwell");
  if (seen.has("unwell") && (seen.size > 1 || (awakeNow?.value === "no" && !line.has(w("fever|sick|ill"))))) seen.delete("unwell");
  if (seen.has("chest-pain") && seen.has("breathing-trouble") && seen.get("breathing-trouble")!.i === breathNow?.i && breathNow.value !== "hard") seen.delete("breathing-trouble");
  if (seen.size && !(asked === null && false)) {
    const list = [...seen.values()].sort((a, b) => a.i - b.i);
    out.facts.happened = { value: list.map((m) => m.value), quote: line.quote(Math.min(...list.map((m) => m.i)), Math.max(...list.map((m) => m.j))) };
  }
  if (awakeNow?.value === "no" && patientOut && line.words(awakeNow.i, awakeNow.j) === "") awakeNow = null;

  /* Danger. */
  const dangers = marks(line, DANGER).filter((m) => {
    const before = line.words(Math.max(0, m.i - 4), m.i);
    if (/(?:^| )(no|not|no more|without)$/.test(before)) return false;
    if (m.value === "falling" && !line.has(w("wall|roof|building|house|bridge|ceiling|scaffolding|bricks|stones|rocks|debris|glass|tree|pole|tiles|balcony|things|something|shelf"))) return false;
    if (m.value === "fire" && /(?:inhaled|inhaling|inhale|breathed in)(?: [^ ]+)*$/.test(before)) return false;
    if (m.value === "violence" && /(attack)/.test(line.words(m.i, m.j)) && line.has(w("heart|asthma|panic"))) return false;
    return !doubt(m);
  });
  // "He coughs from the smoke": this tells where it comes from, not that it is still there.
  const reason = (m: Mark<DangerId>) => (m.value === "fire" || m.value === "gas") && /(?:^| )(?:cough|coughs|coughing|coughed|choking|chokes|sick|ill|dizzy|hurt|burned|burnt|breath|breathe|breathing|unconscious|headache|hoarse|throat|sore|died|collapsed|fainted|black) (?:[^ |]+ )?(?:from|of|by|because of|after|due to|with)(?: (?:the|all|that|this|so|much|too|some|a|lot|of))*$/.test(line.words(Math.max(0, m.i - 9), m.i));
  const safe = line.all(SAFE).filter((m) => !/not$/.test(line.words(Math.max(0, m.i - 1), m.i)));
  const off = line.all(OFF);
  const lastSafe = Math.max(-1, ...safe.map((m) => m.i), ...off.map((m) => m.i));
  const caused = dangers.filter(reason);
  if (caused.length && caused.length === dangers.length) out.from = [...new Set(caused.map((m) => m.value))];
  const live = dangers.filter((m) => m.i > lastSafe && !caused.includes(m) && !(off.length && m.value === "electricity"));
  if (live.length) out.facts.danger = { value: [...new Set(live.map((m) => m.value))], quote: quote(live[0]) };
  else if (safe.length) out.facts.danger = { value: [], quote: quote(safe[safe.length - 1]) };
  else if (asked === "danger" && !out.unknown.includes("danger")) {
    if (answersNo || line.has(w("nothing|none"))) out.facts.danger = { value: [], quote: line.quote(0, Math.min(n, 3)) };
    else {
      const word = line.all(w("(?:fire|gas|petrol|cars|traffic|road|street|highway|water|electricity|knife|wires|wire|cable)"))[0];
      const map: Record<string, DangerId> = { fire: "fire", gas: "gas", petrol: "gas", cars: "traffic", traffic: "traffic", road: "traffic", street: "traffic", highway: "traffic", water: "water", electricity: "electricity", knife: "violence", wires: "electricity", wire: "electricity", cable: "electricity" };
      if (word) out.facts.danger = { value: [map[word.m[0]]], quote: quote(word) };
    }
  }

  /* The phone, and then the place: a long number is never a house number. */
  const phone = out.unknown.includes("phone") ? null : phoneOf(line, asked, w);
  if (!phone && asked === "phone" && line.toks.filter((k) => /^\d+$/.test(k.t)).reduce((s, k) => s + k.t.length, 0) >= 3) out.cutNumber = true;
  if (phone) out.facts.phone = { value: phone.value, quote: quote(phone) };
  // Whoever tells what has happened when asked for the place has not told a strange address.
  const told = !!out.who || seen.size > 0 || !!awakeNow || !!breathNow || !!bloodNow;
  const place = placeEn(line, asked, phone, out.unknown.includes("place"), told);
  if (place) out.facts.place = place;
  const taken = (i: number) => (phone && i >= phone.i && i < phone.j) || (place && line.toks[i].from >= place.from && line.toks[i].from < place.to);

  // "She is pregnant, five months" is no baby of five months.
  const months = out.body.pregnant !== null || said.asked === "pregnant";
  const found = ageEn(line, asked, patientSelf, taken);
  const age = found && months && (found.value.years === null ? found.value.group === "baby" : found.value.years < 12) ? null : found;
  if (age && !(asked === "people" && age.value.years === null)) out.facts.age = { value: age.value, quote: quote(age) };
  const people = peopleEn(line, asked, taken);
  if (people) out.facts.people = { value: people.value, quote: quote(people) };

  if (awakeNow) out.facts.awake = { value: awakeNow.value, quote: quote(awakeNow) };
  if (breathNow) out.facts.breathing = { value: breathNow.value, quote: quote(breathNow) };
  if (bloodNow) out.facts.bleeding = { value: bloodNow.value, quote: quote(bloodNow) };
  // Words that are found answer the question, whatever "I do not know" stood beside them.
  out.unknown = out.unknown.filter((f) => !out.facts[f] || f === "breathing");
  if (!out.unknown.length && !line.has(w("no idea|do not know|not sure|can not remember"))) acts.delete("dont-know");

  actsEn(line, asked, acts, out, w);
  out.who = whoEn(line);
  out.acts = [...acts];
  out.panic = panic(line, w("help|please|quickly|quick|fast|hurry|oh my god|oh god|emergency|god|now|come|somebody|now now"), said.text, Object.keys(out.facts).length);
  return out;
}

/** The later one counts, unless it says less about the same thing. */
const TURNED = /(?:^| )(?:now|again|wait|sorry|actually)(?: |$)/;
export function last<V>(line: Line, list: Mark<V>[], special: V, change = TURNED): Mark<V> | null {
  let now: Mark<V> | null = null;
  for (const m of list) {
    if (!now) {
      now = m;
      continue;
    }
    const between = line.words(now.j, m.i + 1);
    change.lastIndex = 0;
    const turned = change.test(` ${between} `);
    // "He gasps, but he is breathing": the exact word stays.
    if (now.value === special && !m.strong && !turned) continue;
    if (now.value === "none" && m.value === "yes" && !m.strong && !turned) continue;
    if (!m.strong && now.strong && now.value !== m.value && !turned && m.i - now.j < 6 && special !== "dazed") continue;
    now = m;
  }
  return now;
}

/** Fear in numbers: the share of words that only call for help, and how often they are repeated. */
export function panic(line: Line, cries: RegExp, raw: string, facts: number): number {
  const all = split(raw).filter((t) => t.t !== "|").length || 1;
  const cry = line.all(cries).reduce((s, f) => s + f.j - f.i, 0);
  const repeats = Math.max(0, all - line.toks.filter((t) => t.t !== "|").length);
  const loud = raw.length > 6 && raw === raw.toUpperCase() && /\p{L}/u.test(raw) ? 0.3 : 0;
  return Math.min(1, Math.round(((cry + repeats) / all + loud) * (facts ? 0.5 : 1) * 100) / 100);
}

/* ----------------------------------------------------------------- phone */

const CORRECT = /^(sorry|wait|no|nham|mean|actually|khoan)$/;

export function phoneOf(line: Line, asked: FactId | null, w: (s: string) => RegExp, own = "(?:this|the same|same|my own) (?:one|number|phone|mobile)|the (?:number|one|phone) (?:i am|that i am|i|you see) (?:calling|call|using|see)?|number i am calling from|use this number|from this number|this is my number|calling from it|(?:see|shows?|have|got) (?:it |my number |the number )*(?:on|in) (?:your|the) (?:screen|display|phone)|^ same(?: number| one)?|number (?:is )?(?:on|in) (?:your|the) (?:screen|display)"): Mark<string> | null {
  let best: Mark<string> | null = null;
  const t = line.toks;
  for (let i = 0; i < t.length; i++) {
    if (!/^\d+$/.test(t[i].t)) continue;
    let j = i;
    let digits = "";
    while (j < t.length && /^\d+$/.test(t[j].t)) digits += t[j++].t;
    // Somebody who counts the pushes aloud says no number.
    if (/^1234/.test(digits) && asked !== "phone") {
      i = j;
      continue;
    }
    // "0803 555 01 no sorry 0803 555 0199": the last long one counts.
    if (digits.length >= 8 && digits.length <= 15) best = { value: digits, i, j, strong: true };
    else if (digits.length === 7 && (best || j - i > 2 || /^555/.test(digits))) best = { value: digits, i, j, strong: true };
    i = j;
  }
  if (best && asked !== "phone" && /^(19|20)\d\d/.test(best.value) && best.value.length === 8) return null;
  if (best) return best;
  const same = line.all(w(own))[0];
  if (same && (asked === "phone" || /number|phone|so/.test(line.words(same.i, same.j)))) return { value: "this", i: same.i, j: same.j, strong: true };
  if (asked === "phone" && !line.toks.some((k) => CORRECT.test(k.t)) && line.has(w("^ (?:this one|this|same|yes this|the same)"))) return { value: "this", i: 0, j: Math.min(2, t.length), strong: false };
  return null;
}

/* ------------------------------------------------------------- age, people */

export function group(years: number): Age["group"] {
  return years < 1 ? "baby" : years < 13 ? "child" : years < 18 ? "teen" : years < 65 ? "adult" : "old";
}

function ageEn(line: Line, asked: FactId | null, self: boolean, taken: (i: number) => boolean | null | undefined): Mark<Age> | null {
  const found: Mark<Age>[] = [];
  const add = (f: { i: number; j: number }, years: number, strong = true) => {
    if (years >= 0 && years < 118) found.push({ value: { years, group: group(years) }, i: f.i, j: f.j, strong });
  };
  const num = (f: { m: RegExpExecArray }) => Number(f.m.groups!.n);
  for (const f of line.all(w("(?<n>\\d+)(?: and a half)? months?(?: old| s)?"))) {
    if (/(for|since|last|pregnant)$/.test(line.words(Math.max(0, f.i - 1), f.i)) || line.words(f.j, f.j + 1) === "pregnant" || line.words(f.j, f.j + 1) === "ago") continue;
    if (/old|baby|he is|she is|girl|boy/.test(line.words(Math.max(0, f.i - 6), f.j + 3)) || asked === "age") add(f, Math.round((num(f) / 12) * 100) / 100);
  }
  for (const f of line.all(w("(?<n>\\d+) (?:weeks?|days?) old"))) add(f, Math.round((num(f) / 52) * 100) / 100);
  for (const f of line.all(w("(?<n>\\d+) (?:years?|y|ys)(?: old| male| female| of age| s)?"))) {
    if (/^(ago|before)/.test(line.words(f.j, f.j + 1)) || /(for|since|last|before|after|every|past)$/.test(line.words(Math.max(0, f.i - 1), f.i))) continue;
    add(f, num(f));
  }
  for (const f of line.all(w("(?:he|she|who|father|mother|wife|husband|son|daughter|brother|sister|grandfather|grandmother|patient|man|woman|baby|i) (?:is |am |s |are |was |turned |just |about |around |maybe |like |probably |nearly |almost |only |over |already |think |must be |looks |i think |i guess |roughly )*(?<n>\\d+)(?! (?:minutes?|hours?|seconds?|secs?|times?|days?|weeks?|months?|metres?|meters?|kilos?|kg|people|of|per|degrees|street|road|km|kilometres?|pieces?))"))) add(f, num(f));
  for (const f of line.all(w("(?:aged|age|age is) (?:about |around )?(?<n>\\d+)"))) add(f, num(f));
  for (const f of line.all(w("(?:in )?(?:(?:his|her|my|the) )?(?:early |mid |late |around |about )*(?<n>(?:twen|thir|for|fif|six|seven|eigh|nine)ties|\\d0 s)"))) {
    const tens: Record<string, number> = { twenties: 25, thirties: 35, forties: 45, fifties: 55, sixties: 65, seventies: 75, eighties: 85, nineties: 92 };
    const v = tens[f.m.groups!.n] ?? Number.parseInt(f.m.groups!.n) + 5;
    if (v) add(f, v - (/early/.test(f.m[0]) ? 2 : 0) + (/late/.test(f.m[0]) ? 3 : 0));
  }
  if (asked === "age") for (const f of line.all(w("(?<n>\\d+) and a half"))) add(f, num(f) + 0.5);
  // "he 85 no 86", "sixteen no sorry sixty"
  for (const f of line.all(w("(?<!street )(?<!number )(?:no|sorry|mean|not) (?:no |sorry |she is |he is |actually )*(?<n>\\d+)"))) if (found.length || asked === "age") add(f, num(f));
  // "One does not ask that" tells no age.
  if (asked === "age" && !found.length) for (const f of line.all(w("(?<n>\\d+)(?! (?:minutes?|hours?|seconds?|times?|people|does|do|should|can|could|would|never|is|of|who))"))) add(f, num(f), false);

  const real = found.filter((m) => {
    if (taken(m.j - 1) || (taken(m.i) && m.j - m.i === 1)) return false;
    // "I am nine and my sister is 4"
    const subj = line.toks[m.i].t === "i" ? "self" : /^\d/.test(line.toks[m.i].t) ? subject(line, m.i) : /^(no|sorry|mean|not)$/.test(line.toks[m.i].t) ? subject(line, m.i) : "other";
    return subj !== "self" || self;
  });
  if (real.length) {
    real.sort((a, b) => a.j - b.j || b.i - a.i);
    const half = real.find((m) => (m.value.years ?? 0) % 1 !== 0);
    return half && asked === "age" ? half : real[real.length - 1];
  }
  const words: [string, Age["group"]][] = [
    ["(?:baby|newborn|infant)", "baby"],
    ["(?:toddler|child|kid|little (?:boy|girl|one)|small (?:boy|girl)|schoolboy|schoolgirl|young (?:boy|girl)|boy|girl|pupil|(?:primary|elementary) school (?:boy|girl|student))", "child"],
    ["(?:teenager|teenage|teen|teenage (?:boy|girl))", "teen"],
    ["(?:an? )?(?:adult|grown up|middle aged)", "adult"],
    ["(?:old|elderly|older|very old) (?:man|woman|lady|guy|gentleman|person|people|fellow|couple)|(?:grandfather|grandmother|great grandmother|pensioner|elderly|senior)", "old"],
  ];
  const hits = words.flatMap(([s, g]) => line.all(w(s)).map((f) => ({ value: { years: null, group: g } as Age, i: f.i, j: f.j, strong: false })));
  const good = hits.filter((m) => {
    // "My grandmother's flat" says nothing about who is ill.
    if (/^s (?:house|flat|place|phone|street|neighbour|neighbor|car|room|garden|friend|birthday)/.test(line.words(m.j, m.j + 2))) return false;
    return !/(?:^| )not$/.test(line.words(Math.max(0, m.i - 1), m.i)) && !/^(?:is|are) (?:fine|ok|okay)/.test(line.words(m.j, m.j + 2));
  });
  return good.sort((a, b) => a.i - b.i)[0] ?? null;
}

function peopleEn(line: Line, asked: FactId | null, taken: (i: number) => boolean | null | undefined): Mark<number | "many"> | null {
  const out: Mark<number | "many">[] = [];
  const HURT = "hurt|injured|ill|sick|down|lying|unconscious|wounded|bleeding|trapped|involved|dying|affected|not waking|not breathing|need help|stuck|in pain";
  const MEN = "people|persons|person|men|women|man|woman|kids|children|child|workers|passengers|victims|patients|guys|of them|of us|boys|girls|students|others|injured|casualties|adults|tourists|friends";
  const add = (f: { i: number; j: number }, v: number | "many", strong = true) => out.push({ value: v, i: f.i, j: f.j, strong });
  const around = (f: { i: number; j: number }) => /^(around|helping|here to|watching|standing|with me|looking|near me)/.test(line.words(f.j, f.j + 2));
  for (const f of line.all(w(`(?<n>\\d+|one|a|many many|many|several|lots of|a lot of|some|dozens of|both|all) (?:more |other |old |young |{adv} )*(?:${MEN}) (?:here |there |who |that |and |they |on the (?:road|ground|floor) |{be} |{adv} |all |badly |seriously |have been |got )*(?:${HURT})`))) {
    const n = f.m.groups!.n;
    if (n === "all" || n === "some") continue;
    if (n !== "a") add(f, /^\d+$/.test(n) ? Number(n) : n === "one" ? 1 : n === "both" ? 2 : "many");
  }
  for (const f of line.all(w("(?<n>\\d+) (?:people|persons|victims|patients|casualties|injured|ppl)"))) if (!around(f) && !taken(f.i)) add(f, Number(f.m.groups!.n), false);
  for (const f of line.all(w(`(?:${HURT.replace("down|", "")}) (?:people|{be} )*(?<n>\\d+) (?:people|persons|of them|men|women)`))) add(f, Number(f.m.groups!.n));
  for (const f of line.all(w("(?<n>\\d+) (?:of (?:them|us)) (?:{be} )*"))) add(f, Number(f.m.groups!.n), false);
  for (const f of line.all(w("(?:at least|about|around|maybe|over|more than|almost|nearly) (?<n>\\d+) (?:are )?(?:injured|hurt|wounded|dead|victims|casualties)"))) add(f, Number(f.m.groups!.n));
  for (const f of line.all(w("(?:everybody|everyone|all) (?:in|on) (?:the |our )?(?:bus|car|train|boat|house|room|van) ~2 (?:hurt|injured|sick|ill|unconscious)"))) add(f, "many");
  for (const f of line.all(w("both of them|both are (?:hurt|injured)|(?:me|him|her) and (?:my |his |her )?\\w+ are (?:hurt|injured)"))) add(f, 2);
  for (const f of line.all(w("many (?:injured|hurt|wounded|victims|casualties)|too many(?: to count)?|the whole bus|everybody is (?:hurt|injured)|lots of people"))) if (!around(f)) add(f, "many");
  for (const f of line.all(w("(?:only|just) (?:the |my |this |that |one |old |little )*(?:him|her|me|he|she|one|man|woman|wife|husband|father|mother|child|girl|boy|driver|rider|1|person)(?: is| s| was)?(?: who is)?(?: hurt| injured| ill| sick)?"))) {
    const text = line.words(f.i, f.j);
    if (asked === "people" || /(hurt|injured|ill|sick)$/.test(text) || /^(only|just) (him|her|me|one person|1 person)$/.test(text)) if (!/just (he|she|the)/.test(text) || asked === "people") add(f, 1);
  }
  for (const f of line.all(w("(?:one|1) (?:is |person |man |woman |child |of them )*(?:hurt|injured|is hurt)|(?:only|just) (?:one|1)(?: person| man)?|nobody else(?: is hurt)?|(?:he|she) is the only one"))) add(f, 1);
  if (asked === "people" || line.has(w("no \\d+ people"))) {
    for (const f of line.all(w("(?<n>\\d+)(?! (?:years?|minutes?|hours?|street))"))) if (!around({ i: f.i, j: f.j + 1 }) && !around(f)) add(f, Number(f.m.groups!.n), false);
    for (const f of line.all(w("(?:me|him|her|myself|my \\w+) and (?:my |his |her |a |the |\\w+ )*(?:son|daughter|wife|husband|friend|girlfriend|boyfriend|brother|sister|mother|father|baby|child|partner|gf|bf|him|her|me|girl)"))) add(f, 2, false);
    for (const f of line.all(w("can not count|can not say how many|lost count"))) add(f, "many", false);
    const sum = line.all(w("(?<a>\\d+|one|a|an) (?:adult|adults|man|men|woman|women|boy|girl|child|children|kid|kids|baby) and (?<b>\\d+|one|a|an) (?:adult|adults|man|men|woman|women|boy|girl|boys|girls|child|children|kid|kids|baby|babies)"))[0];
    if (sum) {
      const n = (x: string) => (/^\d+$/.test(x) ? Number(x) : 1);
      return { value: n(sum.m.groups!.a) + n(sum.m.groups!.b), i: sum.i, j: sum.j, strong: true };
    }
    for (const f of line.all(w("many|a lot|lots|several|plenty|everyone|everybody|all of them"))) add(f, "many", false);
    for (const f of line.all(w("(?:he|she) is alone|alone|a couple"))) add(f, /couple/.test(f.m[0]) ? 2 : 1, false);
  }
  if (!out.length) return null;
  out.sort((a, b) => a.j - b.j || Number(a.strong) - Number(b.strong));
  // "Two, one of them badly": one of the two.
  const first = out.find((m) => typeof m.value === "number" && m.value > 1);
  const last = out[out.length - 1];
  if (first && last.value === 1 && last.i > first.i && !line.has(w("no|not|sorry|mean|wait|actually|only|just|left"))) return { ...first, strong: true };
  const strong = out.filter((m) => m.strong);
  // "three no four people": the corrected number, whatever is told about one of them afterwards.
  const fixed = line.all(w("(?:no|sorry|mean) (?<n>\\d+)(?: people)?(?! (?:years?|minutes?))"))[0];
  if (fixed && asked === "people") return { value: Number(fixed.m.groups!.n), i: fixed.i, j: fixed.j, strong: true };
  const list = asked === "people" && !strong.length ? out : strong.length ? out.filter((m) => m.strong || m.i > strong[strong.length - 1].j) : out;
  return list[list.length - 1];
}

/* ------------------------------------------------------------------- acts */

const ACTS: [ActId, string][] = [
  ["repeat", "(?:say|repeat) (?:that |it |this )*again|what did you say|(?:what|srry what) was that|can not (?:hear|understand) you|did not (?:hear|understand|catch|get)(?: that| you)?|pardon|come again|speak (?:louder|slower|slowly)|again please|repeat please|^ (?:what|sorry what|huh|excuse me|sorry)$"],
  ["how-long", "where are you$|where are they$|why (?:are|is) (?:you|they|it|nobody|the ambulance) (?:not )?(?:not )?(?:here|coming)|where are you why|why (?:are|is) ~3 (?:yet|so long)|taking (?:so|too) long|how (?:long|much time|far|many minutes)|when (?:are|is|will|do) (?:they|you|the ambulance|it|somebody|someone|the doctor)|where is the ambulance|are they (?:coming|on the way|close)|is (?:it|the ambulance|anybody|somebody) (?:coming|on the way)"],
  ["hold-on", "hold on|(?:wait|just) (?:a |one )?(?:moment|minute|second|sec)|^ (?:wait|hang on)(?! no| he| she)|let me (?:ask|check|look|see|put)|one (?:moment|second|sec|minute)|i (?:put|am putting) you on (?:the )?speaker|hang on"],
  ["ok", "^ (?:okay|alright|all right|understood|got it|fine|right|sure)|i (?:will|can|am going to) (?:do|try)(?: it| that| this)?|understood|i understand|got it"],
  ["doing", "i (?:am |have |just |already |now |m )*(?:pushing|pressing|doing|holding|counting|turned (?:him|her)|put (?:him|her|a (?:towel|cloth|cushion|pillow)|the (?:towel|cloth|pads|cushion|pillow)|my hands?) (?:on|under)|giving|hitting|cooling|started|starting|put pressure|keep pushing|keep pressing)|i (?:turn|press|push|hold) (?:the |now |him|her|it|with|on)|i (?:do|did|started) (?:the |now )?(?:cpr|it now|compressions|pushing)|^ (?:pushing|pressing|doing it|counting)|1 2 3 4|cpr now|we (?:are|have) (?:pushing|pressing|doing|turned)"],
  ["cannot", "i (?:can not|could not|am not able to|do not know how to|will not|am unable to) (?:{adv} |any more |anymore )*(?:do|look|push|press|lift|turn|open|reach|move|touch|go on|keep|kneel|carry|continue|get|hold|roll|find)?(?: it| this| that| him| her)?|(?:he|she) is too (?:big|heavy|fat)|i do not want to"],
  ["tired", "(?:i am|i m|getting|so|very|too|dead|really|my arms are|arms are) (?:{adv} |getting |dead )*(?:tired|exhausted|worn out)|(?:my )?arms (?:are |hurt|hurts|ache|{adv} )+(?:dead|tired|too much|so much|burning|heavy|hurting)?|exhausted|no (?:more )?(?:strength|power)|i (?:can not|need to) (?:rest|stop)|out of breath"],
  ["afraid", "(?:too|so|very|really) (?:scared|afraid|frightened|nervous)|what if i (?:break|hurt|kill|harm|do)|(?:afraid|scared|frightened|worried|fear) (?:to|of|that|i|about|it)|i am (?:{adv} )*(?:afraid|scared|frightened)|i (?:might|will|do not want to) (?:break|hurt|harm|kill)"],
  ["alone", "(?:i am|we are|am|living|live|i m) (?:{adv} |here |all |at home |in here )*(?:alone|by myself|on my own)|nobody (?:else )?(?:is )?(?:here|with me|around)|no one (?:else )?(?:is )?(?:here|with me|around)|there is (?:nobody|no one)|(?:alone with|only me here|just me here)"],
  ["helper-here", "(?:he|she|they|who|and) (?:will|can|is going to|wants to|want to) help(?: me| us)?$|(?:husband|wife|neighbour|neighbor|friend|brother|sister|son|daughter|colleague|somebody|someone|man|woman) (?:s |is |has |now |just )*(?:here|with me)(?: now| and| he| she| to| who| too)|(?:somebody|someone|a man|a woman|neighbour|neighbor|friend|brother|sister|people|ladies|men|they|she|he|we|son|husband|wife|\\w+) (?:is |are |has |have |can |will |got |now |here |came |come |just |to |and |{adv} )*(?:helping|help) (?:me|him|her|us|already|now|with)(?! please)|got people helping|(?:neighbour|friend|someone|somebody|brother|sister) (?:has |is |just )*(?:come|came|arrived|here)|(?:swapped|taking turns|take turns|took over|takes over|taken over)"],
  ["doctor-here", "(?:there is |here is |we have |i found |a |the |found |got )+(?:doctor|nurse|medic|paramedic|medical student|midwife)(?: is)?(?: here| with| came| has| just| who| arrived| next| on)?|(?:he|she|i) (?:is|am) a (?:doctor|nurse|medic)|(?:doctor|nurse) (?:is |has )?(?:here|come|arrived)"],
  ["aed-here", "(?:brought|brings|bringing|found|got|fetched|has|have|with|here is) (?:me |us |a |an |the |it |one |to )*defibrillator|defibrillator (?:is |has |s |just |now |{adv} )*(?:here|arrived|come|there|open|on|ready)|(?:have|got|brought|brings|bring|found|with|has|open|opened) (?:me |us |a |an |the |it )*defibrillator"],
  ["aed-no-shock", "no shock(?: is)?(?: advised| needed| required)?|shock (?:is )?not (?:advised|needed)|(?:says|tells (?:me|us)) (?:to )?(?:start|begin|continue|go on with) (?:cpr|compressions|pushing)"],
  ["aed-shock", "shock (?:is )?(?:advised|needed|recommended|required)|(?:charging|charged|(?:says|said|tells (?:me|us)|wants) (?:me )?(?:to )?(?:press|push|shock)(?! (?:the pads|pads|hard|down|the chest|on)))|(?:press|push) the (?:shock |orange |red |green |flashing |blinking )*button|(?:button|it) (?:is )?(?:flashing|blinking)|(?:needs?|wants?) (?:to (?:give )?)?(?:a )?shock"],
  ["aed-clear", "analy[sz]ing|stand (?:clear|back)|(?:says|said|machine) ~4 not touch|do not touch the patient"],
  ["ask-drink", "(?:can|should|shall|may|could|must|do|is it (?:ok|okay|good|safe) (?:if|to)) (?:(?:i|we|he|she|they) )?(?:{adv} )*(?:give|drink|eat|have|offer|let) (?:(?:him|her|them|my \\w+|some|a|an|one|any|the|his|her|to|drink|eat|have|take|sip|of|something|anything) )*(?:water|drink|food|eat|pill|pills|medicine|medication|(?:(?:cup|glass|bit|spoon|spoonful|sip|drop) of |hot |cold |sweet |warm )*(?:water|tea|coffee|milk|juice|sugar|brandy|whisky|alcohol|soup|food)|aspirin|ibuprofen|tea|coffee|tablet|tablets|paracetamol|painkillers?|milk|juice|something|anything)|what about (?:water|food|medicine)"],
  ["aed-coming", "(?:sent|send|asked|told|got) (?:[^ |]+ ){1,3}(?:to )?(?:get|fetch|look for|find|bring|for) (?:{adv} |the |a |an |one of the )*(?:defibrillator|machine)|(?:somebody|someone|he|she|they|a man|a woman|my \\w+|\\w+) (?:is |are |has |went |has gone |{adv} )*(?:running|gone|going|went|looking|on the way) ~5 (?:defibrillator|machine)"],
  ["ask-drive", "(?:can|should|shall|may|could|must|do) (?:i|we) (?:{adv} )*(?:drive|take|bring|rush|carry|get) (?:(?:him|her|them|my \\w+|it) )?(?:{adv} )*(?:to )?(?:(?:the|a) )?(?:hospital|doctor|clinic|emergency room|er)|drive (?:him|her|them) (?:myself|ourselves|there)|(?:faster|quicker) (?:if (?:i|we)|by car|with my car)"],
  ["ask-move", "(?:can|should|shall|may|could|must|do) (?:i|we) (?:{adv} |try to )*(?:keep|make|get) (?:him|her|them|my \\w+) (?:to )?(?:walk|walking|moving|up|standing|on (?:his|her) feet)|(?:can|should|shall|may|could|must|do) (?:i|we) (?:{adv} |try to |try and |help )*(?:him |her |them |my \\w+ )?(?:to )?(?:stand up|get up|walk|sit up|get to (?:his|her|their) feet|onto (?:the |a )?(?:bed|sofa|couch|chair))|(?:can|should|shall|may|could|must|do) (?:i|we) (?:{adv} |try to |try and |help )*(?:move|carry|lift|pick|drag|pull|sit|stand|get|put|bring|lay) (?:him|her|them|my \\w+)(?! (?:to (?:the |a )?(?:hospital|doctor)|on (?:his|her|their|the) (?:side|back)))"],
  ["despair", "(?:not|no longer) (?:{adv} )*want to (?:live|be here|go on)|want(?:s|ed)? to (?:die|end it|be dead|kill (?:myself|himself|herself))|(?:kill|killed|killing|hurt|hurting) (?:myself|himself|herself)|suicid\\w*|end (?:my|it all|his|her) life|took ~4 on purpose"],
  ["cold", "(?:i am|i m|am|he is|she is|they are|he s|she s|(?:father|mother|grandfather|grandmother|man|woman|wife|husband|friend|baby|son|daughter) is|feel|feels|feeling|getting) (?:{adv} |freezing )*(?:cold|freezing|frozen|shivering)(?! (?:sweat|and (?:not|does not)))"],
  ["baby-out", "(?:baby|he|she|it|child) (?:is |s |has |just |{adv} )*(?:out|born|here|arrived)(?: now| already|$)|(?:has|have|just) (?:given|gave) birth|baby (?:just |has )?(?:came|come) out"],
  ["no-change", "nothing (?:is |s |has |{adv} )*(?:happening|happens|changes|changed|changing|works|working|helps|helping)|(?:it|this|that) (?:is |does |s )?not (?:working|work|works|helping|help|helps)|no (?:change|changes|difference|improvement)|still nothing|(?:he|she|it|they) (?:is |are |does |do |s )*still (?:not |no )(?:~3 )?(?:breathing|moving|waking|responding|reacting|answering|breathe|move|wake|react|reaction|response)"],
  ["phone-dying", "(?:phone|battery|mobile|cell) (?:is |s |{adv} |about to |going to |will )*(?:dying|die|dies|almost (?:dead|empty|gone)|nearly (?:dead|empty)|low|running (?:out|low)|empty|going to die)|(?:\\d+|few) (?:percent|per cent)(?: left| battery| of battery)?|(?:no|low|little) battery"],
  ["no-aed", "(?:no|not (?:a|any)|without|not have (?:a|an|any)|not find (?:a|an|any|the)) (?:such |machine like |{adv} )*(?:defibrillator|machine|such machine)|(?:do|does|did|have|has|is|are) not (?:have |find |see |got |any |a |an |the |here )*(?:defibrillator|machine)"],
  ["crew-here", "(?:ambulance|paramedics|crew|they|medics|firemen|help) (?:is|are|has|have|s|just|now|{adv} )*(?: )?(?:here|arrived|arriving|outside|at the door|coming (?:in|up|down|through)|come in|turning in|parking)|see the (?:blue lights|ambulance|crew|paramedics)|they have come"],
  ["bye", "(?:bye|goodbye|bye bye|hang up|hanging up|end the call|have to go|must go|got to go|need to go now|put the phone down)"],
];

const CHANGES: [ActId, string][] = [
  ["stopped-breathing", "(?:(?:has |have |just |now |suddenly )*(?:stopped|stop|quit) (?:{breath}))|(?:{breath}) (?:has |just |have )*stopped|(?:not|no longer) (?:{breath}) (?:any ?more|now)|(?:now|suddenly) (?:he|she|they|it) (?:is |has |does )*(?:not|stopped) (?:{breath})|(?:was|were) (?:{adv} )*(?:{breath}) ~8 (?:now (?:nothing|not|he is not|she is not)|not now|not any ?more)"],
  ["breathes-again", "(?:{breath}) again|(?:started|start|starts) (?:to )?(?:{breath})|(?:is|s) (?:{breath}) now|now (?:he|she) (?:is )?(?:{breath})"],
  ["woke-up", "(?:is |has )?(?:come|coming) (?:round|to|around)|(?:woke|waking|wakes|woken) up|came (?:round|to|around)|(?:awake|conscious|talking) (?:again|now)|(?:opened|opening|opens) (?:{poss} )?eyes(?: now| again)?|(?:he|she) is back"],
  ["passed-out", "gone again|(?:passed|passes|pass|passing|blacked) out (?:again|now)?|(?:lost|losing) consciousness|(?:now|suddenly|and) (?:he|she) (?:is |does |has |can )*not (?:{adv} )*(?:answer|answering|respond|responding|awake|react|reacting|talk|talking|wake) (?:me )?(?:any ?more)?|(?:not|no longer) (?:{adv} )*(?:answering|responding|awake|talking|conscious) (?:me )?any ?more|(?:just )?fainted again|(?:is )?unconscious now|(?:now|suddenly) (?:he |she )?(?:is )?unconscious|(?:was|were) (?:{adv} )*(?:talking|awake|answering|conscious) ~7 now ~3 (?:not|nothing|unconscious)"],
  ["vomits", "(?:vomit|vomits|vomited|vomiting|(?:he|she) is being sick|throwing up|threw up|puking|puked|throws up|being sick|been sick)"],
  ["got-worse", "(?:worse|worsening|getting bad|not (?:getting )?better|turning (?:blue|grey|gray|white|purple)|(?:paler|weaker|slower|colder|bluer)|(?:going|getting|gone) (?:{adv} |very |really )*(?:blue|grey|gray|white|cold|clammy|limp|sleepy|drowsy|weak|pale|quiet)|slipping away|losing (?:him|her|them)|fading)"],
  ["got-better", "(?:better|improving|recovering|recovered|looks good now)"],
  ["thing-out", "(?:it|he|she|sweet|piece|meat|coin|food|bone|grape|apple|toy|thing|that|candy|something) (?:just |has |have |finally |now )*(?:came|come|comes|popped|flew|fell|is|spat|spit|coughed) (?:it |something )*out|(?:spat|coughed|spit|threw) (?:it|something|the \\w+) (?:out|up)|(?:out of|left) (?:his|her) throat"],
  ["fit-over", "(?:not|no) (?:{adv} )*(?:jerking|shaking|fitting|convulsing|twitching|seizing) (?:any ?more|now)?|(?:stopped|stop|finished) (?:shaking|jerking|fitting|convulsing|twitching|the seizure)|(?:seizure|fit|convulsion|convulsions|shaking|jerking|it) (?:has |have |is |was |s |just )*(?:stopped|over|finished|ended|gone)"],
];

function actsEn(line: Line, asked: FactId | null, acts: Set<ActId>, out: Understanding, w: (s: string) => RegExp) {
  const facts = Object.keys(out.facts).length;
  const found = (list: [ActId, string][]) => list.filter(([, s]) => line.all(rx(s)).length).map(([a]) => a);
  for (const a of found(ACTS)) acts.add(a);
  for (const a of found(CHANGES)) acts.add(a);
  const n = line.toks.length;
  if (acts.has("got-worse")) acts.delete("got-better");
  if (acts.has("no-aed")) acts.delete("aed-here");
  // "No shock advised" has the words of a shock in it. Nobody may be told to press the button then.
  if (acts.has("aed-no-shock")) acts.delete("aed-shock");
  if (acts.has("aed-shock") || acts.has("aed-no-shock")) acts.delete("aed-clear");
  if (acts.has("repeat") && facts > 0) acts.delete("repeat");
  if (acts.has("cannot") && (acts.has("repeat") || !!asked && acts.has("dont-know") || out.self === true || line.has(w("i can not (?:{breath}|think|remember|see|tell|say|hear|believe|understand)")))) acts.delete("cannot");
  if (acts.has("cannot") && !line.has(w("i (?:can not|could not|am not able to|do not know how to|will not|am unable to) (?:{adv} |any more |anymore )*(?:do|look|push|press|lift|turn|open|reach|move|touch|go on|keep|kneel|carry|continue|hold|roll|any ?more)|(?:he|she) is too (?:big|heavy|fat)|i do not want to|i can not$")) && !/ can not $/.test(line.norm)) acts.delete("cannot");
  if (acts.has("woke-up") && (out.facts.awake?.value !== "yes" || !line.has(w("(?:come|came|coming|woke) (?:round|to|around|up)|now|again|just|oh|look|finally|she opened|he opened")) || (out.facts.happened && !line.has(w("woke up|c[oa]me round|c[oa]me to"))))) acts.delete("woke-up");
  if (acts.has("woke-up") && line.has(w("(?:woke|wakes|wake) up (?:this|in the|at|with)"))) acts.delete("woke-up");
  if (acts.has("breathes-again") && !["yes", "normal"].includes(out.facts.breathing?.value ?? "")) acts.delete("breathes-again");
  if (acts.has("stopped-breathing") && out.facts.breathing?.value !== "none") acts.delete("stopped-breathing");
  if (acts.has("stopped-breathing") && !line.has(w("stopped|stop|now|any ?more|suddenly|just|longer"))) acts.delete("stopped-breathing");
  if (acts.has("passed-out") && (out.facts.awake?.value !== "no" || !line.has(w("again|now|any ?more|just|longer|suddenly")) || (facts > 2 && !line.has(w("now|any ?more"))))) acts.delete("passed-out");
  if (acts.has("passed-out") && line.has(w("eyes ~4 closed them again"))) acts.delete("passed-out");
  if (acts.has("got-worse") && line.has(w("(?:not )?worse than"))) acts.delete("got-worse");
  if (acts.has("got-better") && line.has(w("(?:not|no|hurry|you) (?:{adv} )*better|better (?:come|hurry)"))) acts.delete("got-better");
  if (acts.has("tired") && !line.has(w("i|my|we|getting|exhausted")) && facts) acts.delete("tired");
  if (acts.has("tired") && line.has(w("(?:he|she) is (?:{adv} )*tired"))) acts.delete("tired");
  if (acts.has("afraid") && (facts > 1 || line.has(w("(?:he|she|they) (?:is|are|looks) (?:{adv} |too )*(?:scared|afraid|frightened)")))) acts.delete("afraid");
  if (acts.has("ok") && (facts || acts.has("repeat") || acts.has("cannot"))) acts.delete("ok");
  if (acts.has("ok") && acts.has("yes")) acts.delete("yes");
  if (acts.has("hold-on") && (facts > 0 || line.has(w("wait no|no wait")))) acts.delete("hold-on");
  if (acts.has("alone") && line.has(w("(?:leave|left) (?:him|her|me) alone"))) acts.delete("alone");
  if (acts.has("thing-out") && line.has(w("(?:blood|water|bone|smoke|it is|he is|she is) (?:just |has |have |finally |now )*(?:came|come|comes|is)? ?out|time out|passed out|(?:is|are) out"))) acts.delete("thing-out");
  if (acts.has("thing-out") && !line.has(w("throat|sweet|piece|meat|coin|food|bone|grape|apple|toy|candy|it (?:just |has |finally )*(?:came|popped|flew)|spat|coughed|spit"))) acts.delete("thing-out");
  if (acts.has("helper-here") && line.has(w("(?:need|needs|please|can you|somebody|someone|cannot|can not) (?:help|come|help me)(?! (?:is|has))"))) acts.delete("helper-here");
  if (acts.has("aed-coming")) {
    // "Should I send somebody for one?" and "is there one?" are no news.
    if (line.has(w("(?:should|shall|can|do) (?:i|we)")) || acts.has("aed-here") || acts.has("no-aed")) acts.delete("aed-coming");
    acts.delete("help");
    acts.delete("helper-here");
  }
  if (acts.has("helper-here") && acts.has("ask-move")) acts.delete("helper-here");
  if (acts.has("helper-here") && (acts.has("crew-here") || acts.has("doctor-here"))) acts.delete("helper-here");
  if (acts.has("doctor-here") && line.has(w("(?:need|want|get|send|is there|any|call) (?:a |the |me )*(?:doctor|nurse)|(?:no|not a) (?:doctor|nurse|medic)"))) acts.delete("doctor-here");
  if (acts.has("crew-here") && line.has(w("(?:when|where|not|are they|is the ambulance)")) && !line.has(w("see the|arrived"))) acts.delete("crew-here");
  if (acts.has("bye") && line.has(w("do not hang up|not hanging up"))) acts.delete("bye");
  if (acts.has("doing") && out.facts.phone) acts.delete("doing");
  if (acts.has("doing") && line.has(w("(?:he|she|they|it) (?:is |are )?(?:pushing|pressing)"))) acts.delete("doing");
  if (acts.has("fit-over") && out.facts.happened) out.facts.happened.value = out.facts.happened.value.filter((p) => p !== "seizure" || line.has(w("seizure|convulsions")));
  if (out.facts.happened && !out.facts.happened.value.length) delete out.facts.happened;
  const silent = new Set(["yes", "no"]);
  const other = [...acts].filter((a) => !silent.has(a));
  if (!facts && !other.length && !out.unknown.length && line.has(w("help|quickly|quick|fast|hurry|emergency|ambulance|come|please|oh my god|save|somebody|sos|anyone there|anybody there|hello")) && n < 25) acts.add("help");
}

const cache = new Map<string, RegExp>();
function rx(s: string): RegExp {
  let r = cache.get(s);
  if (!r) cache.set(s, (r = w(s)));
  return r;
}
/* -------------------------------------------------------------------- who */

function whoEn(line: Line): Who | null {
  const f = line.all(w("(?:my|our|the|a|an|this|some|his|her) (?:own |old |little |older |younger |elder |big |young |elderly |small |fat |huge |large |pregnant |poor |strange |unknown |tall |blind |deaf |disabled |middle aged |(?:very|really|heavily|quite|extremely) [^ |]+ )*(?<p>father|mother|brother|sister|wife|husband|son|daughter|baby|man|woman|lady|boy|girl|child|kid|friend|guy|grandmother|grandfather|customer|guest|patient|uncle|aunt|neighbour|neighbor|colleague|driver|rider|mate|buddy|flatmate|student|teacher|partner|boyfriend|girlfriend|toddler|cousin|coworker|boss|tenant|passenger|stranger|worker|person|fellow|nephew|niece|tourist)"));
  const good = f.filter((x) => !/(not|with)$/.test(line.words(Math.max(0, x.i - 1), x.i)) && !/^(is fine|is ok|is okay|is on|is at work)/.test(line.words(x.j, x.j + 2)));
  const x = good[0] ?? null;
  const he = line.has(w("he|him|his"));
  const she = line.has(w("she|her"));
  if (!x) return he || she ? { says: he && !she ? "he" : she && !he ? "she" : "they", sex: he && !she ? "male" : she && !he ? "female" : null, grown: null } : null;
  const p = x.m.groups!.p;
  const male = /^(father|brother|husband|son|man|boy|guy|grandfather|uncle|boyfriend|nephew|mate|buddy|fellow)$/.test(p);
  const female = /^(mother|sister|wife|daughter|woman|lady|girl|grandmother|aunt|girlfriend|niece)$/.test(p);
  return { says: line.quote(x.i, x.j).replace(/['’]s$/, ""), sex: male ? "male" : female ? "female" : he && !she ? "male" : she && !he ? "female" : null, grown: grownEn(p) };
}
