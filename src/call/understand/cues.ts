import type { ProblemId } from "../types";
import type { Line, Mark } from "./text";

/**
 * People seldom say the name of an illness. They say "his words come out as mush" and "cục thịt nó chặn
 * ngang họng". A cue is a few groups of words; when one word of each group stands in the sentence, not too
 * far from the others, in any order, the picture is clear. The rules proper come first: a cue only adds
 * what they have not found.
 */
export type Cue = readonly [ProblemId, ...string[]];

export function cues(line: Line, list: readonly Cue[], make: (s: string) => RegExp, denied: RegExp, near = 14): Mark<ProblemId>[] {
  const out: Mark<ProblemId>[] = [];
  for (const [problem, ...groups] of list) {
    const found = groups.map((g) => line.all(make(g)));
    if (found.some((f) => !f.length)) continue;
    for (const first of found[0]) {
      denied.lastIndex = 0;
      if (denied.test(` ${line.words(Math.max(0, first.i - 4), first.i)} `)) continue;
      let i = first.i;
      let j = first.j;
      let all = true;
      for (const others of found.slice(1)) {
        // The groups may share a sentence, never a word.
        const other = others.find((o) => (o.j <= first.i || o.i >= first.j) && Math.min(Math.abs(o.i - first.j), Math.abs(first.i - o.j)) <= near);
        if (!other) {
          all = false;
          break;
        }
        i = Math.min(i, other.i);
        j = Math.max(j, other.j);
      }
      if (all) {
        out.push({ value: problem, i, j, strong: false });
        break;
      }
    }
  }
  return out;
}

/* ---------------------------------------------------------------- English */

export const EN_CUES: readonly Cue[] = [
  ["collapse", "(?:just |suddenly |simply )*(?:dropped|crumpled|crumbled|folded|slumped|keeled over|toppled over|buckled|flopped|nosedived|sank|sunk|went down|goes down|went limp|gone limp|hit the (?:deck|floor|ground|dirt))(?! (?:the cup|the phone|the plate|the stairs|a |her |his |it|from|off|the wrong))", "like (?:a |an )?(?:sack|tree|plank|stone|log|rag|doll|domino|somebody|someone|dead)|(?:no|not) (?:{adv} )*(?:answering|respond|responding|reaction|react|move|moving|wake|waking|word|breathing)|out cold|all white|went white|gone white|unconscious|middle of|lifeless|in front of me|(?:to|on|onto) the (?:floor|ground)"],
  ["collapse", "(?:legs|knees) (?:just )?(?:went|gave|buckled|collapsed|folded|gone)|gave way under|(?:went|falls|fell|dropped|goes|came) (?:down |over )?like (?:a |an )?(?:sack|tree|plank|stone|log|rag|doll|domino)|passed right out|out like a light|hit the deck"],
  ["choking", "throat|gullet|windpipe|air pipe|wind pipe|pipe for (?:the )?air|airway", "stuck|lodged|jammed|plugged|wedged|blocked|blocking|blocks|button|bone|coin|grape|piece|something|food|sausage|meat|sweet|candy|apple|nut|pea|bead|toy|bread|chicken|fish|rice|caught"],
  ["choking", "(?:grabbing|grabs|holding|holds|clutching|clutches|clawing|clasping|both hands|hands) (?:at |on |to |round |around |up |{poss} )*(?:neck|throat)", "eating|eat|ate|food|steak|dinner|lunch|meal|sound|cough|speak|talk|swallow|breathe|air|blue|red|purple"],
  ["choking", "wrong (?:way|pipe|hole|tube)", "went|gone|go|goes|got|down"],
  ["choking", "plugged (?:him|her|them|me) up|shoved (?:a |the )?whole|heimlich|belly (?:squeeze|thrust|thrusts)|abdominal thrusts"],
  ["bleeding", "in spurts|spurts|spurting|red stuff|running red|runs red|haemorrhaging|hemorrhaging|haemorrhage|hemorrhage|blod|bleeding out|one pad after|pad after"],
  ["bleeding", "(?:towel|shirt|cloth|sheet|sheets|bandage|jumper|trousers|mattress|bed|carpet|floor|dress)(?: is| are| s)?(?: all| already| completely| totally)? (?:soaked|drenched|red|dripping|sodden)", "leg|arm|head|hand|cut|wound|knife|glass|thigh|wrist|nose|foot|out of|blood"],
  ["stroke", "face|mouth|smile|smiling|lip|lips|eyelid|cheek", "slid|slipped|slipping|sliding|sagged|sagging|sags|melted|melting|crooked|lopsided|uneven|droopy|drooping|droops|slack|skewed|wonky|not (?:{adv} )*(?:straight|even)|(?:one|left|right) side (?:only|hangs|down|is down|does not|will not)|to one side|on one side"],
  ["stroke", "words|word|speech|talking|talks|talk|sentence|sentences|speaking|speaks|language", "mush|blurred|blurry|unclear|jumbled|garbled|gibberish|muddled up|mixed up|slur|slurs|slurring|scrambled|all wrong|not (?:make|making) sense|can not find|like (?:a )?drunk|come out (?:wrong|funny|strange|all|as)|nonsense all of a sudden|babble|babbles|babbling"],
  ["stroke", "arm|leg|hand|half of (?:him|her)|left side|right side|whole side|one side", "no power|no strength|gone to sleep|went to sleep|will not (?:hold|move|work|lift|obey)|does not (?:hold|work|obey|do anything)|just is not there|hangs|hanging|dangling|dead weight|useless|can not lift|dropped the (?:cup|glass|spoon|fork|phone|pen)|drops everything"],
  ["seizure", "stiff|rigid|stiffened|like a board", "arms|legs|jerk|jerking|bang|shake|shaking|bitten|bit|eyes|fit|foam|tongue|body"],
  ["seizure", "bubbles|froth|frothing|foam|foaming|foamin|spit|saliva|drool", "mouth|lips", "shake|shaking|jerk|jerking|jerkin|twitching|wobbly|wobbling|stiff|eyes|fit|again|floor|arms|legs|convulsing"],
  ["seizure", "(?:bitten|bit|biting) (?:{poss} )?tongue|thrashing|flailing|(?:proper|bad|big|another|real|epileptic|grand mal) fit|(?:has|have|having|had|gets|getting) (?:a |another |more |the )*fits?|see sure|sea sure|c sure|see shore|wobbly (?:thing|one)|(?:child|boy|girl|he|she|baby|son|daughter|kid|man|woman|whole body|body) (?:is |s |{adv} )+(?:shaking|jerking|twitching)(?! (?:him|her|it|the|his|hands?))"],
  ["burn", "kettle|fryer|soup|tea|coffee|oil|iron|exhaust|stove|steam|hot water|boiling|bath|hob|oven|torch|firework|fireworks|barbecue|grill|pan|noodles|porridge|wax|radiator|candle|petrol|lighter|hot", "skin|blister|blisters|blistering|blistered|peel|peeling|peelin|coming off|charred|scald|scalded|scalding|sticking|bubble|bubbles|cook|cooked|spat|splashed|spilled|spilt|poured|over (?:him|her|my|his|himself|herself|myself)|red like|like a lobster|down (?:him|her|his|my|{he})"],
  ["burn", "sleeve|shirt|hair|clothes|dress|trousers|jacket|apron|arm|hand|beard", "caught fire|on fire|went up in flames|alight|singed|charred"],
  ["burn", "charred|scald|scalded|blistering|third degree"],
  ["chest-pain", "chest|breastbone|breast|rib cage|sternum", "elephant|belt|tight|tightness|squeezing|squeeze|crushing|crushed|burning|pressure|heavy|sitting on|stone|brick|band|pain|pains|ache|aching|stabbing|hurts|killing"],
  ["chest-pain", "heart|ticker", "pain|pains|hurts|attack|again|bypass|bypasses|stent|stents|squeezing|packing up|playing up|giving out|giving up|failing|failure|fluttering|racing|skipping|stopping"],
  ["chest-pain", "angina|bypasses|palpitations|coronary|(?:held|holding|holds|clutched|clutching|clutches|grabbed|grabbing|grabs|pressed|pressing) (?:{adv} |at |on |to |both |his hand |her hand )*(?:his|her|the|my) (?:chest|heart)"],
  ["chest-pain", "pain|ache|burning|goes|shoots|spreading|spreads", "(?:into|down|up|to|through) (?:{poss} )?(?:left |right )?(?:jaw|left arm|arm and jaw|shoulder blade)"],
  ["breathing-trouble", "puffer|inhaler|asma|asthma|asmatic|asthmatic|nebuliser|nebulizer|bad lungs|copd|emphysema|croup|bronchitis|pneumonia"],
  ["breathing-trouble", "(?:sucking|gulping|begging|desperate|hungry) for (?:air|breath)|fighting for (?:every )?(?:breath|air)|struggling for (?:every )?(?:breath|air)|short of (?:breath|air)|can not (?:{adv} )*(?:get|take|draw|catch) (?:enough |any |{poss} |in |the )*(?:air|breath)|not (?:getting|get) (?:enough |any )*(?:air|oxygen)|can only say (?:one|two|\\d) words?"],
  ["allergy", "nuts?|peanuts?|cashews?|almonds?|shrimps?|prawns?|shellfish|crab|lobster|bee|bees|wasp|hornet|antibiotics?|penicillin|satay|sting|stung|eggs?|milk|strawberries|seafood|ants?|injection|vaccine", "swell|swells|swelling|swellin|swollen|balloon|itch|itching|itchy|scratch|scratching|lumps|rash|hives|lips?|tongue|puffy|puffed|huge|blowing up|blown up|spots|welts|shock|like a potato|eyes are (?:tiny|closed|shut)|thick"],
  ["allergy", "epi pens?|epipens?|anaphylaxis|anaphylactic|anna fill|anna phil|hives|can not have nuts|nut allergy|welts"],
  ["drowning", "pool|pond|sea|lake|river|wave|waves|canoe|boat|kayak|bath|canal|deep end|surf|surfers|lifeguard|swimming|swim|ocean|beach|well|water|current|raft|ferry|jetty", "face down|fished|dragged|pulled (?:him|her|them|a|the|my) (?:[^ |]+ )?out|got (?:him|her) out|went under|gone under|under the (?:water|bath)|was under|under for|swallowed (?:half|a lot|so much|water)|full of water|out of the water|drowned|tipped|sank|sunk|floating|turned (?:him|her) over|swept"],
  ["electricity", "wire|wires|cable|cables|mains|socket|plug|fridge|fence|cord|extension|bulb|power|pylon|outlet|wall hole|heater|washing machine|toaster|drill|electric|electricity|transformer|fuse box|charger|lamp", "jolt|zapped|zap|shock|shocked|spark|sparks|threw (?:him|her|me)|thrown|can not let go|got (?:him|her|me)|drilled|touched|numb|electrocuted|still in (?:his|her) hand|tingling|stuck to"],
  ["electricity", "zapped|electrocuted|electrocution|shocked by"],
  ["traffic", "motorbikes?|motorcycles?|tuk|bus|buses|lorry|lorries|trucks?|cars?|scooters?|bikes?|bicycles?|taxi|tuk tuk|vans?|cyclist|tram|train|moped|coach|tractor|jeep|pickup", "smacked|smack|crashd|clipped|flipped|skidded|wrapped (?:round|around)|crash|crashed|ploughed|collided|collision|ran (?:into|over)|run (?:into|over)|ditch|knocked|came off|come off|under the wheels?|hit|overturned|slammed|rear ended|head on|opened the door|swerved|rolled over|smashed into|upside down|went into (?:a |the )(?:tree|wall|pole|river)|drove into|pile up|mangled|wreck"],
  ["traffic", "skidded|hit and run|pile up", "road|street|motorway|highway|corner|junction|ditch|car|bike|bus|kilometre|we|he|she|people"],
  ["fall", "ladder|stairs|staircase|balcony|tree|roof|steps?|table|bed|horse|window|carpet|rug|wall|swing|scaffolding|branch|escalator|chair|cliff|bunk|slide|loft|attic|hole|pit|wet floor|soap|ice|trampoline|hammock|sofa|cot", "came off|come off|came of|came down|come down|tumbled|rolled off|missed|misses|fell|fallen|fall|falls|slipped|slips|down (?:he|she) came|snapped|tripped|dropped|went over|went down|all the way down|toppled|lost (?:his|her) (?:balance|footing)|crashed down|landed"],
  ["injury", "knife|blade|chainsaw|saw|glass|machine|hammer|cow|horse|bullet|nail|nails|axe|drill|bottle|scissors|mower|grinder|machete|hook|gun|wrench|spike|barbed wire|truck door|car door", "put|bit|cut|cuts|kicked|hit|went (?:in|into|through)|torn|crack|stab|sliced|trapped|caught|smashed|stuck in|gash|slipped|crushed|shot|in (?:his|her|the|my) (?:belly|leg|arm|hand|thigh|neck|back|chest|head|foot|eye|side|stomach)"],
  ["injury", "wrist|ankle|arm|leg|hip|knee|elbow|shoulder|fingers?|nose|thumb|collarbone|shin|foot|neck|jaw", "wrong way|wrong direction|snapped|a crack|heard (?:a |it )?(?:crack|snap)|like wood|out of (?:place|joint)|popped|hanging off|twisted|sticking out|broken|broke|breaks|break|dangling|funny angle|at an angle|bent|crushed|torn|gashed"],
  ["injury", "big bump|a bump|lump on|gash|torn open|deep cut|split open|cracked (?:his|her) (?:head|skull)|open wound|(?:kicked|punched|beaten|beat|hit) (?:him|her|me) (?:in|on|with|over)|beaten up|was beaten|bone (?:is )?(?:sticking|showing|out)"],
  ["poison", "pills?|tablets?|cleaner|bleach|berries|mushrooms?|rats?|detergent|medicine|weed killer|weedkiller|sprayed|spraying|pesticide|insecticide|fumes|carbon|monoxide|antifreeze|white spirit|turpentine|paracetamol|sleeping|alcohol|vodka|drugs|heroin|button battery|drain|caustic|petrol|chlorine", "took|taken|takes|drank|drunk|drink|ate|eaten|eats|swallowed|swallow|whole (?:box|bottle|pack|packet|lot)|empty|all of (?:them|it)|instead of|mixed up|no mask|overdosed|got into|licked|all night|too many|too much|headache|cramps|pupils|picked|double dose|in one go"],
  ["poison", "overdose|overdosed|poison|poisoned|poisoning|carbon monoxide|something in (?:his|her|my) drink|spiked"],
  ["low-sugar", "sugar|insulin|diabetic|diabetes|hypo|glucose", "low|dropped|drops|dropping|small|skipped|missed|did not eat|not eaten|not eat|has not eaten|shaky|shaking|tremble|trembling|juice|honey|sweaty|muddled|down|[1-3] point \\d|sickness"],
  ["low-sugar", "pricked (?:his|her) finger|little machine|finger prick|the meter|sugar sickness|a hypo", "low|small|juice|sweet|number|honey|gums|having|shaky"],
  ["heat", "sun|heat|hot|degrees|marathon|roofing|haymaking|field|fields|sauna|hot car|locked in|noon|midday|desert|greenhouse|summer|running", "sunstroke|heatstroke|heat stoke|overheated|stopped sweating|not sweating|boiling hot|burning up|like an oven|staggering|since (?:noon|morning)|red and|too much|cold shiver|temp|temperature|passed out|went down|limp|confused|all day"],
  ["heat", "overheated|heat stoke|sun got (?:him|her|me)|heat got (?:him|her|me)|too much sun|sunstroke|heatstroke"],
];

/** Only when nothing else explains it. */
export const EN_ILL: readonly Cue[] = [
  ["unwell", "stomach|belly|kidneys?|tummy|gut|guts|appendix|back|head|whole body|all the body|everywhere|side|bladder|ear|tooth", "hurts?|pain|pains|painful|cramps?|agony|bent double|stones?|ache|aching|killing|splitting|sore|burst"],
  ["unwell", "fever|temperature|the runs|keep anything down|keep nothing down|throwing up|vomit|vomiting|puking|dizzy|spinning|too weak|very bad|terrible|diarrhoea|diarrhea|dehydrated|flu|migraine|feeling (?:bad|awful|ill)|feels? (?:{adv} )*(?:bad|awful|ill|sick|terrible|poorly)|poorly|rolling (?:around|about)|hot head|chills|shivering|infection"],
];

/* ------------------------------------------------------------- Vietnamese */

export const VI_CUES: readonly Cue[] = [
  ["collapse", "(?:đổ|ngã|té|lăn|khuỵu|quỵ|gục|sụp|xỉu|ngất) (?:{adv} )*(?:rầm|cái rầm|cái đùng|đùng|đùng ra|ra|xuống|vật|vật ra|sấp|như cây chuối|như khúc gỗ)", "không (?:{adv} )*(?:thưa|trả lời|dậy|tỉnh|phản ứng|động đậy|nhúc nhích)|bất tỉnh|đang đứng|đang đi|đang ngồi|đang làm|tự nhiên|tự dưng|đột ngột|trắng bệch|tái mét"],
  ["collapse", "lăn đùng|đổ rầm|đổ cái rầm|ngã vật|ngã lăn|khuỵu gối|khuỵu chân|ngã ngửa ra|xỉu ngang|xỉu cái"],
  ["choking", "cổ|họng|cuống họng|đường thở|khí quản|cổ họng", "mắc|kẹt|vướng|chặn|nghẹn|nghẹt|hóc|hột|hạt|xương|cục|miếng|viên|cúc áo|đồng xu|pin|nút|thạch|kẹo|thịt|bi"],
  ["choking", "ôm (?:{adv} |lấy |chặt )*(?:cổ|họng)|hai tay (?:ôm |bóp |túm )*(?:cổ|họng)|bóp cổ|chỉ vào (?:cổ|họng)", "ăn|nuốt|ra tiếng|nói|thở|tím|ho|cơm|thịt|kẹo|trợn mắt"],
  ["choking", "nuốt (?:{adv} |phải |nguyên |cả |trúng )*(?:hột|hạt|đồng xu|cục|viên bi|xương|kẹo|nút|cúc|đồ chơi|thạch|miếng)|mắc ngang|chặn ngang|nghẹn (?:đặc|cứng|họng|cổ)"],
  ["bleeding", "ra huyết|băng huyết|xuất huyết|rong huyết|huyết ra|đỏ lòm|đỏ lòe|máu me"],
  ["bleeding", "(?:khăn|áo|nệm|quần|sàn|nền|gối|chăn|giấy) (?:{adv} |nhà )*(?:ướt|đỏ|thấm|đẫm)", "chảy|máu|huyết|tay|chân|đầu|đứt|cắt|dao|kính"],
  ["stroke", "mặt|miệng|môi|mép|nụ cười|cười", "xệch|méo|lệch|xệ|sụp|một bên|1 bên|nửa mặt|nửa kia|xéo|xẹo|chảy xệ|xệ xuống|không cân"],
  ["stroke", "tay|chân|nửa người|một bên|nửa bên|bên trái|bên phải", "không (?:{adv} )*(?:nhấc|cử động|nhúc nhích|giơ|cầm|nâng|điều khiển)|nhấc không|giơ không|liệt|tê dại|yếu hẳn|buông thõng|rơi (?:ly|chén|đũa|cốc)|xụi", "méo|nói|miệng|ngọng|đớ|một bên|bỗng|tự nhiên|tự dưng|nửa"],
  ["stroke", "nói (?:{adv} )*(?:không ra chữ|không ra lời|ngọng|líu|đớ|ú ớ|lắp|méo|không rõ|không tròn)|lưỡi (?:{adv} )*(?:cứng|đớ|líu|rụt)|đột quỷ|tai biến|trúng gió (?:{adv} )*méo"],
  ["seizure", "gồng|gồng cứng|cứng đờ|cứng ngắc|co rút|co quắp|trợn ngược|trợn trắng", "giật|rung|run|bần bật|bọt|kinh|sùi|đùng đùng|người"],
  ["seizure", "bọt", "miệng|mép|xà bông", "run|giật|rung|kinh|co|trợn|cứng"],
  ["seizure", "kinh phong|làm kinh|lên kinh|động kinh|phong giật|sùi bọt|cắn (?:{adv} |cả |vào |trúng )*lưỡi|run bần bật|rung bần bật|co giật|(?:bé|con|cháu|đứa nhỏ|thằng nhỏ|con bé|thằng bé|nó|nhỏ) (?:{adv} |bị |lên |đang |cơn )*giật(?! (?:mình|túi|dây|đồ|điện))"],
  ["burn", "nước sôi|nước nóng|trà|trà nóng|cà phê|lẩu|phở|mì|nước lèo|dầu|dầu chiên|canh|cháo|bô|bô xe|ống pô|pô xe|bàn ủi|bàn là|lửa|cồn|bếp|nồi|chảo|hơi nước|than|pháo|axit|nóng quá|xăng", "bỏng|phỏng|rộp|phồng|đỏ rực|lột da|tróc da|bong da|cháy xém|xém|bắn|tạt|đổ (?:{adv} |lên |vào |xuống |trúng )*(?:người|tay|chân|mặt|lưng|đầu)|khóc thét|đỏ au|lên (?:người|mình|tay|chân|mặt|lưng|đầu|ngực|bụng)"],
  ["chest-pain", "ngực|lồng ngực|ức|tim", "tảng đá|thắt|bóp|nhói|nặng|đau|ran|buốt|tức|xoắn|co thắt|nghẹn|nhăn nhó|vã mồ hôi|mồ hôi vã|mồ hôi|lan"],
  ["chest-pain", "ôm (?:{adv} |lấy )*ngực|đau thắt|đặt stent|nhồi máu|đau tim|lên cơn tim"],
  ["breathing-trouble", "(?:lấy|hít|rướn) (?:{adv} |vào |được |từng |hơi |khí )*không (?:{adv} )*(?:được|nổi|vào|ra|kịp)|không (?:{adv} )*(?:lấy|hít) (?:{adv} )*(?:hơi|khí|nổi)|rút lõm|co lõm|thiếu không khí|thiếu dưỡng khí"],
  ["breathing-trouble", "thuốc xịt|ống xịt|bình xịt|suyễn|hen|phổi", "hết|cơn|lên|thở|rít|khò khè|khó|nặng|không đỡ|hơi"],
  ["allergy", "tôm|cua|ghẹ|mực|cá|hải sản|đậu phộng|lạc|hạt điều|trứng|sữa|kháng sinh|thuốc|ong|kiến|sứa|xoài|nhộng|chích|tiêm|đốt", "sưng|ngứa|nổi|mẩn|mề đay|mề đai|phù|híp|tròn vo|đỏ khắp|đỏ người|nổi cục|sẩn|phát ban"],
  ["allergy", "mề đay|mề đai|phản vệ|dị ứng|phù mặt|sưng vù mặt|sưng (?:{adv} )*như (?:{adv} )*(?:bánh bao|trái chuối|cái mâm)"],
  ["drowning", "biển|sông|hồ|ao|hồ bơi|bể bơi|ghe|xuồng|thuyền|đò|sóng|kênh|rạch|mương|chậu nước|chum|thùng nước|giếng|suối|con nước|lũ|phà|nước", "cuốn|lật|chìm|vớt|kéo (?:{adv} )*(?:vào|lên)|lôi (?:{adv} )*(?:vào|lên|ra)|uống nước|sặc nước|úp mặt|bụng (?:{adv} )*(?:căng|đầy) nước|ngụp|hụp|chới với|trôi|đuối|tím rịm|dưới nước"],
  ["electricity", "ổ điện|dây điện|dây cao thế|cao thế|điện|ổ cắm|phích cắm|tủ lạnh|máy giặt|nồi cơm|bình nóng lạnh|quạt|máy bơm|cột điện|bóng đèn|tua vít|công tơ|máy hàn", "giật|hút|phóng|bắn (?:{adv} )*(?:ra|văng)|văng|tóe lửa|toé lửa|tê rần|tê tay|dính|chạm|sờ|rờ|đụng|chọc|cháy đen"],
  ["traffic", "xe|xe máy|ô tô|xe hơi|xe tải|công te nơ|công ten nơ|container|xe khách|xe buýt|xe ba gác|xe đạp|xe điện|xe ben|xe bồn|taxi|tàu|xe ôm", "húc|tông|đụng|đâm|quẹt|quệt|cán|lật|va|văng|hất|cuốn|ủi|lao|mất lái|mất thắng|đè|kẹp|tung|móp|bẹp dúm|lọt gầm|gầm xe|ngã"],
  ["fall", "cầu thang|bậc|bậc thang|mái|mái nhà|cây|giường|ghế|thang|ban công|hố|hố ga|cống|giàn giáo|lan can|gác|tầng|lầu|võng|vách|dốc|nhà tắm|sàn|nóc|gốc|ngựa", "rơi|rớt|ngã|lăn|lọt|hụt chân|trượt|tuột|sẩy chân|trật chân|bước hụt|lộn|nhào|chúi"],
  ["fall", "hụt chân|sẩy chân|trượt chân|trượt té|bước hụt|vấp té|té lầu|té ngửa|lọt hố|lọt xuống"],
  ["injury", "cưa|dao|kính|miểng|sắt|cửa|máy cắt|máy cưa|búa|rựa|liềm|cuốc|lưỡi lam|chai|đinh|trâu|bò|chó|ngựa|heo|súng|gạch|gậy|kéo", "xẻ|cứa|cắt|rạch|rách|đâm|chém|đứt|húc|đá|cắn|kẹp|đập|đè|trúng|dập|phập|lủng|xuyên|cào|xén"],
  ["injury", "tay|chân|giò|cẳng|cổ tay|cổ chân|mắt cá|vai|xương|đùi|ngón|ngón tay|sườn|hông|bắp chân|ống quyển|bàn tay|mũi|bả vai", "gãy|trật|trẹo|quẹo|cong queo|lòi|bể|nứt|dập|nát|sưng to|biến dạng|đứt|rách|lìa|kêu rắc|kêu cái rắc|cái rắc"],
  ["injury", "u (?:một |1 )?cục|u đầu|sưng cục|bể (?:đầu|trốc|trán|sọ)|lỗ đầu|vỡ đầu|rách (?:đầu|trán|da|bắp|thịt)|bị (?:đánh|đập|chém|đâm|bắn)|vết cắt|vết chém|toác"],
  ["poison", "nấm|cóc|trứng cóc|cá nóc|rượu|rượu dỏm|cồn|thuốc|thuốc chuột|thuốc sâu|lá ngón|măng|sắn|khoai mì|than|khí than|nước tẩy|xà phòng|nước rửa|dầu hỏa|pin|ma túy|thuốc lắc|thạch tín|hóa chất", "uống|ăn|nuốt|đốt|hít|phun|liếm|nhầm|trúng|quá liều|cả vỉ|cả chai|cả hộp|nguyên|nhức đầu|mắt mờ|đau quặn|tím|ói|nôn|phòng kín"],
  ["poison", "ngộ độc|trúng độc|trúng thực|quá liều|sốc thuốc|sốc ma túy|rắn (?:{adv} )*cắn|bò cạp|rết cắn"],
  ["low-sugar", "đường huyết|tiểu đường|bệnh đường|insulin|đường quyết|hạ đường|tụt đường|máy (?:đo|bấm|thử)", "hạ|tụt|thấp|bỏ cơm|bỏ ăn|không ăn|chưa ăn|nhịn|run|cầm cập|vã mồ hôi|nước ngọt|kẹo|xuống|lả"],
  ["heat", "nắng|nóng|trưa|trời nóng|nắng gắt|xe hơi|ngoài đồng|phơi lúa|trong xe|ngoài nắng|dưới nắng|nóng quá", "say|xỉu|loạng choạng|lăn đùng|hầm hập|nói sảng|nóng như|nóng ran|nóng hừng hực|không đổ mồ hôi|lả|bỏ quên|cả ngày|từ sáng|choáng|đi không vững|đỏ gay"],
];

export const VI_ILL: readonly Cue[] = [
  ["unwell", "bụng|đầu|lưng|thận|bao tử|dạ dày|ruột|cả người|khắp người|mình mẩy|hông|răng|tai", "đau|nhức|quặn|sỏi|quằn quại|lăn lộn|bò lê|ê ẩm|mỏi|buốt|căng cứng"],
  ["unwell", "sốt|tiêu chảy|đi cầu|đi ngoài|chóng mặt|quay mòng mòng|hoa mắt|buồn nôn|mệt lả|mệt lử|kiệt sức|bỏ ăn|ớn lạnh|rét run|cúm|huyết áp|khó chịu|ốm|sỏi thận|ruột thừa"],
];
