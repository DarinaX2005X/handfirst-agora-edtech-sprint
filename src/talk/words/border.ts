/** Sentence borders survive as this token when the text was typed with punctuation. */
export const BREAK = "¶";
/** Stands where a question mark was. */
export const ASKED = "¿";
export const isBorder = (t: string): boolean => t === BREAK || t === ASKED;
