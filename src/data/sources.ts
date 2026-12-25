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
  "gov-vietnam": {
    title: "Vietnam",
    by: "UK Government, getting help abroad",
    date: null,
    url: "https://www.gov.uk/foreign-travel-advice/vietnam/getting-help",
  },
  "gov-india": {
    title: "India",
    by: "UK Government, getting help abroad",
    date: null,
    url: "https://www.gov.uk/foreign-travel-advice/india/getting-help",
  },
  "gov-china": {
    title: "China",
    by: "UK Government, getting help abroad",
    date: null,
    url: "https://www.gov.uk/foreign-travel-advice/china/getting-help",
  },
  "gov-usa": {
    title: "the United States",
    by: "UK Government, getting help abroad",
    date: null,
    url: "https://www.gov.uk/foreign-travel-advice/usa/getting-help",
  },
  "gov-indonesia": {
    title: "Indonesia",
    by: "UK Government, getting help abroad",
    date: null,
    url: "https://www.gov.uk/foreign-travel-advice/indonesia/getting-help",
  },
  "gov-pakistan": {
    title: "Pakistan",
    by: "UK Government, getting help abroad",
    date: null,
    url: "https://www.gov.uk/foreign-travel-advice/pakistan/getting-help",
  },
  "gov-nigeria": {
    title: "Nigeria",
    by: "UK Government, getting help abroad",
    date: null,
    url: "https://www.gov.uk/foreign-travel-advice/nigeria/getting-help",
  },
  "gov-brazil": {
    title: "Brazil",
    by: "UK Government, getting help abroad",
    date: null,
    url: "https://www.gov.uk/foreign-travel-advice/brazil/getting-help",
  },
  "gov-bangladesh": {
    title: "Bangladesh",
    by: "UK Government, getting help abroad",
    date: null,
    url: "https://www.gov.uk/foreign-travel-advice/bangladesh/getting-help",
  },
  "gov-russia": {
    title: "Russia",
    by: "UK Government, getting help abroad",
    date: null,
    url: "https://www.gov.uk/foreign-travel-advice/russia/getting-help",
  },
  "gov-mexico": {
    title: "Mexico",
    by: "UK Government, getting help abroad",
    date: null,
    url: "https://www.gov.uk/foreign-travel-advice/mexico/getting-help",
  },
} as const;

export type SourceId = keyof typeof SOURCES;

/** What a sentence on the page rests on. The key names the text in src/words. */
export const CLAIMS = {
  "inside.line": ["rcuk-bls", "brc-not-breathing"],
  "inside.back": ["rcuk-bls"],
  "pace.goal": ["rcuk-bls", "sja-cpr"],
  "call.speaker": ["rcuk-bls"],
  "call.facts": ["nhs-call", "rcuk-bls"],
  "again.line": ["rcuk-education"],
} as const satisfies Record<string, SourceId[]>;
