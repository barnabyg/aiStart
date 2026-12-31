/** What the player is told about machines of their own: what buying some would mean, and what those they have cost and save. */
import { CONFIG as C } from "../sim/config.ts";
import { anotherWouldSave, anotherWouldServe, apply, arrivedCentres, arrivedClusters, betterOnRun, centreResale, blocked, chipsComing, chipsIn, centreGives, clusterCompute, clusterPrice, freeCompute, halfPrice, machineCompute, machinesBusy, machinesGave, machinesUnusable, machinesWorked, machinesWorth, machinesWouldSave, newClusterGives, nextCentreToSell, nextToSell, resalePrice, runway, savedByDeal, savedOnServing, shortfall, sources, upkeep, usageSeen, whenItArrives, wouldBreak } from "../sim/game.ts";
import type { Action, Game } from "../sim/game.ts";
import { payment } from "./centres.ts";
import { breaksLine } from "./contracts.ts";
import { compute, listed, money, percent, quarterName, quarters } from "./format.ts";
import { fleet } from "./fleet.ts";
import { leavesIn } from "./runs.ts";

/** What to add about buying machines once customers use more every quarter, or it's known that they will. Empty before then. */
const usageNote = (g: Game) => (g.quarter < C.limitNotice ? ""
  : `${g.quarter < C.usageFrom ? `From ${quarterName(C.usageFrom)} customers will use` : "Customers use"} more compute every quarter, so your machines will cover less of that as time goes on.`);

/** What another cluster would do for the company, for the Buy panel. */
export function buyLine(g: Game): string {
  if (g.quarter === C.quarters) return "Machines arrive the quarter after you buy them.";
  const more = anotherWouldSave(g);
  // Those still on their way count here, as another would arrive no sooner.
  const next = whenItArrives(g);
  const covered = savedOnServing(next) > 0;
  const saves = more ? `At last quarter's sales it would save ${covered ? "another " : ""}${money(more)} a quarter.`
    : covered ? "At last quarter's sales it would save nothing more, as the machines you've bought cover it all."
    : savedByDeal(next) ? "At last quarter's sales it would save nothing while the cloud deal lasts, as that covers it all."
    : "Nothing you sell earned anything last quarter, so it would save nothing yet.";
  const serves = anotherWouldServe(g);
  const wins = serves ? `It would also serve customers you'd have to turn away, worth ${money(serves)} of sales a quarter.` : "";
  return `A cluster costs ${money(clusterPrice(g))}, arrives in ${quarterName(g.quarter + 1)} and then takes ${money(C.clusterUpkeep)} a quarter to run. It gives ${compute(newClusterGives(g))} of compute a quarter, and ${percent(C.clusterAgeing)} less each quarter after the first. That can go into a run or an experiment, or save up to ${money(newClusterGives(g) / usageSeen(g))} of what serving customers costs. ${[saves, wins, usageNote(g)].filter(Boolean).join(" ")}`;
}

/** Whether machines will work on an experiment or a run of this size: as the player chose, or until they do, wherever saves more. */
export const onRun = (g: Game, size: number, chosen?: boolean) => !machinesUnusable(g) && !noNeed(g, size) && (chosen ?? betterOnRun(g, size));

/** Why there's nothing to choose for an experiment or a run of this size, if the cloud deal has compute enough for all of it. Otherwise empty. */
export const noNeed = (g: Game, size: number) => (sources(g, size).deal === size ? "The cloud deal can do this without your machines, so they stay on customers." : "");

/** One side of the choice between using machines and leaving them on customers, with all it would save. Two short lines, so both sides fit next to each other. */
export function savingOn(g: Game, size: number, use: boolean): string {
  const { run, customers } = machinesWouldSave(g, size);
  const free = freeCompute(g), { deal, own } = sources(g, size);
  // The cloud deal does what it can before them.
  const rest = size - deal;
  // What the job doesn't need still serves, which counts here too.
  const doing = rest < free && customers ? `Save ${money(run)}, serving too` : `Do ${rest > free ? compute(free) : deal ? "the rest" : "it all"}, save ${money(run)}`;
  if (use) return `<b>Use your machines</b> <small>${doing}</small>`;
  // What's too big to rent needs some of them whatever the player would rather.
  const saves = !own ? `Save ${customers ? money(customers) : "nothing"} on serving` : own === free ? "The run needs them all" : `All but ${compute(own)}, save ${money(customers)}`;
  return `<b>Leave on customers</b> <small>${saves}</small>`;
}

/** Why there's no choice this quarter, for someone whose machines have arrived. Otherwise empty. */
export const whyBusy = (g: Game) => (machineCompute(g) ? machinesUnusable(g) ?? "" : "");

const BUY: Action = { type: "buy" };

/** What buying a cluster leaves, put more plainly when the company couldn't pay its way to the end of the quarter. Empty if it can't be bought. */
export function whatBuyingLeaves(g: Game): string {
  if (blocked(g, BUY)) return "";
  const after = apply(g, BUY);
  return runway(after) < 1 ? `<b class="bad">Leaves ${money(after.cash)}, which won't cover this quarter's costs.</b>` : leavesIn(after);
}

/** What to say once some have been bought. */
export const boughtNews = (g: Game) => `Your machines arrive in ${quarterName(g.quarter + 1)}, and start serving customers then.`;

const SELL: Action = { type: "sell" };
const SELL_CENTRE: Action = { type: "sellCentre" };

/** What the next cluster to go would fetch, or the first to arrive if none has. */
const fetches = (g: Game) => money(resalePrice(g, nextToSell(g) ?? g.clusters[0]!));
/** The same for a data centre, which has to have arrived. */
const centreFetches = (g: Game) => money(centreResale(g, nextCentreToSell(g)!));

/** Which cluster would go, when there's more than one it could be. */
function whichGoes(g: Game): string {
  const here = arrivedClusters(g);
  return here.length < 2 ? "" : here.some((c) => c.bought !== here[0]!.bought) ? "the oldest" : "one";
}

/** The sale in full, for a screen reader, which may read a button without what's around it. */
const inFull = (g: Game) => `${whichGoes(g) === "the oldest" ? "the oldest cluster" : "a cluster"} for ${fetches(g)}`;

/** What selling a cluster or a data centre would leave and change, as there's no going back. */
export function whatSellingLeaves(g: Game, a = SELL): string {
  const after = apply(g, a);
  const [now, then] = [g, after].map((x) => quarters(runway(x)).toLowerCase()) as [string, string];
  const lost = savedOnServing(g) - savedOnServing(after);
  const away = shortfall(after).sales - shortfall(g).sales;
  return `Leaves ${money(after.cash)}. Runway ${now === then ? `stays ${then === "profitable" ? "" : "at "}${then}` : `goes from ${then === "profitable" ? now : now.replace(" quarters", "")} to ${then}`}. Upkeep falls by ${money(upkeep(g) - upkeep(after))} a quarter${lost > 0 ? `, but serving costs ${money(lost)} more` : ""}.${away > 0 ? ` It would also turn away customers worth ${money(away)} of sales a quarter.` : ""}${wouldBreak(after).length > wouldBreak(g).length ? ` <b class="bad">${breaksLine(after)}</b>` : ""} You can't undo it.`;
}

/** The second step of a sale, or why there can't be one. */
function sellDetail(g: Game, a: Action, id: string, full: string): string {
  const why = blocked(g, a);
  return `<div class="detail"><p class="${why ? "why" : ""}">${why ?? whatSellingLeaves(g, a)}</p>
    <button class="primary" id="confirm-${id}" data-do="${a.type}" ${why ? "disabled" : ""}>Sell<span class="sr"> ${full}</span></button></div>`;
}

/** What to say once a cluster has gone, going by the company that still had it. */
export const soldNews = (before: Game) => `You sold a cluster for ${fetches(before)}. The cash is yours now, and so is the space.`;

/** What your machines did in the quarter that has just ended beyond what the ledger shows: the sales and fees you'd have lost without them. Empty if there were none. */
export function keptNews(g: Game): string {
  const { keptSales = 0, keptFees = 0 } = g.history.at(-1)!;
  const kept = [keptSales >= 1 && `${money(keptSales)} of sales`, keptFees >= 1 && `${money(keptFees)} of contract fees`].filter((x) => x !== false);
  return kept.length ? `<b class="takeoff">Your own machines kept ${listed(kept)} that you'd have had no compute for.</b>` : "";
}

/** What they came to over the whole game, for when it's over. Empty if there were never any. */
export function machinesTruth({ outcome, machineBooks: books, history }: Game): string {
  if (!outcome || !books) return "";
  // Investors go by the last quarter's sales, and pay for none of its fees.
  const worth = outcome === "finished" ? C.valuationPerRevenue * (history.at(-1)!.keptSales ?? 0) : 0;
  return `<div><dt>Machines</dt><dd>Cost ${money(books.cost)}, brought in ${money(books.brought)}${worth >= 1 ? ` and added ${money(worth)} to what the company is worth` : ""}</dd></div>`;
}

/** How much of the final score is the player's share of the machines, for the end screen. Empty without any. */
export function machinesInScore(g: Game): string {
  const centres = arrivedCentres(g).length;
  const owned = [g.clusters.length > 0 && "machines", centres > 0 && `data centre${centres > 1 ? "s" : ""}`].filter((x) => x !== false);
  return owned.length ? ` That counts ${money(g.stake * machinesWorth(g))} for your ${listed(owned)}, at what ${owned.length === 1 && centres === 1 ? "it" : "they"}'d sell for.` : "";
}

/**
 * What the player owns, what it has cost and brought in, and what a cluster or a data centre would sell for, with the second
 * step of a sale if that's open. A picture stands for each. Empty until some have been bought, and brief, as there's little room.
 */
export function machinesLine(g: Game, selling = false, sellingCentre = false): string {
  if (!g.clusters.length && !g.centres.length && !chipsIn(g) && !chipsComing(g)) return "";
  const here = arrivedClusters(g), centres = arrivedCentres(g), any = here.length + centres.length > 0;
  const { brought } = g.history.at(-1) ?? {}, books = g.machineBooks;
  const use = machinesBusy(g) ? "All of it in use. " : machinesWorked(g) ? `<b>${compute(machinesGave(g))}</b> of it in use. ` : "";
  const soFar = books ? `, and <b>${money(books.brought)}</b> of their <b>${money(books.cost)}</b> cost so far` : "";
  const did = brought === undefined ? "New this quarter." : `Brought in <b>${money(brought)}</b> last quarter${soFar}.`;
  const owned = !any ? "" : `${use}${did} Upkeep <b>${money(upkeep(g))}</b>.`;
  const pictures = fleet(g, { clusters: clusterCompute(g), centre: (c) => centreGives(g, c) }, (c) => payment(halfPrice(c.size)));
  // With both to sell, each button has to say which it is.
  const which = !centres.length ? whichGoes(g) : whichGoes(g) === "the oldest" ? "oldest cluster" : "cluster";
  const sell = !g.clusters.length ? "" : `<button class="link" id="sell" data-toggle="sell" aria-expanded="${selling}" aria-label="Sell ${inFull(g)}">Sell ${[which, `for ${fetches(g)}`].filter(Boolean).join(" ")}</button>`;
  const oldest = centres.length > 1, centreInFull = !centres.length ? "" : `${oldest ? "the oldest" : "your"} data centre for ${centreFetches(g)}`;
  const sellCentre = !centres.length ? "" : `<button class="link" id="sell-centre" data-toggle="sell-centre" aria-expanded="${sellingCentre}" aria-label="Sell ${centreInFull}">Sell ${oldest ? (g.clusters.length ? "oldest " : "the oldest ") : ""}${g.clusters.length ? "data centre " : ""}for ${centreFetches(g)}</button>`;
  return `${pictures}${owned && `<p>${owned}</p> `}${[sell, sellCentre].filter(Boolean).join(" ")}${
    selling && sell ? sellDetail(g, SELL, "sell", inFull(g)) : sellingCentre && sellCentre ? sellDetail(g, SELL_CENTRE, "sell-centre", centreInFull) : ""}`;
}

/** The same in a sheet of its own, until the view of compute takes it in. It takes no room without any. */
export const machinesView = (g: Game, selling = false) => (g.clusters.length ? `<section class="sheet owned"><h2>Your machines</h2>${machinesLine(g, selling)}</section>` : "");
