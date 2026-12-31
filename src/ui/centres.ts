/** What the player is told about data centres: what ordering one would mean, those on their way, and what became of them. */
import { CONFIG as C } from "../sim/config.ts";
import { anotherCentreWould, arrivalOf, arrivedCentres, centreGives, centrePrice, centreResale, centreUpkeep, centreWillGive, comingCentres, halfPrice, needFor, nextCentreToSell, noBuilding, orderBetsCompany, ordered, runway, whenBuilt } from "../sim/game.ts";
import type { Centre, Game } from "../sim/game.ts";
import { compute, money, percent, quarterName, quarters } from "./format.ts";
import { leavesIn, ofThem } from "./runs.ts";

/** A payment on one, or several, to the last thousand dollars where that takes a third figure: half of $11.25M is $5.625M. Rounded like other money, the two halves wouldn't add up to the price. */
export const payment = (k: number) => `$${(k / 1000).toFixed(3).replace(/0$/, "")}M`;

const both = (centres: Centre[], of: (c: Centre) => number) => centres.reduce((sum, c) => sum + of(c), 0);

/** Whether Build belongs among the actions. */
export const canBuild = (g: Game) => !noBuilding(g);

/** One size to choose. The panel gives the price in two halves, once it's chosen. */
export const centreLabel = (size: string) => `<b>${compute(Number(size))}</b> <small>${money(centrePrice(Number(size)))}</small>`;

/** What a data centre of this size costs and gives, for the Build panel. */
export function buildLine(g: Game, size: number): string {
  const half = payment(halfPrice(size));
  return `Costs ${half} now and <b>${half} when it arrives in ${quarterName(g.quarter + C.centreDelay)},</b> which you can't put off or cancel. It gives ${compute(centreWillGive(g, { size, ordered: g.quarter }))} of compute a quarter, ${percent(C.clusterAgeing)} less each quarter after, for ${money(centreUpkeep(size))} a quarter, used or not. ${whatItWouldDo(g, size)}`;
}

/** What it would be worth if it were already here, and whether customers should need it by the time it is. Which rate usage grows at is the player's to work out, so the need is a range. */
function whatItWouldDo(g: Game, size: number): string {
  if (!needFor(g)) return "Your customers needed none last quarter, so it would save nothing yet.";
  const { save, serve } = anotherCentreWould(g, size), { pool, least, most } = whenBuilt(g);
  const now = [save >= 1 && `save ${money(save)} a quarter`, serve >= 1 && `serve customers you'd turn away, worth ${money(serve)} of sales`].filter((x) => x !== false);
  return `<b>Here now, it would ${now.length ? now.join(" and ") : "save nothing more"}.</b> By ${quarterName(g.quarter + C.centreDelay)} the same sales will need ${compute(least)} to ${compute(most)}, and you could get ${compute(pool)} without it.`;
}

/** What ordering one leaves, put more plainly when that bets the company or won't stretch to the second payment. Empty if it can't be paid for now. */
export function whatOrderingLeaves(g: Game, size: number): string {
  if (halfPrice(size) > g.cash) return "";
  const after = ordered(g, size), left = runway(after);
  const lasts = `The ${money(after.cash)} left lasts ${quarters(left)}`;
  if (left < C.centreDelay) return `<b class="bad">${lasts}, so you couldn't make the second payment.</b>`;
  // It's a bet if too little of that is left once it's paid for, however long the whole of it sounds.
  return orderBetsCompany(g, size) ? `<b class="bad">${lasts}, ${ofThem(left - C.centreDelay)} after the second payment.</b>` : leavesIn(after);
}

/** What the button that orders one says. */
export const buildLabel = (g: Game, size: number) => (orderBetsCompany(g, size) ? "Bet the company" : `Order it for ${payment(halfPrice(size))} now`);

/** What to say once one has been ordered. */
export function orderedNews(g: Game): string {
  const c = g.centres.at(-1)!;
  return `Your data centre arrives in ${quarterName(arrivalOf(c))}, when the other ${payment(halfPrice(c.size))} is due. So far it's a field.`;
}

/** The second payments made as the last quarter ended, for its summary. Empty if there were none. */
export function paidLine(g: Game): string {
  const paid = g.history.at(-1)?.paidOnArrival;
  return paid ? `<span class="down">−${payment(paid)} for your data centre</span>` : "";
}

/** What to say in the quarter that some arrive. Empty in any other. One that comes with a rival has news of its own. */
export function arrivedNews(g: Game): string {
  const now = arrivedCentres(g).filter((c) => arrivalOf(c) === g.quarter && !c.theirs);
  const gives = `${compute(both(now, (c) => centreGives(g, c)))} of compute from this quarter.`;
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
