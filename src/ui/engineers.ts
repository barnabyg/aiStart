/** What the player is told about how busy their engineers are, beside the products on sale. */
import { CONFIG as C } from "../sim/config.ts";
import { engineerBoost, spareEngineers } from "../sim/game.ts";
import type { Game } from "../sim/game.ts";
import { people, percent } from "./format.ts";

/**
 * Where the engineers are, what any to spare add, and how many are still to start, for a company with something on sale.
 * It's kept short, as a longer line pushes the headlines off the screen once several products are on sale. What another
 * engineer would add is said under Hire.
 */
export function engineersLine(g: Game): string {
  const spare = spareEngineers(g);
  // Anyone hired in the last quarter would never start.
  const joining = g.quarter < C.quarters && g.arriving.engineer ? `${g.arriving.engineer} joining` : "";
  if (!spare) return `${people(g.engineers, "engineer")} on ${people(g.products.length, "product")}, ${joining || "none spare"}.`;
  return `${people(spare, "spare engineer")} ${spare === 1 ? "adds" : "add"} ${percent(engineerBoost(spare))}${joining ? `, ${joining}` : " to all of it"}.`;
}
