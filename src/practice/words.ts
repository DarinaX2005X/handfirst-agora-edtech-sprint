import type { AnswerCode, FailureCode, FindingId, HintCode, NotMeasured, PracticeId, QuestionCode, ReadingId, StepCode, ThingCode, TroubleCode, Unit } from "./types";

/**
 * Plain English for every code of the interface. A screen may use its own words and other
 * languages: the codes stay the same.
 */
export const say = {
  practice: {
    compressions: "Chest compressions, adult",
    "child-compressions": "Chest compressions, child",
    "baby-compressions": "Chest compressions, baby",
    "defibrillator-round": "A full round with a defibrillator",
    "wound-pressure": "Pressure on a heavy bleeding",
    "back-blows": "Back blows",
    "abdominal-thrusts": "Abdominal thrusts",
  } satisfies Record<PracticeId, string>,

  thing: {
    cushion: "A firm cushion",
    "small-cushion": "A small cushion or a rolled towel",
    towel: "A towel, folded thick",
    "two-sheets": "Two sheets of paper, folded in half",
    phone: "Your phone",
    floor: "Room to kneel on the floor",
    chair: "A chair with a back",
  } satisfies Record<ThingCode, string>,

  trouble: {
    "no-picture": "The camera picture has stopped. One moment, I am starting it again.",
    busy: "This device is too busy to follow your hands. Close other programs and tabs.",
    nobody: "I can't see you yet. Your face, shoulders and hands should all be in the picture.",
    "too-dark": "It is too dark here. Turn on a light in front of you.",
    "too-far": "Come a little closer.",
    "arms-hidden": "Show me your shoulders, elbows and hands together.",
    "hands-hidden": "I can't see your hands. Move the camera back until they are in the picture.",
    "camera-moves": "The picture is moving. Put the camera on something firm.",
    "phone-moved": "The phone has slipped. Put it back under the cushion.",
    "phone-too-quiet": "I can't feel your hands yet. Press in the middle, right above the phone.",
  } satisfies Record<TroubleCode, string>,

  failure: {
    "camera-refused": "The browser has kept the camera closed. Allow it in the address bar and try again.",
    "camera-missing": "No camera was found on this device. You can use your phone under the cushion instead.",
    "camera-busy": "Another program is using the camera. Close it and try again.",
    "motion-refused": "The phone has not allowed the motion sensor. Allow it and try again.",
    "motion-missing": "This device has no motion sensor. Open this page on a phone.",
    "needs-https": "The browser gives the camera only to a secure address that starts with https.",
    "not-loaded": "The part that sees your hands has not arrived. Check the connection and try again.",
    "too-slow": "This device is too slow to follow your hands. Try the phone under the cushion.",
    broken: "Something went wrong while looking at the picture. Try again.",
  } satisfies Record<FailureCode, string>,

  hint: {
    faster: "Faster",
    slower: "A little slower",
    "good-rhythm": "Good rhythm, keep it",
    "go-on": "Go on, don't stop",
    "straighten-arms": "Straighten your arms",
    "whole-body": "Press with your whole body, not only with your arms",
    "swing-more": "Swing from the shoulder",
    "cushion-beside": "Stand the cushion beside you, not in front of you",
    "press-again": "Press again",
    "both-hands": "Use both hands",
    "keep-holding": "Keep holding",
    "stand-clear": "Hands off, nobody touches",
    "machine-looks": "The machine is looking at the heart. Stay away",
    "shock-given": "Shock given. Push again now",
    "start-again": "Start compressions again now",
  } satisfies Record<HintCode, string>,

  step: {
    compress: "Push hard and fast in the middle",
    touch: "Stand the cushion beside you and lay your hand on the middle of it",
    fist: "Hold the cushion to your belly, make a fist on it and put your other hand over the fist",
    "pad-one": "First pad: below the right collarbone",
    "pad-two": "Second pad: on the left side, under the armpit",
    clear: "Take your hands off",
    shock: "Press the shock button",
    hold: "Press and do not let go",
    blows: "Five blows between the shoulder blades",
    thrusts: "Pull, inwards and upwards",
  } satisfies Record<StepCode, string>,

  reading: {
    count: "Count",
    rate: "Rate",
    pause: "Pause",
    arms: "Elbows",
    swing: "Swing",
    held: "Held",
    left: "To go",
    turn: "Now",
  } satisfies Record<ReadingId, string>,

  finding: {
    count: "Counted",
    rate: "Rate",
    "in-rhythm": "Time in the right rhythm",
    "longest-pause": "Longest pause",
    "straight-arms": "Straight arms",
    hands: "Hands on the chest",
    swung: "Blows with a real swing",
    "held-time": "Hands stayed on the place",
    lifted: "Times the hands left it",
    "pad-places": "Pads in the right places",
    "time-to-shock": "From the last compression to the shock",
    "hands-off": "Hands on the chest before the shock",
    restart: "Back to compressions after the shock",
  } satisfies Record<FindingId, string>,

  notMeasured: {
    depth: "How deep you pressed",
    force: "How hard you pressed",
    release: "Whether the chest came all the way back up",
    "place-on-chest": "Whether your hands would be in the right place on a chest",
    breaths: "Rescue breaths",
    "place-on-back": "Whether you would hit the right place on a back",
    "place-on-belly": "Whether your fist would be in the right place on a belly",
    arms: "Whether your arms were straight",
    "hand-part": "Which part of your hand touched first",
    bleeding: "Whether the bleeding would stop",
    "real-person": "How it feels on a real person",
  } satisfies Record<NotMeasured, string>,

  ask: {
    "pulled-up": "Did every pull go inwards and upwards, short and sharp?",
    "swung-through": "Did every blow swing from the shoulder and land in the middle?",
    leaned: "The camera can't see how hard you press. Did you lean on it with your weight the whole time?",
  } satisfies Record<QuestionCode, string>,

  answer: {
    yes: "Yes",
    partly: "Not every time",
    no: "No",
  } satisfies Record<AnswerCode, string>,

  unit: {
    "per-minute": "a minute",
    times: "",
    seconds: "s",
    share: "%",
    degrees: "°",
    "metres-per-second": "m/s",
  } satisfies Record<Unit, string>,
};
