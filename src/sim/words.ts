import { CONFIG as C } from "./config.ts";

/** Small numbers in words, for text the player reads. */
export const inWords = (n: number) => ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] ?? String(n);

/** "a text model", "an image model". */
export const modelOf = (modality: string) => `${/^[aeiou]/.test(modality) ? "an" : "a"} ${modality} model`;

/** Joins names with commas, and the last with a word instead. */
const joined = (names: string[], word: string) => names.join(", ").replace(/, ([^,]*)$/, ` ${word} $1`);
/** "API", "API and Chat", "API, Chat and GUI coding". */
export const listed = (names: string[]) => joined(names, "and");
/** The same for a choice: "a run, raising or a gig". */
export const either = (options: string[]) => joined(options, "or");

export const money = (k: number) => {
  const sign = k < 0 ? "−" : "";
  const n = Math.abs(k);
  return n >= 999.5 ? `${sign}$${(n / 1000).toFixed(2)}M` : `${sign}$${Math.round(n)}k`;
};
/** A size, which is an amount of compute. It's counted in what a thousand dollars rented in Q1 2017, so it reads like money without the sign. */
export const compute = (size: number) => money(size).replace("$", "");
/** The year a quarter falls in. */
export const yearOf = (q: number) => 2017 + Math.floor((q - 1) / 4);
export const quarterName = (q: number) => `Q${((q - 1) % 4) + 1} ${yearOf(q)}`;

/** The year the game ends in, and how many it lasts. Any text that names either takes it from here. */
export const lastYear = () => yearOf(C.quarters);
export const yearsLong = () => lastYear() - yearOf(1) + 1;
