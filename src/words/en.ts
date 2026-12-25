/** Every text of the site in one place, so that it can be translated as a whole. */
export const en = {
  name: "Handfirst",
  tagline: "First aid you learn with your own hands",
  nav: {
    label: "Main",
    skills: "Skills",
    learn: "How you learn",
    call: "Emergency call",
    game: "The game",
    sources: "Sources",
    start: "Start",
    menu: "Menu",
    close: "Close",
  },
  hero: {
    line: "First aid you learn with your own hands. You understand a skill in about five minutes, then practise it at home on a cushion while your camera or your phone counts every push.",
    start: "Start with the heart",
    all: "See all skills",
    push: "Push",
    example: "Example",
    scene: "A man lies on the ground. A woman kneels beside him and pushes on the middle of his chest with straight arms.",
  },
  pace: {
    unit: "a minute",
    below: "Push faster",
    inside: "Right speed",
    above: "A little slower",
    none: "Keep pushing",
  },
} as const;

export type Words = typeof en;
