import type { SourceId } from "@/data/sources";
import type { LineId } from ".";

/**
 * Most first aid is written for adults. These are the sources that speak of somebody else: they name babies,
 * children or pregnant women, or say that they hold for every age. A source stands here only when its own
 * page says so. The walks (`../walks.test.ts`) let nobody hear an instruction without one of them.
 */
export const SPEAKS_OF = {
  /** Under one year. */
  baby: [
    "rcuk-children", "sja-baby-cpr", "sja-baby-check", "sja-baby-choking", "sja-baby-recovery", "brc-baby-breathing", "brc-baby-not-breathing",
    "brc-children-bleeding", "brc-children-burns", "brc-children-poisoning", "brc-children-bones", "brc-children-seizure", "brc-children-allergy",
    "anzcor-airway", "anzcor-bleeding", "anzcor-burns", "anzcor-spine", "anzcor-shock", "anzcor-allergy", "anzcor-heat", "anzcor-poisoning",
    "ascia-allergy", "nhs-febrile", "nhs-bronchiolitis", "arc-child-tourniquet", "nice-children-low-sugar", "nhi-trung-uong",
    // Not for the first hours of life, that is what rcuk-newborn is for.
    "anzcor-cold", "rcuk-newborn", "anzcor-drowning",
  ],
  /** From one year on. */
  child: [
    "rcuk-children", "sja-child-cpr", "sja-child-choking", "brc-child-not-breathing",
    "brc-children-bleeding", "brc-children-burns", "brc-children-poisoning", "brc-children-bones", "brc-children-seizure", "brc-children-asthma", "brc-children-allergy",
    "anzcor-airway", "anzcor-bleeding", "anzcor-burns", "anzcor-spine", "anzcor-shock", "anzcor-stroke", "anzcor-asthma", "anzcor-allergy", "anzcor-low-sugar", "anzcor-heat", "anzcor-poisoning",
    "ascia-allergy", "nhs-febrile", "arc-child-tourniquet", "nice-children-low-sugar", "anzcor-cold", "anzcor-drowning",
  ],
  pregnant: ["rcuk-special", "rcuk-questions", "who-first-aid", "ifrc-first-aid", "medline-choking", "korea-bls", "arc-choking", "nhs-allergy", "ascia-allergy", "nhs-aspirin-pregnancy", "nice-pregnancy-diabetes"],
} as const satisfies Record<string, readonly SourceId[]>;

/**
 * What a pregnancy changes: how somebody lies, where one presses, and what is swallowed. The other lines hold
 * for a pregnant woman as for every adult.
 */
export const PREGNANCY_MATTERS = /^(side\.(1|pregnant)$|blood\.lie|allergy\.2|chest\.2|choke\.pull|sugar\.|heart\.pregnant$|birth\.(1|head|blood)$|may\.drink\.yes$)/;

/** They are about the work of the helper, or they only ask. No age changes them. */
// Pushing keeps the blood going at every age: RCUK, questions about basic life support, says it of children and adults alike.
export const FOR_EVERYBODY: LineId[] = ["heart.count", "heart.tired", "heart.cannot", "heart.stop", "heart.no-change", "speaker"];
