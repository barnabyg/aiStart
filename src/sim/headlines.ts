import { CONFIG as C } from "./config.ts";
import type { EarlyTechniqueId, Modality } from "./config.ts";
import type { Rng } from "./rng.ts";
import { compute, quarterName } from "./words.ts";

export const RIVALS = ["Borealis Research", "Kestrel Labs", "Mirrorlake", "Old Harbour AI", "Tessellate"];

/**
 * Flavour for the rival frontier moving. These must never hint at the hidden truths:
 * no architecture names, no remarks about which market is growing. With `LATER_LINES` there are
 * enough for ten years, so that none has to be used twice.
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
  "{r} overtakes everyone. Its founder calls it 'a quiet day at the office' in eleven posts.",
  "{r} announces a new best model, then announces that the announcement was early.",
  "{r} tops the rankings and thanks its electricity supplier by name.",
  "{r} has the best model again. Its waiting list has a waiting list.",
  "{r} sets a record on a test it helped to write.",
  "{r} pulls ahead. Its press release was plainly not written by a person.",
  "{r} beats the old best score, which it had called unbeatable in spring.",
  "{r} unveils its strongest model yet. The demo works on the third try.",
  "{r} takes first place and hires a chief philosopher.",
  "{r} edges past the field. Its rivals call the margin 'a rounding error', at length.",
  "{r} breaks its own record and names the new model after a cheese.",
  "{r} posts a chart that goes up and to the right. The axes have no labels.",
  "{r} leads the benchmark. The benchmark's authors ask everyone to stop emailing.",
  "{r} ships a better model. The version number goes up by 0.01.",
  "{r} claims an unlikely score. The footnote is longer than the paper.",
  "{r} raises the bar. A senator asks whether it can be lowered.",
  "{r} improves its best score while its own status page is down.",
  "{r} reclaims the top spot and buys the whole team matching jackets.",
  "{r} moves ahead with a model that took a month to train and a year to name.",
  "{r} tops every ranking except the one it doesn't mention.",
  "{r} publishes a new record under the title 'Some Preliminary Notes'.",
  "{r} beats the state of the art. Its founder steps away to 'think about lighthouses'.",
];

/** What the news falls back on once all of those have been told. Kept apart, as mixing these in would change what old seeds say. */
const LATER_LINES = [
  "{r} breaks the record again. The newspaper has moved it to page nine, beside the crossword.",
  "{r} tops the benchmark, which is now mostly questions written by last year's winner.",
  "{r} announces a better model at an event so large that it has its own weather.",
  "{r} takes the lead and says it's 'only just getting started', as it has every year.",
  "{r} improves on the best score. The model accepts the award in person.",
  "{r} is back in front. Its founder has bought a lighthouse.",
  "{r} sets a new record. Its chief philosopher asks what a record is, and is given a team.",
  "{r} pulls ahead by a point. The slide announcing it has nineteen logos.",
];

const used = (line: string, before: readonly string[]) => RIVALS.some((r) => before.includes(line.replace("{r}", r)));

/** The quarter's news, told in a way that none of the earlier headlines has been. */
export function headlineFor(quarter: number, rng: Rng, before: readonly string[] = []): string {
  if (quarter === 1) return "Rival labs are small, underfunded and already ahead of you.";
  const fresh = [LINES, LATER_LINES].map((lines) => lines.filter((line) => !used(line, before))).find((lines) => lines.length);
  return rng.pick(fresh ?? LINES).replace("{r}", rng.pick(RIVALS));
}

/**
 * What the news says when rivals adopt a technique. Each names it and says that everyone has it,
 * but never how strong it is or what they might pick up next.
 */
const ADOPTIONS: Record<EarlyTechniqueId, string> = {
  feedback: "Rival labs are all learning from feedback. Strangers are paid to say 'good answer'.",
  context: "Every rival lab now offers longer context. The announcements are longer too.",
  reasoning: "Rival labs all add reasoning effort. Their models now say 'hmm' first.",
  tools: "Tool use spreads to every rival lab. One model has already booked a meeting.",
  serving: "Efficient serving reaches every rival lab. Nobody will say who left the paper on the printer.",
  training: "Rival labs all take up efficient training. Each says it had the idea first, in the shower.",
};

export const adoptionHeadline = (technique: EarlyTechniqueId) => ADOPTIONS[technique];

/** What the news says when a modality opens. Text was there from the start. It says nothing of which architecture suits it. */
const OPENINGS: Record<Exclude<Modality, "text">, string> = {
  image: "Models can now make pictures, and rival labs have all begun. Nobody's can draw a hand.",
  audio: "Models can now talk, and rival labs have all begun. Theirs pause for breath, which they don't need.",
  video: "Models can now make films, and rival labs have all begun. In every one of them, somebody walks through a door that isn't there.",
};

/** What it says when shared foundations can first be researched. */
export const SHARED_OPENS = "Researchers think shared foundations could let one model's reading help another to draw. Nobody has shown it yet, but the slides are lovely.";

/** What it says when agents can first be sold. */
export const AGENTS_ARRIVE = "Models can now do whole jobs by themselves, and rival labs all sell agents. One was asked to tidy a calendar, and has cancelled Tuesday.";

export const openingHeadline = (modality: Exclude<Modality, "text">) => OPENINGS[modality];

/** What the news says when compute runs short, and when there's enough again. Neither uses any dice. */
export const SHORTAGE_STARTS = "There isn't enough compute to go round, and its price has doubled. Somebody is selling graphics cards out of a van.";
export const SHORTAGE_ENDS = "The compute shortage is over, and prices have halved. The van now sells ice cream.";

/** What the news says a year before compute is limited, for anyone with a big run or a cluster in mind. It uses no dice either. */
export const limitHeadline = () => `The world is running out of compute. From ${quarterName(C.usageFrom)} you can rent ${compute(C.rentLimit)} a quarter at most, for runs and customers together, and customers will use more every quarter. The chip makers suggest queueing now.`;
