/**
 * What the player is told about the compute that serving customers takes: how much they needed last quarter, and the
 * rule for how that grows. Which of the three rates is theirs is for them to work out, and is said only when it's over.
 */
import { CONFIG as C } from "../sim/config.ts";
import type { Game } from "../sim/game.ts";
import { machinesLine, machinesView } from "./machines.ts";
import { compute, percent, quarterName } from "./format.ts";

const rates = C.usageRates.map(percent).join(", ").replace(/, ([^,]*)$/, " or $1");
const RULE = `The same sales take more compute every quarter: ${rates} more. Nobody will tell you which.`;

/** What customers needed in the quarter just ended, next to the one before it. */
function neededLast(g: Game): string {
  const [before, last] = [g.history.at(-2)?.need, g.history.at(-1)?.need];
  if (!last) return "<b>none</b>";
  const grew = before ? last / before - 1 : null;
  const change = grew === null ? "" : percent(grew) === percent(0) ? ", much as before" : `, ${grew > 0 ? "up" : "down"} ${percent(Math.abs(grew))} from ${compute(before!)}`;
  return `<b>${compute(last)}</b>${change}`;
}

/**
 * The compute a company needs and has. Until 2023 there's only what its own machines give to show, and nothing if
 * it has none. It's brief, as the evidence board below needs the room.
 */
export function computeView(g: Game, selling = false): string {
  if (g.quarter < C.usageFrom) return machinesView(g, selling);
  // One figure to a `div`, so that others can join it.
  return `<section class="sheet owned compute"><h2>Compute</h2>
    <dl><div><dt>Customers needed last quarter</dt> <dd>${neededLast(g)}</dd></div></dl>
    <p class="quiet">${RULE}</p> ${machinesLine(g, selling)}</section>`;
}

/** How fast usage really grew, for when the game is over. Empty if it ended before there was any growth. */
export const usageTruth = ({ quarter, outcome, secret: { usageRate } }: Game) =>
  outcome && quarter > C.usageFrom ? `<div><dt>Usage</dt><dd>Grew ${percent(usageRate)} a quarter from ${quarterName(C.usageFrom)}</dd></div>` : "";
