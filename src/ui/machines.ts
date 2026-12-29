/** What the player is told about machines of their own: what buying some would mean, and what those they have cost and save. */
import { CONFIG as C } from "../sim/config.ts";
import { anotherWouldSave, anotherWouldServe, apply, arrivalOf, arrivedCentres, arrivedClusters, betterOnRun, centreResale, blocked, clusterPrice, freeCompute, machineCompute, machinesBusy, machinesGave, machinesUnusable, machinesWorked, machinesWorth, machinesWouldSave, nextCentreToSell, nextToSell, resalePrice, runway, savedByDeal, savedOnServing, shortfall, sources, upkeep, usageSeen, whenItArrives, wouldBreak } from "../sim/game.ts";
import type { Action, Game } from "../sim/game.ts";
import { centresDue } from "./centres.ts";
import { breaksLine } from "./contracts.ts";
import { compute, listed, money, people, percent, quarterName, quarters } from "./format.ts";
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
  return `A cluster costs ${money(clusterPrice(g))}, arrives in ${quarterName(g.quarter + 1)} and then takes ${money(C.clusterUpkeep)} a quarter to run. It gives ${compute(C.clusterCompute)} of compute a quarter, and ${percent(C.clusterAgeing)} less each quarter after the first. That can go into a run or an experiment, or save up to ${money(C.clusterCompute / usageSeen(g))} of what serving customers costs. ${[saves, wins, usageNote(g)].filter(Boolean).join(" ")}`;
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

/** How much of the final score is the player's share of the machines, for the end screen. Empty without any. */
export function machinesInScore(g: Game): string {
  const centres = arrivedCentres(g).length;
  const owned = [g.clusters.length > 0 && "machines", centres > 0 && `data centre${centres > 1 ? "s" : ""}`].filter((x) => x !== false);
  return owned.length ? ` That counts ${money(g.stake * machinesWorth(g))} for your ${listed(owned)}, at what ${owned.length === 1 && centres === 1 ? "it" : "they"}'d sell for.` : "";
}

/**
 * What the player owns, what it costs, what it saved and what a cluster or a data centre would sell for, with the second
 * step of a sale if that's open. Empty until some have been bought, and brief, as there's only room for two lines.
 */
export function machinesLine(g: Game, selling = false, sellingCentre = false): string {
  if (!g.clusters.length && !g.centres.length) return "";
  const here = arrivedClusters(g), centres = arrivedCentres(g);
  const kinds = [here.length && people(here.length, "cluster"), centres.length && people(centres.length, "data centre")].filter((x) => x !== 0);
  const coming = g.clusters.length - here.length;
  const worked = here.some((c) => c.bought < g.quarter - 1) || centres.some((c) => arrivalOf(c) < g.quarter);
  const use = machinesBusy(g) ? ", all in use," : machinesWorked(g) ? `, ${compute(machinesGave(g))} of it in use,` : centres.length ? "" : " of compute";
  const owned = !kinds.length ? "" : `<b>${listed(kinds)}</b> ${here.length + centres.length === 1 ? "gives" : "give"} <b>${compute(machineCompute(g))}</b>${use} for <b>${money(upkeep(g))}</b> a quarter.
    ${here.length && centres.length ? "" : worked ? `Saved <b>${money(g.history.at(-1)!.saved)}</b> last quarter.` : "New this quarter."}`;
  const due = !coming ? "" : `${here.length ? `${coming} more` : `${people(coming, "cluster")} ${coming === 1 ? "arrives" : "arrive"}`} in ${quarterName(g.quarter + 1)}.`;
  // With both to sell, each button has to say which it is. What they saved gives way to that, as the quarter's summary has it too.
  const which = !centres.length ? whichGoes(g) : whichGoes(g) === "the oldest" ? "oldest cluster" : "cluster";
  const sell = !g.clusters.length ? "" : `<button class="link" id="sell" data-toggle="sell" aria-expanded="${selling}" aria-label="Sell ${inFull(g)}">Sell ${[which, `for ${fetches(g)}`].filter(Boolean).join(" ")}</button>`;
  const oldest = centres.length > 1, centreInFull = !centres.length ? "" : `${oldest ? "the oldest" : "your"} data centre for ${centreFetches(g)}`;
  const sellCentre = !centres.length ? "" : `<button class="link" id="sell-centre" data-toggle="sell-centre" aria-expanded="${sellingCentre}" aria-label="Sell ${centreInFull}">Sell ${oldest ? (g.clusters.length ? "oldest " : "the oldest ") : ""}${g.clusters.length ? "data centre " : ""}for ${centreFetches(g)}</button>`;
  return `<p>${[owned, due, centresDue(g)].filter(Boolean).join(" ")}</p> ${[sell, sellCentre].filter(Boolean).join(" ")}${
    selling && sell ? sellDetail(g, SELL, "sell", inFull(g)) : sellingCentre && sellCentre ? sellDetail(g, SELL_CENTRE, "sell-centre", centreInFull) : ""}`;
}

/** The same in a sheet of its own, until the view of compute takes it in. It takes no room without any. */
export const machinesView = (g: Game, selling = false) => (g.clusters.length ? `<section class="sheet owned"><h2>Your machines</h2>${machinesLine(g, selling)}</section>` : "");
