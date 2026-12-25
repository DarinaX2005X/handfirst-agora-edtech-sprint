import { say, text } from "@/learn/schema";
import type { PersonState, StateId } from "./schema";

const s = (id: StateId, name: PersonState["name"], shows: PersonState["shows"]): PersonState => ({ id, name, shows });

export const STATES: Readonly<Record<StateId, PersonState>> = {
  arrest: s(
    "arrest",
    text("Not breathing normally", "Không thở bình thường"),
    say(
      "No answer, and no breathing or only slow, noisy gasps. This counts as cardiac arrest.",
      "Gọi không trả lời, không thở hoặc chỉ thở ngáp chậm, khò khè. Coi như tim đã ngừng.",
      "rcuk-bls", "ifrc@159", "ifrc@161",
    ),
  ),
  "out-breathing": s(
    "out-breathing",
    text("Unconscious but breathing", "Bất tỉnh nhưng còn thở"),
    say(
      "No answer to voice or touch, but the breath comes evenly and without strange noises.",
      "Gọi, lay đều không trả lời, nhưng hơi thở vẫn đều và không có tiếng lạ.",
      "ifrc@152", "rcuk-fa",
    ),
  ),
  recovered: s(
    "recovered",
    text("Awake again", "Đã tỉnh lại"),
    say("The person speaks, opens the eyes and breathes normally.", "Người bệnh nói được, mở mắt và thở bình thường.", "rcuk-fa", "ifrc@162"),
  ),
  coughing: s(
    "coughing",
    text("Coughing hard", "Đang ho mạnh"),
    say("A loud cough, and the person can say a word or cry out. Some air gets through.", "Ho to, còn nói hoặc kêu được. Vẫn còn chút không khí lọt qua.", "ifrc@239", "arc-choking"),
  ),
  blocked: s(
    "blocked",
    text("No air gets through", "Đường thở bị bít kín"),
    say("Awake, but cannot speak, cough or breathe.", "Còn tỉnh nhưng không nói, không ho, không thở được.", "ifrc@239", "rcuk-fa"),
  ),
  bleeding: s(
    "bleeding",
    text("Blood pours out", "Máu chảy xối xả"),
    say("Blood flows or spurts, soaks through cloth or makes a pool.", "Máu chảy ào hoặc phun thành tia, thấm ướt vải hoặc đọng thành vũng.", "ifrc@257", "ifrc@259"),
  ),
  "bleeding-shock": s(
    "bleeding-shock",
    text("Weak from blood loss", "Kiệt sức vì mất máu"),
    say("Pale, cold, damp skin, fast breathing, confused or about to faint.", "Da tái, lạnh, ẩm, thở nhanh, lơ mơ hoặc sắp ngất.", "sja-shock", "ifrc@389"),
  ),
  "bleeding-held": s(
    "bleeding-held",
    text("The bleeding is under control", "Máu đã cầm"),
    say("No fresh blood comes through the cloth while you keep pressing.", "Trong lúc bạn vẫn ấn chặt, không còn máu mới thấm qua vải.", "ifrc@257", "rcuk-fa"),
  ),
  "burn-hot": s(
    "burn-hot",
    text("A fresh burn", "Vết bỏng mới"),
    say("Red or blistered skin that still holds the heat.", "Da đỏ hoặc phồng rộp, vẫn còn giữ nhiệt.", "ifrc@288"),
  ),
  "burn-cooling": s(
    "burn-cooling",
    text("Water runs over the burn", "Đang xối nước"),
    say("Cool water runs over the burn. Twenty minutes are not over yet.", "Nước mát đang chảy trên vết bỏng, chưa đủ hai mươi phút.", "nhs-burns"),
  ),
  "burn-cooled": s(
    "burn-cooled",
    text("The burn is cooled", "Đã làm mát xong"),
    say("Twenty minutes under cool running water are done.", "Đã đủ hai mươi phút dưới vòi nước mát.", "nhs-burns"),
  ),
  "stroke-signs": s(
    "stroke-signs",
    text("Signs of a stroke", "Dấu hiệu đột quỵ"),
    say("One side of the face droops, one arm sinks, or the words come out wrong.", "Một bên mặt bị xệ, một tay bị rơi xuống, hoặc nói đớ, nói lộn xộn.", "nhs-stroke", "ifrc@367"),
  ),
  fitting: s(
    "fitting",
    text("The body jerks", "Đang co giật"),
    say("The body is stiff or jerks, and the person does not answer.", "Người cứng lại hoặc giật liên tục, gọi không trả lời.", "ifrc@397"),
  ),
  "after-fit": s(
    "after-fit",
    text("The jerking has stopped", "Vừa hết co giật"),
    say("The body is still, the breath comes back, the person is sleepy or confused.", "Người nằm yên, thở lại được, còn lừ đừ hoặc lú lẫn.", "ifrc@397", "nhs-seizure"),
  ),
  "faint-coming": s(
    "faint-coming",
    text("About to faint", "Sắp ngất"),
    say("Pale and sweaty, dizzy, feels sick, sees badly.", "Tái mặt, vã mồ hôi, chóng mặt, buồn nôn, mắt mờ đi.", "nhs-faint", "sja-fainting"),
  ),
  fainted: s(
    "fainted",
    text("Fainted", "Ngất xỉu"),
    say("Down on the ground, breathing normally, and awake again within a minute or two.", "Nằm dưới đất, thở bình thường, tỉnh lại trong một, hai phút.", "nhs-faint", "sja-fainting"),
  ),
  reaction: s(
    "reaction",
    text("A severe allergic reaction", "Phản ứng dị ứng nặng"),
    say("Swollen lips or tongue, noisy or hard breathing, a rash, dizziness, shortly after a food, a medicine or a sting.", "Môi hoặc lưỡi sưng, thở khò khè hay khó thở, nổi mẩn, choáng váng, ngay sau khi ăn, uống thuốc hoặc bị đốt.", "nhs-anaphylaxis", "rcuk-fa"),
  ),
  "reaction-pen": s(
    "reaction-pen",
    text("The pen has been given", "Đã tiêm bút"),
    say("The adrenaline is in. Breathing should ease within minutes, and it can get worse again.", "Đã tiêm adrenaline. Thường vài phút sau sẽ dễ thở hơn, nhưng vẫn có thể nặng lại.", "nhs-anaphylaxis", "rcuk-fa"),
  ),
  "hurt-awake": s(
    "hurt-awake",
    text("Hurt and awake", "Bị thương, còn tỉnh"),
    say("After a crash or a fall: pain in neck or back, tingling, weakness, or a blow to the head.", "Sau tai nạn hoặc té ngã: đau cổ, đau lưng, tê, yếu tay chân, hoặc bị đập đầu.", "ifrc@308", "sja-spine"),
  ),
  "hurt-out": s(
    "hurt-out",
    text("Hurt and unconscious", "Bị thương, bất tỉnh"),
    say("After a crash or a fall: no answer, but normal breathing.", "Sau tai nạn hoặc té ngã: gọi không trả lời nhưng vẫn thở bình thường.", "rcuk-fa", "ifrc@308"),
  ),
  "heat-tired": s(
    "heat-tired",
    text("Worn out by heat", "Kiệt sức vì nóng"),
    say("Sweating, tired, dizzy, headache or cramps, but thinking clearly.", "Đổ mồ hôi, mệt, chóng mặt, nhức đầu hoặc chuột rút, nhưng đầu óc còn tỉnh táo.", "nhs-heat"),
  ),
  "heat-stroke": s(
    "heat-stroke",
    text("Heat stroke", "Sốc nhiệt"),
    say("Very hot and confused, talking strangely, jerking or not answering.", "Người rất nóng và lú lẫn, nói lảm nhảm, co giật hoặc gọi không trả lời.", "rcuk-fa", "nhs-heat"),
  ),
  "sugar-awake": s(
    "sugar-awake",
    text("Low sugar, awake", "Hạ đường huyết, còn tỉnh"),
    say("Shaky, sweaty, pale, irritable or strange, but able to swallow.", "Run tay, vã mồ hôi, tái, cáu gắt hoặc khác lạ, nhưng còn nuốt được.", "nhs-hypo", "rcuk-fa"),
  ),
  "sugar-out": s(
    "sugar-out",
    text("Low sugar, not awake", "Hạ đường huyết, không tỉnh"),
    say("Too drowsy to swallow, or no answer at all.", "Lơ mơ quá không nuốt được, hoặc gọi không trả lời.", "rcuk-fa", "nhs-hypo"),
  ),
};
