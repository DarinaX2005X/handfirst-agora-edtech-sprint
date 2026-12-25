// Scenes to run the body against: one for every emergency, the ways two of them run
// into each other, and two people hurt at once. The simulator will build its own from
// the same shapes; these are here for the tests and for the curves on the page.

import { people } from "./person";
import type { Scenario } from "./types";

const minutes = (m: number) => m * 60;

export const scenarios = {
  /** A man goes down on a station platform. There is a defibrillator on the wall. */
  "metro-arrest": {
    id: "metro-arrest",
    place: "metro",
    level: "easy",
    seed: 11,
    casualties: [{ person: people.saigonMan, emergencies: [{ id: "arrest", severity: 0.3, onset: 6 }] }],
    ambulanceSeconds: minutes(8),
    aedSeconds: 60,
    runSeconds: minutes(10),
  },

  /** The same, but he went down a minute before the player came down the stairs. */
  "metro-arrest-late": {
    id: "metro-arrest-late",
    place: "metro",
    level: "hard",
    seed: 12,
    casualties: [{ person: people.saigonMan, emergencies: [{ id: "arrest", severity: 0.5, onset: -60 }] }],
    ambulanceSeconds: minutes(8),
    aedSeconds: 90,
    runSeconds: minutes(10),
  },

  /** A woman at the coffee shop cannot breathe. Nothing is getting through. */
  "saigon-choking": {
    id: "saigon-choking",
    place: "saigon",
    level: "easy",
    seed: 21,
    casualties: [{ person: people.saigonWoman, emergencies: [{ id: "choking", severity: 1, onset: 4, complete: true }] }],
    ambulanceSeconds: minutes(9),
    runSeconds: minutes(10),
  },

  /** Choking that nobody frees: it ends in a heart that has run out of air. */
  "saigon-choking-hard": {
    id: "saigon-choking-hard",
    place: "saigon",
    level: "hard",
    seed: 22,
    casualties: [{ person: people.saigonWoman, emergencies: [{ id: "choking", severity: 1, onset: 3, complete: true }] }],
    ambulanceSeconds: minutes(9),
    doctorSeconds: 180,
    runSeconds: minutes(10),
  },

  /** A motorbike went down on the mountain road. The leg is bleeding hard. */
  "road-bleeding": {
    id: "road-bleeding",
    place: "road",
    level: "medium",
    seed: 31,
    casualties: [{ person: people.rider, emergencies: [{ id: "bleeding", severity: 0.8, onset: 2, site: "leg" }] }],
    ambulanceSeconds: minutes(14),
    runSeconds: minutes(10),
    danger: true,
  },

  /** Boiling water over the arm in the kitchen behind the coffee shop. */
  "saigon-burn": {
    id: "saigon-burn",
    place: "saigon",
    level: "easy",
    seed: 41,
    casualties: [
      { person: people.boy, emergencies: [{ id: "burn", severity: 0.6, onset: 2, areaPercent: 8, depth: "part" }] },
    ],
    ambulanceSeconds: minutes(9),
    runSeconds: minutes(10),
  },

  /** One side of an old woman's face has gone slack on the platform. */
  "metro-stroke": {
    id: "metro-stroke",
    place: "metro",
    level: "easy",
    seed: 51,
    casualties: [{ person: people.grandmother, emergencies: [{ id: "stroke", severity: 0.7, onset: 3, side: "left" }] }],
    ambulanceSeconds: minutes(7),
    aedSeconds: 60,
    runSeconds: minutes(10),
  },

  /** A man on the pavement, stiff and then jerking, and afterwards not breathing well. */
  "saigon-seizure": {
    id: "saigon-seizure",
    place: "saigon",
    level: "medium",
    seed: 61,
    casualties: [{ person: people.worker, emergencies: [{ id: "seizure", severity: 0.5, onset: 5 }] }],
    ambulanceSeconds: minutes(9),
    runSeconds: minutes(10),
  },

  /** The hard version: the fit stops and the breathing does not come back by itself. */
  "saigon-seizure-hard": {
    id: "saigon-seizure-hard",
    place: "saigon",
    level: "hard",
    seed: 62,
    casualties: [{ person: people.worker, emergencies: [{ id: "seizure", severity: 0.95, onset: 5 }] }],
    ambulanceSeconds: minutes(9),
    runSeconds: minutes(10),
  },

  /** A student goes down in the heat of the platform and comes round when she is flat. */
  "metro-faint": {
    id: "metro-faint",
    place: "metro",
    level: "easy",
    seed: 71,
    casualties: [{ person: people.student, emergencies: [{ id: "faint", severity: 0.5, onset: 4 }] }],
    ambulanceSeconds: minutes(7),
    aedSeconds: 60,
    runSeconds: minutes(6),
  },

  /** A reaction to the peanuts in the sauce, getting worse by the minute. */
  "saigon-allergy": {
    id: "saigon-allergy",
    place: "saigon",
    level: "medium",
    seed: 81,
    casualties: [{ person: people.student, emergencies: [{ id: "allergy", severity: 0.85, onset: 4 }] }],
    ambulanceSeconds: minutes(9),
    runSeconds: minutes(10),
  },

  /** Somebody on the platform who cannot be woken but is breathing. */
  "metro-unconscious": {
    id: "metro-unconscious",
    place: "metro",
    level: "easy",
    seed: 91,
    casualties: [{ person: people.worker, emergencies: [{ id: "unconscious", severity: 0.6, onset: 2 }] }],
    ambulanceSeconds: minutes(8),
    aedSeconds: 60,
    runSeconds: minutes(10),
  },

  /** A head and neck injury on the road, with traffic still coming. */
  "road-spine": {
    id: "road-spine",
    place: "road",
    level: "medium",
    seed: 101,
    casualties: [{ person: people.rider, emergencies: [{ id: "spine", severity: 0.7, onset: 2 }] }],
    ambulanceSeconds: minutes(14),
    runSeconds: minutes(10),
    danger: true,
  },

  /** A delivery rider who has been in the sun too long: hot, dry and confused. */
  "saigon-heat": {
    id: "saigon-heat",
    place: "saigon",
    level: "medium",
    seed: 111,
    casualties: [{ person: people.rider, emergencies: [{ id: "heat", severity: 0.8, onset: 2 }] }],
    ambulanceSeconds: minutes(9),
    runSeconds: minutes(10),
  },

  /** Low blood sugar in somebody who knows she has diabetes. */
  "saigon-sugar": {
    id: "saigon-sugar",
    place: "saigon",
    level: "easy",
    seed: 121,
    casualties: [{ person: people.grandmother, emergencies: [{ id: "sugar", severity: 0.8, onset: 2 }] }],
    ambulanceSeconds: minutes(9),
    runSeconds: minutes(10),
  },

  /** Two people down at the crash: one bleeding and awake, one not breathing well. */
  "road-two": {
    id: "road-two",
    place: "road",
    level: "hard",
    seed: 131,
    casualties: [
      { person: people.rider, emergencies: [{ id: "bleeding", severity: 0.7, onset: 1, site: "leg" }] },
      {
        person: people.saigonMan,
        emergencies: [
          { id: "spine", severity: 0.5, onset: 1 },
          { id: "unconscious", severity: 0.8, onset: 1 },
        ],
      },
    ],
    ambulanceSeconds: minutes(14),
    runSeconds: minutes(10),
    danger: true,
  },

  /** A pregnant woman faints in the heat of the coffee shop. */
  "saigon-faint-pregnant": {
    id: "saigon-faint-pregnant",
    place: "saigon",
    level: "medium",
    seed: 141,
    casualties: [{ person: people.pregnant, emergencies: [{ id: "faint", severity: 0.6, onset: 4 }] }],
    ambulanceSeconds: minutes(9),
    runSeconds: minutes(8),
  },
} as const satisfies Record<string, Scenario>;

export type ScenarioId = keyof typeof scenarios;

/** Every scene in a list, for the page that draws all the curves. */
export const scenarioList: readonly Scenario[] = Object.values(scenarios);
