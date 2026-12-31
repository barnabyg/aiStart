/** What the player is told about the struggling rival that comes up for sale: that it has, what it would bring, what its books say, and what became of it. */
import { CONFIG as C } from "../sim/config.ts";
import { apply, blocked, boughtCustomers, centrePrice, ifBought, sellerUntil, sellerWaiting } from "../sim/game.ts";
import type { Action, Game } from "../sim/game.ts";
import { inWords } from "../sim/words.ts";
import { compute, money, percent, quarterName } from "./format.ts";
import { leavesIn } from "./runs.ts";

const NAME = C.sellerName, THEIR = `${NAME}'`;
const BUY: Action = { type: "acquire" }, LOOK: Action = { type: "inspect" };
const most = () => percent(C.sellerAdds[1]!);
const points = (share: number) => Math.round(share * 100);

/** Whether each belongs among the actions. */
export const canAcquire = sellerWaiting;
export const canInspect = (g: Game) => sellerWaiting(g) && !g.books;

/** What the list of actions says of them. */
export const acquireBlurb = (g: Game) => (canAcquire(g) ? `${NAME}, until ${quarterName(sellerUntil(g))}` : "");
export const inspectBlurb = `Go through ${THEIR} books first`;

const leavesAfter = (g: Game, a: Action) => (blocked(g, a) ? "" : leavesIn(apply(g, a)));

/** What looking at the books is for. */
export const inspectLine = (g: Game) =>
  `Its customers could add anything from nothing to ${most()} to your sales. The books say how much, give or take ${points(C.booksMargin)} points. ${leavesAfter(g, LOOK)}`;

export const inspectLabel = () => `See the books for ${money(C.booksCost)}`;

/** What you'd pay and get, how good its customers look, whether there'd be compute for them, and what it leaves. */
export function acquireLine(g: Game): string {
  const comes = g.quarter + 1;
  const terms = `${NAME} has run out of money. It costs ${money(C.sellerPrice)} now, and brings its customers and a ${compute(C.sellerCentre)} data centre in ${quarterName(comes)}. A new one that size costs ${money(centrePrice(C.sellerCentre))}.`;
  return `${terms} ${customersLine(g)} ${percent(C.sellerLeaves)} of them leave each quarter after that. ${leavesAfter(g, BUY)}`;
}

function customersLine(g: Game): string {
  if (!g.books) return `<b>Its customers could add anything from nothing to ${most()} to your sales.</b> An audit would tell you more.`;
  const { adds, margin } = g.books, { sales, need, spare } = ifBought(g, adds);
  const worth = sales >= 1 ? `, or about ${money(sales)} a quarter by last quarter's figures` : "";
  const room = need < 1 ? "" : spare < 0 ? ` <b class="bad">They'd need ${compute(need)} of compute, which would leave you ${compute(-spare)} short.</b>` : ` They'd need ${compute(need)} of compute, which would leave ${compute(spare)} to spare.`;
  return `<b>By its books, its customers would add ${percent(adds)} ±${points(margin)} to your sales${worth}.</b>${room}`;
}

export const acquireLabel = () => `Buy ${NAME} for ${money(C.sellerPrice)}`;

/** What the books said, once they've been seen. */
export const booksNews = (g: Game) => `By its books, ${THEIR} customers would add ${percent(g.books!.adds)} ±${points(g.books!.margin)} to your sales. Somebody has spilled soup on page nine.`;

/** What to say once it's been bought. */
export const acquiredNews = (g: Game) => `You've bought ${NAME}. Its people, its customers and its data centre come over in ${quarterName(g.quarter + 1)}.`;

/** What to say as a quarter begins in which it goes on sale, comes over or is gone for good. Empty in any other. */
export function sellerNews(before: Game, g: Game): string {
  if (sellerWaiting(g) && !sellerWaiting(before)) return `${NAME}, a rival, has run out of money. It's for sale until the end of ${quarterName(sellerUntil(g))}.`;
  if (g.buyout?.adds !== undefined && before.buyout?.adds === undefined) {
    const { adds } = g.buyout, said = g.books && points(g.books.adds), is = points(adds);
    const come = is ? `have come over, and add ${percent(adds)} to your sales` : "have come over, both of them, and add nothing to your sales";
    return `${THEIR} customers ${come}${said === undefined ? "" : said === is ? ", just as its books said" : `. Its books said ${said}%`}. So has its data centre.`;
  }
  if (sellerWaiting(before) && !before.buyout && !g.buyout) return `Nobody bought ${NAME}, and it has closed. Its customers have gone somewhere else.`;
  return "";
}

/** The sales its customers made in a quarter that has closed. They fall short of what they'd like in the same proportion as everyone else. */
function theirSales(g: Game, { quarter, revenue }: Game["history"][number]): number {
  if (g.buyout?.adds === undefined || quarter <= g.buyout.bought) return 0;
  const adds = boughtCustomers({ ...g, quarter });
  return (revenue * adds) / (1 + adds);
}

/** What they brought in last quarter, for its summary. Empty without any. */
export function theirsNews(g: Game): string {
  const sold = theirSales(g, g.history.at(-1)!);
  return sold >= 1 ? `${money(sold)} of sales came from ${THEIR} customers.` : "";
}

/** What there was to be had, for when it's over: what they brought, or what you passed up. Empty if it never came up for sale. */
export function sellerTruth(g: Game): string {
  const { quarter, adds } = g.secret.seller;
  if (!g.outcome || g.quarter < quarter) return "";
  const came = g.buyout?.adds !== undefined, sold = g.history.reduce((sum, h) => sum + theirSales(g, h), 0);
  const what = came ? `Added ${percent(adds)} at first, and ${money(sold)} of sales in all. You paid ${money(C.sellerPrice)}`
    : `Its customers would have added ${percent(adds)}. You ${g.buyout ? "never got to meet them" : "let it go"}`;
  return `<div><dt>${NAME}</dt><dd>${what}</dd></div>`;
}

/** What buying it had to do with a company running out of money soon after, for the end screen. Otherwise empty. */
export const buyoutInClosing = (g: Game) =>
  (g.buyout && g.quarter - g.buyout.bought <= 2 ? ` You'd bought ${NAME} for ${money(C.sellerPrice)} ${g.quarter === g.buyout.bought ? "that same quarter" : `${inWords(g.quarter - g.buyout.bought)} quarter${g.quarter - g.buyout.bought > 1 ? "s" : ""} earlier`}.` : "");
