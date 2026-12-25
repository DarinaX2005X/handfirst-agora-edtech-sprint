/** The skeleton shared by the script that builds the figures and the code that poses them. */

const FINGERS = ["index", "middle", "ring", "little"] as const;

const side = (s: "L" | "R") => [
  `clavicle${s}`,
  `upper${s}`,
  `lower${s}`,
  `twist${s}`,
  `hand${s}`,
  `thumb1${s}`,
  `thumb2${s}`,
  ...FINGERS.flatMap((f) => [`${f}1${s}`, `${f}2${s}`]),
];

export const BONES = [
  "hips",
  "spine",
  "chest",
  "neck",
  "head",
  ...side("L"),
  ...side("R"),
  "thighL",
  "shinL",
  "footL",
  "thighR",
  "shinR",
  "footR",
] as string[];

export const bone = (name: string) => {
  const i = BONES.indexOf(name);
  if (i < 0) throw new Error(`No bone called ${name}`);
  return i;
};

export const PARENTS: number[] = BONES.map((name) => {
  const s = name.slice(-1);
  const parent: Record<string, string> = {
    spine: "hips",
    chest: "spine",
    neck: "chest",
    head: "neck",
    [`clavicle${s}`]: "chest",
    [`upper${s}`]: `clavicle${s}`,
    [`lower${s}`]: `upper${s}`,
    [`twist${s}`]: `lower${s}`,
    [`hand${s}`]: `lower${s}`,
    [`thumb1${s}`]: `hand${s}`,
    [`thumb2${s}`]: `thumb1${s}`,
    [`thigh${s}`]: "hips",
    [`shin${s}`]: `thigh${s}`,
    [`foot${s}`]: `shin${s}`,
  };
  for (const f of FINGERS) {
    parent[`${f}1${s}`] = `hand${s}`;
    parent[`${f}2${s}`] = `${f}1${s}`;
  }
  return parent[name] ? BONES.indexOf(parent[name]) : -1;
});

/** What a patch of surface is made of. The colour of each is chosen when a figure is placed. */
export const MATERIALS = [
  "skin",
  "top",
  "trousers",
  "hair",
  "shoe",
  "sole",
  "eye",
  "iris",
  "lips",
  "mouth",
  "trim",
] as const;
export type Material = (typeof MATERIALS)[number];
