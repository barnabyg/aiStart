/** Small numbers in words, for text the player reads. */
export const inWords = (n: number) => ["none", "one", "two", "three", "four", "five"][n] ?? String(n);
