import type { FactId, Place } from "../types";
import { VI_NAMES } from "./names.vi";
import type { Line, Mark, Tok } from "./text";

export interface PlaceFound {
  value: Place;
  quote: string;
  /** Where it stands in the original text. */
  from: number;
  to: number;
}

const set = (s: string) => new Set(s.split(/\s+/).filter(Boolean));

/** Kinds of streets, kinds of places with a name of their own, parts of a building, parts of a country. */
const STREET = set("street st road rd avenue ave lane drive boulevard blvd way close crescent court terrace highway motorway freeway expressway alley row parade quay square circus trail route");
const LANDMARK = set(
  "tesco lidl aldi walmart ikea mcdonalds starbucks station hospital market school mall hotel hostel homestay restaurant park church mosque temple airport university college bridge beach centre center tower plaza stadium library store shop cafe pharmacy gate harbour port pier bakery supermarket cinema theatre museum factory office bank bar pub gym clinic playground kindergarten garage gym resort pool swimming farm garden zoo embassy junction roundabout tunnel overlook lobby lake river island hill village building terminal platform lounge pitch field club salon apartments residence dormitory camp campsite marina warehouse barracks",
);
const BRAND = set("tesco lidl aldi walmart ikea mcdonalds starbucks sainsburys asda costco vinmart circle");
const UNIT = set("floor flat unit apartment apt room block house building level suite number tower gate platform lot door entrance staircase blk phase sector plot");
const AREA = set("district ward village barangay town city county province region suburb area quarter neighbourhood commune hamlet township estate colony nagar");
const JOIN = set("on in near opposite corner of the and between after before past at by beside behind direction towards toward next to front outside inside crossing junction just from intersection with kilometre kilometer km mile kilometres exit across along off around under above");
/** Words that stand before a kind of place without giving it a name: "the football pitch". */
const GENERIC = set("uniform month pitch january february march april may june july august september october november december monday tuesday wednesday thursday friday saturday sunday football bus train police petrol swimming shopping primary secondary high old big local main public next nearest small little other same wrong back front ground first second third top left right parking construction building our");
/** Streets by name only: "drive away", "on the way". */
const LOOSE = set("way drive close row court square circus trail route walk place lane terrace");

/** Common words that never belong to the name of a place. */
const STOP = set(`i you he she it we they me him her us them my your his our their mine who whom whose this that these those is are was were be been being am do does did has have had
 can could will would shall should may might must not no yes and but or so because if when while then than as from for with without about into onto over up down out off again very too also just only still now
 please help cough coughs coughing coughed bleeds shakes shaking sweats sweating breathes breathing vomits vomiting come quickly quick fast hurry send need want call called calling get got give take took make made go goes going went gone put see saw say says said tell told think know find found look
 father mother brother sister wife husband son daughter baby man woman lady boy girl child children kid friend guy person people grandfather grandmother customer guest patient uncle aunt neighbour neighbor colleague driver rider mate buddy flatmate student teacher cousin
 breathing breathe breath awake conscious unconscious bleeding blood hurt injured sick ill pain chest head leg legs arm arms hand hands foot feet neck back face eye eyes mouth nose throat stomach belly knee hip ankle finger fingers heart body skin
 fell fall fallen falling collapsed collapse fainted choking stroke seizure burn burned accident crash crashed crash hit broken broke cut drowning drowned dying dead die lying laying sitting standing answer answering respond responding
 ambulance emergency hello hi hey sir madam doctor nurse sorry okay oh god wait number years old year months minutes minute hours hour seconds today yesterday morning night evening ago since always never maybe about around like really
 a an some any many much more most all both each every one two there here what where how why which name called big small old young little new good bad same other another something nothing everything everyone somebody someone nobody
 guy guys bloke cops ran run running gone left stabbed shot fight fighting knife is it's asthma sugar water fire smoke gas electricity wire cable electric shock pills tablets medicine allergic fever sun heat stairs ladder chair table bed floor ground wall roof door horse dog car cars bus truck lorry motorbike bike scooter van train tram phone mobile battery bedroom bathroom kitchen toilet percent address place location situation problem thing things way lot bit kind`);

/** The names of streets and districts of Vietnam, without marks, by their first word, the longest first. One word alone could be anything. */
const VIETNAMESE_NAMES = new Map<string, string[][]>();
for (const name of VI_NAMES.replace(/\n/g, "").split("|")) {
  const words = name.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").split(" ").filter(Boolean);
  if (words.length < 2 || words.some((w) => /\d/.test(w))) continue;
  VIETNAMESE_NAMES.set(words[0], [...(VIETNAMESE_NAMES.get(words[0]) ?? []), words].sort((x, y) => y.length - x.length));
}

type Tag = "num" | "street" | "land" | "unit" | "area" | "cap" | "name" | "generic" | "join" | "stop" | "end";

function tag(k: Tok, named: boolean): Tag {
  if (k.t === "|") return "end";
  if (/^\d+$/.test(k.t)) return "num";
  if (STREET.has(k.t) && !(LOOSE.has(k.t) && !named)) return "street";
  if (LANDMARK.has(k.t) || (k.t === "stop" && named)) return "land";
  if (AREA.has(k.t)) return "area";
  if (UNIT.has(k.t)) return "unit";
  if (JOIN.has(k.t)) return "join";
  if (STOP.has(k.t)) return "stop";
  if (GENERIC.has(k.t)) return "generic";
  if (k.cap && !/^(english|german|french|vietnamese|god|oh|cpr)$/.test(k.t)) return "cap";
  return "name";
}

interface Chunk {
  i: number;
  j: number;
  number: boolean;
  street: boolean;
  land: boolean;
  /** The street, the building or the area has a name. */
  named: boolean;
  area: boolean;
  road: boolean;
}

/** Highways: M6, A2, QL14, Highway 1, Route 66. */
function road(t: Tok[], i: number): number {
  if (/^(m|a|b|e|n|ql|i|nh|sh|dt|tl)$/.test(t[i].t) && t[i + 1] && /^\d+$/.test(t[i + 1].t) && t[i + 1].glued) return i + 2;
  if (/^(highway|motorway|route|interstate|expressway|freeway|autobahn)$/.test(t[i].t) && t[i + 1]) {
    if (/^\d+$/.test(t[i + 1].t)) return i + 2;
    if (t[i + 1].t.length === 1 && t[i + 2] && /^\d+$/.test(t[i + 2].t)) return i + 3;
  }
  return 0;
}

export function placeEn(line: Line, asked: FactId | null, phone: Mark<string> | null, unknown: boolean, told = false): PlaceFound | null {
  const t = line.toks;
  const n = t.length;
  const used = (i: number) => phone !== null && i >= phone.i && i < phone.j;
  const tags: Tag[] = [];
  for (let i = 0; i < n; i++) {
    const p = tags[i - 1];
    tags.push(used(i) ? "stop" : tag(t[i], p === "cap" || p === "name" || p === "num" || p === "generic"));
  }
  // "Le Van Sy street": a name of Vietnam without its marks, in which "van" is no car and "ba" no sheep.
  for (let i = 0; i < n; i++) {
    const long = VIETNAMESE_NAMES.get(t[i].t)?.find((name) => name.every((word, k) => t[i + k]?.t === word && !used(i + k)));
    if (!long) continue;
    for (let k = 0; k < long.length; k++) tags[i + k] = "cap";
    i += long.length - 1;
  }
  // "Station Road", "Church Street": the landmark is only the name of the street.
  for (let i = 0; i + 1 < n; i++) if (tags[i] === "land" && tags[i + 1] === "street" && !/^(hotel|hostel|restaurant|cafe|mall)$/.test(t[i].t)) tags[i] = "name";
  const chunks: Chunk[] = [];
  const nameish = (k: number) => tags[k] === "cap" || tags[k] === "name";

  /** "Kilometre 82", "junction 19". */
  const mark = (k: number) => k + 1 < n && /^(km|kilometre|kilometer|junction|exit|mile)$/.test(t[k].t) && /^\d+$/.test(t[k + 1].t);

  for (let i = 0; i < n; i++) {
    if (mark(i)) {
      chunks.push({ i, j: i + 2, number: true, street: false, land: false, named: false, area: false, road: true });
      i++;
      continue;
    }
    const r = road(t, i);
    if (r) {
      let j = r;
      while (nameish(j) || (tags[j] === "street" && j < n) || mark(j)) j += mark(j) ? 2 : 1;
      chunks.push({ i, j, number: false, street: true, land: false, named: true, area: false, road: true });
      i = j - 1;
      continue;
    }
    if (!["num", "cap", "name", "generic", "street", "land", "unit", "area"].includes(tags[i])) continue;
    // A run of numbers, names and kinds of places.
    let j = i;
    const c: Chunk = { i, j, number: false, street: false, land: false, named: false, area: false, road: false };
    let caps = 0;
    let names = 0;
    while (j < n) {
      const g = tags[j];
      if (g === "num") {
        // "3 people", "62 years", "two cars"
        const next = t[j + 1]?.t ?? "";
        if (/^(people|years?|months?|weeks?|days?|minutes?|hours?|seconds?|secs?|percent|times|mins?|cars|men|women|kids|children|pieces|persons|of|metres|meters|ladies|big|drops|more|other|km)$/.test(next) && next !== "km") break;
        c.number = true;
      } else if (g === "street") c.street = true;
      else if (g === "land") c.land = true;
      else if (g === "area") c.area = true;
      else if (g === "cap") caps++;
      else if (g === "name") names++;
      else if (g === "generic" || g === "unit") {
        /* floor, flat, block */
      } else if (g === "stop" && /^(e|de|la|el|al|the|san|s|a|b|c|d)$/.test(t[j].t) && j > i && nameish(j + 1) && t[j].t !== "a") {
        /* Gulshan e Iqbal, flat b */
      } else if (t[j].t.length === 1 && j > i && tags[j - 1] === "unit") {
        /* flat b, block c */
      } else if (t[j].t === "s" && j > i && nameish(j - 1)) {
        /* St Mary's */
      } else break;
      j++;
    }
    c.j = j;
    const beside = /(outside|opposite|behind|next to|in front of|corner|corner of|crossing of|junction of|near|beside|at|and)$/.test(line.words(Math.max(0, i - 3), i));
    const bare = names > 0 && names <= 3 && !caps && !c.street && !c.land && !c.area && !c.number && beside && (j === n || tags[j] !== "stop" || asked === "place" || /corner|opposite|outside/.test(line.words(Math.max(0, i - 2), i))) && (!/(^| )(and|at)$/.test(line.words(Math.max(0, i - 1), i)) || /corner|crossing|junction/.test(line.words(Math.max(0, i - 6), i)));
    // "Turned fifty", "at least twenty": a number and a word make an address only as an answer to where.
    const paired = c.number && names > 0 && (asked === "place" || t.slice(i, j).some((k) => UNIT.has(k.t)));
    // "Church Road", "High Street" are names, "the city hospital" and a brand as well.
    const calls = t.slice(i, j).some((k, n) => BRAND.has(k.t) || (STREET.has(k.t) && n > 0 && /^(land|generic|area)$/.test(tags[i + n - 1]) && !/^(main|same|next|other|wrong|big|little|public|local)$/.test(t[i + n - 1].t))) || (c.area && c.land);
    c.named = calls || bare || caps > 0 || (names > 0 && (c.street || c.land || c.area)) || paired;
    const onlyUnit = !c.street && !c.land && !c.area && !caps && !names;
    const worth = bare || c.street || c.land || c.area || caps > 0 || (c.number && t.slice(i, j).some((k) => UNIT.has(k.t))) || (paired && names <= 4);
    if (worth && !(onlyUnit && !c.number)) chunks.push(c);
    // "She coughs loudly 16 Maple Avenue": unknown small words in front of a house number are not the address.
    const first = tags.indexOf("num", c.i);
    if (first > c.i && first < c.j && c.street && tags.slice(c.i, first).every((g) => g === "name" || g === "generic")) c.i = first;
    i = Math.max(i, j - 1);
  }

  // Names in the middle of a story: "Sandra has fallen" is not a place. A bare name needs a word before it that says where.
  const where = (i: number) => {
    const before = line.words(Math.max(0, i - 5), i);
    return /(?:^| )(?:corner|at|in|on|near|outside|opposite|behind|inside|beside|by|to|from|address is|address|here is|here|it is|this is|we are|i am|place is|name is|is called|front of|corner of|crossing of|junction of|past|after|not|no|sorry|said|have here|of)(?: the| a| an| my| our| just| this| village| maybe| at| in| on| near| called)*$/.test(before);
  };
  const strong = (c: Chunk) => (c.street && (c.named || c.number)) || (c.land && c.named) || c.road || (c.area && c.named) || (c.number && t.slice(c.i, c.j).some((k) => UNIT.has(k.t)) && c.j - c.i >= 2) || (c.number && c.named);
  let good = chunks.filter((c) => {
    const words = line.words(c.i, c.j);
    if (/^(day|english|lord|jesus|uncle|aunt|mr|mrs|miss|dr)( |$)/.test(words)) return false;
    if (/(name is|called|mr|mrs|i am|this is|speak)$/.test(line.words(Math.max(0, c.i - 2), c.i)) && !c.street && !c.land && !c.area && !c.number) return false;
    if (/^(sorry|no|number) \d+$/.test(line.words(Math.max(0, c.i - 1), c.j)) && asked !== "place") return false;
    if (!c.named && /(?:from|to)(?: the| a)?$/.test(line.words(Math.max(0, c.i - 2), c.i)) && asked !== "place") return false;
    if (away(line, c.i)) return false;
    if (/(works|work|worked|studies|calling|call) (?:at|in|for|from) (?:the |a )*$/.test(line.words(Math.max(0, c.i - 4), c.i) + " ") && !/calling from/.test(line.words(Math.max(0, c.i - 4), c.i))) return false;
    return strong(c) || (where(c.i) && (c.named || c.land || c.street)) || (asked === "place" && (c.named || c.land || c.street || c.area || c.number));
  });

  /*
   * "We are at …", "it is the …": what follows is the place, whatever strange names are in it. The words go
   * on until somebody begins to speak about a person again.
   */
  const intro = line.all(/(?<= )(?:(?:we|i|they|he|she|you) (?:are|am|is|were|stay|stays|live|lives|was) (?:right |all |now |here |just |still |staying |calling |standing |sitting )*(?:at|in|on|near|by|outside|inside|behind|opposite|from|front of|in front of|next to|between)|were at|address is|place is|(?:come|came|drive|get|go|send [^ |]+ |send [^ |]+ [^ |]+ )(?:to|here to)|it is(?= (?:the |a |an |at |in |on )?(?:[^ |]+ ){1,8}?(?:on|at|in|near|behind|opposite|road|street|rue|hostel|hotel|hall|homestay|village|entrance|gate|km|kilometre|\\d+) )|it is(?= (?:the |a )?(?:\\d+ )(?:[^ |]+ )+$))(?= )/dg);
  for (const f of intro) {
    let j = f.j;
    while (j < n && j - f.j < 16) {
      const w = t[j].t;
      const next = t[j + 1]?.t ?? "";
      if (w === "|" || used(j)) break;
      if (/^(he|she|i|we|they|you|please|because|but|so|who|hurry|quickly|quick|fast|hello|help|now|when|where|if|that|there)$/.test(w)) break;
      if (w === "it" || (w === "my" && j > f.j + 1) || (w === "and" && /^(he|she|i|we|they|it|my|there|the|his|her|please|now|somebody|nobody|a)$/.test(next))) break;
      if (/^(is|are|was|has|have|had|does|do|did|can|will|needs|fell|collapsed|says|said)$/.test(w)) break;
      j++;
    }
    // "… and" or "… the" at the end belongs to what comes next.
    while (j > f.j && /^(and|the|a|an|of|with|to|for|in|on|at|my|his|her)$/.test(t[j - 1].t)) j--;
    let i = f.j;
    if (/^(the|a|an|at|in|on)$/.test(t[i]?.t ?? "") ) i++;
    if (j <= i) continue;
    const span = line.words(i, j);
    const body = /^(?:[^ ]+ )?(?:pain|trouble|shock|danger|panic|bed|labou?r|a hurry|time|fire|way|speaker|line|phone|bad way|state|agony|tears|floor|ground|stairs|side|back|bath)( |$)/.test(span);
    const parts = tags.slice(i, j);
    const names = t.slice(i, j).filter((k, x) => parts[x] === "name" || parts[x] === "cap").length;
    const solid = parts.some((g) => g === "street" || g === "land" || g === "area" || g === "num" || g === "cap");
    // "He is on the chair fixing the light" tells what he does. "We are at Bun Cha Ta" tells where.
    const ours = /(?:^| )(?:we|i|address|place|to|were)(?: |$)/.test(line.words(f.i, f.j));
    if (body || !(solid || (ours && names >= 2))) continue;
    const inside = good.filter((c) => c.i >= i && c.j <= j);
    // The careful way has found more than this, or something somewhere else.
    if (good.length && !inside.length) continue;
    const vague = !names && !inside.some((c) => c.named || c.number);
    const moving = /^(?:[^ ]+ ){0,2}(?:bus|train|ferry|boat|plane|car|taxi|way)( |$)/.test(span);
    const own = /^(?:my |our |his |her )/.test(line.words(Math.max(0, i - 1), j));
    const number = parts.some((g) => g === "num");
    const street = inside.some((c) => c.street && c.named);
    const onlyArea = !number && !inside.some((c) => c.land || c.road) && parts.every((g) => g === "name" || g === "cap" || g === "area" || g === "join" || g === "stop") && !/(?:^| )(?:in|on|near|at|opposite) /.test(` ${span} `);
    const homestay = /^(?:a |an )?(?:homestay|hostel|hotel|farm|house|village|restaurant|shop) (?:in|on|near)/.test(line.words(f.j, j));
    // A whole address is an address, also behind "my house" or "in the car".
    const address = (street && (number || inside.some((c) => c.land))) || inside.some((c) => (c.number && c.named) || (c.land && c.named && !moving)) || (inside.some((c) => c.road) && /(?:km|kilometre|kilometer|mile|junction|exit|near|after|past)/.test(span));
    const enough = address || (!vague && !moving && !own && !homestay && !(street && !number && !names && inside.length === 1 && !inside[0].land) && !(onlyArea && names <= 1) && (names >= 1 || number || inside.length > 1 || inside.some((c) => c.named)));
    const old = good.length ? Math.max(...inside.map((c) => c.j)) - Math.min(...inside.map((c) => c.i)) : 0;
    if (j - i > old + 0) {
      const streetOnly = inside.length === 1 && inside[0].street && !inside[0].number && inside[0].j - inside[0].i === j - i;
      return found(line, i, j, { says: "", enough: enough && !streetOnly, lacks: enough && !streetOnly ? null : street ? "number" : moving || own ? "all" : "name" });
    }
  }

  /* Something about the place that is only a word: "at home", "on the beach". */
  if (!good.length) {
    const re = /(?<= )(?:at|in|on|outside|inside|near|by|behind|in the middle of|in front of|next to)(?: (?:the|a|my|our|his|her|this))? (?:[^ |]+ ){0,2}?(?:home|house|garden|zebra crossing|crossing|crossroads|kitchen|bathroom|bedroom|road|street|work|school|office|beach|park|shop|driveway|car|train|toilet|village|town|market|restaurant|hotel|building|pool|river|lake|field|yard|pitch|church|station|staircase|garage|playground|football pitch|supermarket|forest|mountain|bus stop|gym|class)(?= )/dg;
    if (asked === "place") {
      const mine = line.all(/(?<= )(?:my|our|his|her|the) (?:own )?(?:house|home|flat|apartment|place|garden|office|school)(?= )/dg)[0];
      if (mine) return found(line, mine.i, mine.j, { says: "", enough: false, lacks: "all" });
    }
    const f = line.all(re).filter((x) => !away(line, x.i)).filter((x) => !/(works|work|dad is|father is|brother is|sister is|mother is|is|worked all day|went) *$/.test(line.words(Math.max(0, x.i - 2), x.i)) || /(he|she|we|they|i|it|who|here|father|mother) (is|are|am) *$/.test(line.words(Math.max(0, x.i - 2), x.i)))
      .filter((x) => !/^(by|in|on|behind|outside|inside) (a |the |his |her )?(car|bus|train)$/.test(x.m[0]) && !/^(pull|get|got|took|take|taken|out of|from)/.test(line.words(Math.max(0, x.i - 1), x.i)));
    const x = f[0];
    if (!x) {
      if (asked === "place" && !unknown && !told) return anything(line, tags);
      return null;
    }
    return found(line, x.i, x.j, { says: "", enough: false, lacks: /home|house|flat|kitchen|bathroom|bedroom|garden|garage|yard|staircase/.test(x.m[0]) ? "all" : "name" });
  }

  /* Corrections: "Green Lane no that is my old address it is 50 Green Park", "12 sorry 21 Orchard Street". */
  const isNo = (a: number, b: number) => /(?:^| )(?:no|not|sorry|wrong|old address|i mean|wait|actually)(?: |$)/.test(line.words(a, b));
  const negated = (c: Chunk) => /(?:^| )(?:not|not at|not in|is not)(?: the| at| in)*$/.test(line.words(Math.max(0, c.i - 3), c.i));
  if (good.some((c) => !negated(c))) good = good.filter((c) => !negated(c));

  /* Neighbours that belong together are joined through "on", "near", "corner of". */
  const groups: Chunk[][] = [];
  for (const c of good) {
    const g = groups[groups.length - 1];
    const p = g?.[g.length - 1];
    const gap = p ? line.words(p.j, c.i) : "";
    const joined = p && c.i - p.j <= 5 && gap.split(" ").every((x) => x === "" || JOIN.has(x) || UNIT.has(x) || /^(it is|s|a|\d+|the)$/.test(x)) && !gap.includes("|") && !isNo(p.j, c.i);
    const near = p && !isNo(p.j, c.i) && c.i - p.j <= 2 && /^(it is|we are|in|at)?$/.test(gap);
    if (joined || near) g.push(c);
    else groups.push([c]);
  }
  const score = (g: Chunk[]) =>
    g.reduce((s, c) => s + (c.street && c.named ? 3 : 0) + (c.number && (c.street || c.named) ? 2 : 0) + (c.land && c.named ? 3 : 0) + (c.road ? 3 : 0) + (c.area && c.named ? 1.5 : 0) + (c.named ? 0.5 : 0) + 0.5, 0) + (where(g[0].i) ? 1.5 : 0);
  let best = groups[0];
  for (const g of groups.slice(1)) {
    const between = isNo(best[best.length - 1].j, g[0].i);
    if (between ? score(g) >= 1.5 : score(g) > score(best) + 0.2) best = g;
  }

  let i = best[0].i;
  const j = Math.max(...best.map((c) => c.j));
  // "the corner of", "opposite", "the bus stop": words in front that belong to it.
  const lead = /(?:^| )((?:(?:the|a) )?(?:corner|crossing|junction|intersection|front|middle|top|bottom|end) (?:of|with)(?: the)?|(?:just )?(?:outside|opposite|behind|near|after|past|beside|next to|in front of|across from)(?: the)?|the)$/.exec(line.words(Math.max(0, i - 4), i));
  if (lead) {
    const len = lead[1].split(" ").length;
    if (!(lead[1] === "the" && !best[0].land && !best[0].named)) i -= len;
  }
  const g = best;
  const number = g.some((c) => c.number);
  const streets = g.filter((c) => c.street && c.named).length;
  const crossing = /(corner|crossing|junction|intersection)/.test(line.words(Math.max(0, i - 1), j)) && (g.length >= 2 || / and /.test(line.words(i, j)) || /corner \w+/.test(line.words(i, j)));
  const beside = g.some((c, k) => k > 0 && c.street) && g.some((c) => c.named && !c.street && !c.land);
  const generic = g.filter((c) => c.land && !c.named);
  const own = beside || (generic.length > 0 && g.some((c) => c.named)) || (generic.length > 1 && number) || g.some((c) => c.land && c.named) || g.some((c) => c.named && !c.street && !c.area && !c.land && t.slice(c.i, c.j).some((k) => k.cap) && c.j - c.i >= 2 && /(outside|opposite|the|at|front of)( the)?$/.test(line.words(Math.max(0, c.i - 2), c.i)));
  const onRoad = g.some((c) => c.road) && /(km|kilometre|kilometer|mile|junction|exit|near|after|past|bridge|direction)/.test(line.words(i, Math.min(n, j + 1)));
  const enough = crossing || own || onRoad || (number && (streets > 0 || g.some((c) => c.named && c.number))) || (streets > 0 && g.some((c) => c.land));
  const lacks = enough ? null : streets > 0 ? "number" : g.some((c) => c.land || c.street) ? "name" : "all";
  return found(line, i, j, { says: "", enough, lacks });
}

/** "My children are all in America", "dad is at work": where somebody else is. */
function away(line: Line, i: number): boolean {
  const m = /(?:^| )(children|son|daughter|husband|wife|father|mother|brother|sister|parents|family)(?: (?:is|are|s|all|both|lives|live|living|working|still))+(?: in| at| on)?(?: the)?$/.exec(line.words(Math.max(0, i - 7), i));
  if (!m) return false;
  const first = line.toks.find((k) => /^(children|son|daughter|husband|wife|father|mother|brother|sister|grandfather|grandmother|baby|friend|he|she)$/.test(k.t));
  return first?.t !== m[1];
}

function found(line: Line, i: number, j: number, value: Place): PlaceFound {
  const from = line.toks[i].from;
  const to = line.toks[j - 1].to;
  const says = tidy(line.raw.slice(from, to));
  return { value: { ...value, says }, quote: says, from, to };
}

/** The question was where, and the answer has no word that is known: take it as it is, without the small words around it. */
function anything(line: Line, tags: Tag[]): PlaceFound | null {
  let i = 0;
  let j = line.toks.length;
  while (i < j && tags[i] === "stop") i++;
  while (j > i && tags[j - 1] === "stop") j--;
  if (j <= i || !tags.slice(i, j).some((g) => g === "cap" || g === "name" || g === "land" || g === "street" || g === "area")) return null;
  if (/^(just come|come|help|please|hurry|because|hold|let)/.test(line.words(i, j))) return null;
  // A strange name may be a place. A sentence about somebody is none.
  if (/(?:^| )(?:feels?|needs?|looks?|wants?|thinks?|hold|does|did|shak\w+|somebody|someone|she|he|him|her)(?: |$)/.test(line.norm)) return null;
  if (j - i > 8) return null;
  return found(line, i, j, { says: "", enough: false, lacks: "all" });
}

function tidy(s: string): string {
  return s.replace(/\s+/g, " ").replace(/^[\s,.;]+|[\s,.;]+$/g, "");
}
