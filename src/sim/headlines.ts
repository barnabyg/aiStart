import type { TechniqueId } from "./config.ts";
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

/**
 * What the news says when rivals adopt a technique. Each names it and says that everyone has it,
 * but never how strong it is or what they might pick up next.
 */
const ADOPTIONS: Record<TechniqueId, string> = {
  feedback: "Rival labs are all learning from feedback. Strangers are paid to say 'good answer'.",
  context: "Every rival lab now offers longer context. The announcements are longer too.",
  reasoning: "Rival labs all add reasoning effort. Their models now say 'hmm' first.",
  tools: "Tool use spreads to every rival lab. One model has already booked a meeting.",
  serving: "Efficient serving reaches every rival lab. Nobody will say who left the paper on the printer.",
};

export const adoptionHeadline = (technique: TechniqueId) => ADOPTIONS[technique];
