/** Where the medical facts come from. Every step on the screen names one of these. */
export const SOURCES = {
  "rcuk-bls": {
    title: "Adult basic life support guidelines 2025",
    by: "Resuscitation Council UK",
    date: "2025-10-27",
    url: "https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-basic-life-support-guidelines",
  },
  "rcuk-first-aid": {
    title: "First aid guidelines 2025",
    by: "Resuscitation Council UK",
    date: "2025-10-27",
    url: "https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/first-aid-guidelines",
  },
  "rcuk-children": {
    title: "Paediatric basic life support guidelines 2025",
    by: "Resuscitation Council UK",
    date: "2025-10-27",
    url: "https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/paediatric-basic-life-support-guidelines",
  },
  "rcuk-education": {
    title: "Education guidelines 2025",
    by: "Resuscitation Council UK",
    date: "2025-10-27",
    url: "https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/education-guidelines",
  },
  "sja-cpr": {
    title: "How to do CPR",
    by: "St John Ambulance",
    date: "2026-09-18",
    url: "https://www.sja.org.uk/first-aid-advice/cpr/",
  },
  "brc-not-breathing": {
    title: "Unresponsive and not breathing",
    by: "British Red Cross",
    date: null,
    url: "https://www.redcross.org.uk/first-aid/learn-first-aid/unresponsive-and-not-breathing",
  },
  "brc-choking": {
    title: "Choking",
    by: "British Red Cross",
    date: null,
    url: "https://www.redcross.org.uk/first-aid/learn-first-aid/choking",
  },
  "nhs-call": {
    title: "When to call 999",
    by: "NHS",
    date: null,
    url: "https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/",
  },
  "eu-112": {
    title: "112, the EU's emergency phone number",
    by: "European Commission",
    date: null,
    url: "https://digital-strategy.ec.europa.eu/en/policies/112",
  },
  "gov-kazakhstan": {
    title: "Getting help in Kazakhstan",
    by: "UK Government travel advice",
    date: null,
    url: "https://www.gov.uk/foreign-travel-advice/kazakhstan/getting-help",
  },
  "gov-vietnam": {
    title: "Getting help in Vietnam",
    by: "UK Government travel advice",
    date: null,
    url: "https://www.gov.uk/foreign-travel-advice/vietnam/getting-help",
  },
} as const;

export type SourceId = keyof typeof SOURCES;
