/** Small numbers in words, for text the player reads. */
export const inWords = (n: number) => ["none", "one", "two", "three", "four", "five", "six"][n] ?? String(n);

/** "a text model", "an image model". */
export const modelOf = (modality: string) => `${/^[aeiou]/.test(modality) ? "an" : "a"} ${modality} model`;

export const money = (k: number) => {
  const sign = k < 0 ? "−" : "";
  const n = Math.abs(k);
  return n >= 999.5 ? `${sign}$${(n / 1000).toFixed(2)}M` : `${sign}$${Math.round(n)}k`;
};
export const quarterName = (q: number) => `Q${((q - 1) % 4) + 1} ${2017 + Math.floor((q - 1) / 4)}`;
