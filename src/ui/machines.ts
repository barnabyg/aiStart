/** What the player is told about machines of their own: what buying some would mean, and what those they have cost and save. */
import { CONFIG as C } from "../sim/config.ts";
import { anotherWouldSave, arrivedClusters, blocked, clusterPrice, machineCompute, runway, savedOnServing, upkeep } from "../sim/game.ts";
import type { Game } from "../sim/game.ts";
import { compute, money, people, percent, quarterName } from "./format.ts";
import { leaves } from "./runs.ts";

/** What another cluster would do for the company, for the Buy panel. */
export function buyLine(g: Game): string {
  if (g.quarter === C.quarters) return "Machines arrive the quarter after you buy them.";
  const more = anotherWouldSave(g);
  // Those still on their way count here, as another would arrive no sooner.
  const covered = savedOnServing({ ...g, quarter: g.quarter + 1 }) > 0;
  const saves = more ? `At last quarter's sales it would save ${covered ? "another " : ""}${money(more)} a quarter.`
    : covered ? "At last quarter's sales it would save nothing more, as the machines you've bought cover it all."
    : "Nothing you sell earned anything last quarter, so it would save nothing yet.";
  return `A cluster costs ${money(clusterPrice(g))}, arrives in ${quarterName(g.quarter + 1)} and then takes ${money(C.clusterUpkeep)} a quarter to run. It covers up to ${money(C.clusterCompute)} a quarter of what serving customers costs, and ${percent(C.clusterAgeing)} less each quarter after the first. ${saves}`;
}

/** What buying a cluster leaves, put more plainly when the company couldn't pay its way to the end of the quarter. Empty if it can't be bought. */
export function whatBuyingLeaves(g: Game): string {
  if (blocked(g, { type: "buy" })) return "";
  const left = g.cash - clusterPrice(g);
  return runway(g, left) < 1 ? `<b class="bad">Leaves ${money(left)}, which won't cover this quarter's costs.</b>` : leaves(g, clusterPrice(g));
}

/** What to say once some have been bought. */
export const boughtNews = (g: Game) => `Your machines arrive in ${quarterName(g.quarter + 1)}, and start serving customers then.`;

/** What the player owns, what it costs and what it saved. Empty, so that it takes no room, until some have been bought. */
export function machinesView(g: Game): string {
  if (!g.clusters.length) return "";
  const here = arrivedClusters(g);
  const coming = g.clusters.length - here.length;
  const one = here.length === 1;
  const worked = here.some((c) => c.bought < g.quarter - 1);
  const owned = !here.length ? "" : `<b>${people(here.length, "cluster")}</b> ${one ? "gives" : "give"} <b>${compute(machineCompute(g))}</b> of compute.
    ${one ? "Costs" : "Cost"} <b>${money(upkeep(g))}</b> a quarter. ${worked ? `Saved <b>${money(g.history.at(-1)!.saved)}</b> on serving last quarter.` : "New this quarter."}`;
  const due = !coming ? "" : `${here.length ? `${coming} more` : people(coming, "cluster")} ${coming === 1 ? "arrives" : "arrive"} in ${quarterName(g.quarter + 1)}.`;
  return `<section class="sheet owned"><h2>Your machines</h2><p>${[owned, due].filter(Boolean).join(" ")}</p></section>`;
}
