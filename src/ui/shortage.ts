/**
 * What the player is told about the compute shortage: the rule and its dates, so they can prepare for it,
 * but the quarter it starts only once it has.
 */
import { CONFIG as C } from "../sim/config.ts";
import { inShortage, shortageSoFar } from "../sim/game.ts";
import type { Game } from "../sim/game.ts";
import { inWords } from "../sim/words.ts";
import { percent, quarterName } from "./format.ts";

const [earliest, latest] = [quarterName(C.shortageEarliest), quarterName(C.shortageLatest)];
const willDouble = (what: string) => `shortage will double ${what} for ${inWords(C.shortageQuarters)} quarters, starting`;

/** The whole rule, for the opening letter. */
export const shortageRule = () => `a ${willDouble("the price")} between ${earliest} and ${latest}`;

/** The dates it can still start on. Once they have begun to pass, only the last of them still says anything. */
const stillToCome = (g: Game) => `${g.quarter < C.shortageEarliest ? `between ${earliest} and` : "by"} ${latest}`;

const hasDoubled = (until: number) => `A shortage has doubled the price. It halves in ${quarterName(until)}.`;

/**
 * Which way the price of compute is going, with everything the player may know about the shortage so far.
 * It follows the rent in the Train and Experiment panels, where there's room for two lines at most.
 * `named` is whether that line has just named the price, which it doesn't in the first quarter or when there's no rent to pay.
 */
export function priceNote(g: Game, named = g.quarter > 1): string {
  const dates = shortageSoFar(g);
  if (inShortage(g)) return hasDoubled(dates!.until);
  // In the last quarter there's no later one for it to fall in.
  const falls = g.quarter === C.quarters ? "" : `${named ? "It" : "The price"} falls ${percent(C.computePriceFall)} a quarter`;
  if (dates) return `${falls && `${falls}. `}The shortage ended in ${quarterName(dates.until)}.`;
  return `${falls}, but a ${willDouble("it")} ${stillToCome(g)}.`;
}

/** What the shortage does to the price of machines, which otherwise never changes. Empty once it's over. */
export function clusterPriceNote(g: Game): string {
  const dates = shortageSoFar(g);
  if (!dates) return `A ${willDouble("the price")} ${stillToCome(g)}.`;
  return inShortage(g) ? hasDoubled(dates.until) : "";
}

/** When it came, for when the game is over. Empty if the game ended first. */
export function shortageTruth(g: Game): string {
  const dates = shortageSoFar(g);
  return dates ? `<div><dt>Compute</dt><dd>Ran short in ${quarterName(dates.from)}</dd></div>` : "";
}
