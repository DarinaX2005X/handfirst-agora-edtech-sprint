/** Every figure is one file of its own in public/game/figures. The page asks for them before its scripts are there. */
export const FIGURES = ["me", "bun", "man", "man-bare", "elder", "granny", "cook", "mechanic", "student", "rider", "bob", "kid"] as const;
export type FigureName = (typeof FIGURES)[number];
