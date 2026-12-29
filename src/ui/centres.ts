/** What the player is told about data centres: what ordering one would mean, those on their way, and what became of them. */
import { CONFIG as C } from "../sim/config.ts";
import { arrivalOf, arrivedCentres, centrePrice, centreResale, centreUpkeep, comingCentres, halfPrice, needFor, nextCentreToSell, noBuilding, orderBetsCompany, ordered, runway } from "../sim/game.ts";
import type { Centre, Game } from "../sim/game.ts";
import { compute, money, percent, quarterName, quarters } from "./format.ts";
import { leavesIn } from "./runs.ts";

/** A payment on one, or several, to the last thousand dollars where that takes a third figure: half of $11.25M is $5.625M. Rounded like other money, the two halves wouldn't add up to the price. */
const payment = (k: number) => `$${(k / 1000).toFixed(3).replace(/0$/, "")}M`;

const both = (centres: Centre[], of: (c: Centre) => number) => centres.reduce((sum, c) => sum + of(c), 0);

/** Whether Build belongs among the actions. */
export const canBuild = (g: Game) => !noBuilding(g);

/** One size to choose. The panel gives the price in two halves, once it's chosen. */
export const centreLabel = (size: string) => `<b>${compute(Number(size))}</b> <small>${money(centrePrice(Number(size)))}</small>`;

/** What a data centre of this size costs and gives, for the Build panel. */
export function buildLine(g: Game, size: number): string {
  const half = payment(halfPrice(size));
  return `Costs ${half} now and <b>${half} when it arrives in ${quarterName(g.quarter + C.centreDelay)},</b> which you can't put off or cancel. It gives ${compute(size)} of compute a quarter, and ${percent(C.clusterAgeing)} less each quarter after the first, for ${money(centreUpkeep(size))} a quarter, used or not. Your customers needed ${needFor(g) ? compute(needFor(g)) : "none"} last quarter.`;
}

/** What ordering one leaves, put more plainly when that bets the company or won't stretch to the second payment. Empty if it can't be paid for now. */
export function whatOrderingLeaves(g: Game, size: number): string {
  if (halfPrice(size) > g.cash) return "";
  const after = ordered(g, size), left = runway(after);
  const lasts = `The ${money(after.cash)} left lasts ${quarters(left)}`;
  if (left < C.centreDelay) return `<b class="bad">${lasts}, so you couldn't make the second payment.</b>`;
  // It's a bet if too little of that is left once it's paid for, however long the whole of it sounds.
  const then = (left - C.centreDelay).toFixed(1);
  return orderBetsCompany(g, size) ? `<b class="bad">${lasts}, ${then === "0.0" ? "none" : `just ${then}`} of them after the second payment.</b>` : leavesIn(after);
}

/** What the button that orders one says. */
export const buildLabel = (g: Game, size: number) => (orderBetsCompany(g, size) ? "Bet the company" : `Order it for ${payment(halfPrice(size))} now`);

/** What to say once one has been ordered. */
export function orderedNews(g: Game): string {
  const c = g.centres.at(-1)!;
  return `Your data centre arrives in ${quarterName(arrivalOf(c))}, when the other ${payment(halfPrice(c.size))} is due. So far it's a field.`;
}

/** Those still being built, when each arrives and what's to pay then. Empty without any, and brief, as the view of compute has no room to spare. */
export function centresDue(g: Game): string {
  const coming = comingCentres(g);
  return coming.length ? `Data centre${coming.length > 1 ? "s" : ""} due: ${coming.map((c) => `<b>${compute(c.size)}</b> in ${quarterName(arrivalOf(c))} (${payment(halfPrice(c.size))} to pay)`).join(", ")}.` : "";
}

/** The second payments made as the last quarter ended, for its summary. Empty if there were none. */
export function paidLine(g: Game): string {
  const paid = g.history.at(-1)?.paidOnArrival;
  return paid ? `<span class="down">−${payment(paid)} for your data centre</span>` : "";
}

/** What to say in the quarter that some arrive. Empty in any other. */
export function arrivedNews(g: Game): string {
  const now = arrivedCentres(g).filter((c) => arrivalOf(c) === g.quarter);
  const gives = `${compute(both(now, (c) => c.size))} of compute from this quarter.`;
  return !now.length ? "" : now.length === 1 ? `Your data centre has arrived, and gives ${gives}` : `Your ${now.length} data centres have arrived, and give ${gives}`;
}

/** What to say once one has been sold, going by the company that still had it. */
export const soldCentreNews = (before: Game) => `You sold a data centre for ${money(centreResale(before, nextCentreToSell(before)!))}. Someone else can worry about the electricity.`;

/** What a data centre had to do with a company running out of money, for the end screen. Empty if it had nothing to pay on one. */
export function centreInClosing(g: Game): string {
  const paid = g.history.at(-1)?.paidOnArrival, sunk = both(comingCentres(g), (c) => halfPrice(c.size));
  if (paid) return ` That was after the second payment on your data centre, which took ${payment(paid)}.`;
  return sunk ? ` You'd put ${payment(sunk)} into a data centre that never arrived, with as much again still to pay.` : "";
}
