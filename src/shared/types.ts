// Words that every part of the app agrees on.

export type Lang = "en" | "vi";
export type Text = Readonly<Record<Lang, string>>;

export type PlaceId = "saigon" | "metro" | "road";
export type Level = "easy" | "medium" | "hard";

export type EmergencyId =
  | "choking"
  | "arrest"
  | "bleeding"
  | "burn"
  | "stroke"
  | "seizure"
  | "faint"
  | "allergy"
  | "unconscious"
  | "spine"
  | "heat"
  | "sugar";

/** What the player can do to a person or around them. */
export type ActId =
  // before touching
  | "make-safe"
  | "respond" // tap the shoulders and ask loudly
  | "open-airway"
  | "check-breathing" // look, listen and feel, held for up to ten seconds
  // heart
  | "push-chest" // one compression
  | "rescue-breath"
  | "aed-on"
  | "aed-pads"
  | "aed-clear"
  | "aed-shock"
  // airway
  | "back-blow"
  | "belly-thrust"
  | "chest-thrust"
  | "look-in-mouth"
  // blood, skin, cold and heat
  | "press-wound" // held
  | "dress-wound"
  | "cool-burn" // held
  | "cover-burn"
  | "take-off-rings"
  | "cool-body"
  | "keep-warm"
  // position
  | "roll-side"
  | "lay-down"
  | "sit-up"
  | "raise-legs"
  | "hold-head-still" // held
  | "cushion-head"
  | "clear-space"
  // finding out and helping
  | "face-test"
  | "arms-test"
  | "speech-test"
  | "time-it"
  | "use-pen"
  | "give-sugar"
  | "comfort"
  // things people try and should not
  | "give-water"
  | "put-in-mouth"
  | "hold-down"
  | "take-off-helmet"
  | "pull-out-object"
  | "paste-on-burn"
  | "ice-on-burn"
  | "blind-finger-sweep"
  | "move-person"
  | "slap-or-shake";

/** What the player can say or ask. */
export type SayId =
  | "call-ambulance"
  | "ask-for-doctor"
  | "ask-for-aed"
  | "ask-for-help"
  | "ask-what-happened"
  | "ask-patient"
  | "calm-people"
  | "clear-people"
  | "hand-over"; // telling a doctor or the crew what happened, when, and what was done

/** What the ambulance service needs to hear. */
export type FactId =
  | "place"
  | "what-happened"
  | "how-many"
  | "age"
  | "awake"
  | "breathing"
  | "bleeding"
  | "danger"
  | "phone";
