import type { Rng } from "./rng.ts";

const RIVALS = ["Borealis Research", "Kestrel Labs", "Mirrorlake", "Old Harbour AI", "Tessellate"];

/**
 * Flavour for the rival frontier moving. These must never hint at the hidden truths:
 * no architecture names, no remarks about which market is growing.
 */
const LINES = [
  "{r} tops the public benchmark. Its blog post has eleven authors and one chart.",
  "{r} posts a new best score, then quietly edits the footnotes.",
  "{r} sets a record and declines to say what it cost.",
  "{r} edges ahead. A reporter calls it 'basically magic'.",
  "{r} publishes a better model, with a cartoon mascot.",
  "{r} breaks the record at 2 a.m. on a Sunday.",
  "{r} moves the frontier again. The founder posts a single rocket emoji.",
  "{r} beats last quarter's best and rents a larger office.",
  "{r} claims the top score. Two professors disagree at length.",
  "{r} improves on the state of the art by what it calls 'a vibe and a half'.",
];

export const headlineFor = (quarter: number, rng: Rng) =>
  quarter === 1
    ? "Rival labs are small, underfunded and already ahead of you."
    : rng.pick(LINES).replace("{r}", rng.pick(RIVALS));
