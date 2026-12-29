/**
 * What the player is told about the compute that serving customers takes: how much there is, how much they needed last
 * quarter, and the rules for how both grow. Which of the three rates is theirs is for them to work out, and is said only
 * when it's over. Until a quarter ends, everything here goes by the last one.
 */
import { CONFIG as C } from "../sim/config.ts";
import type { ProductId } from "../sim/config.ts";
import { appetite, contracted, contractsIn, dealGave, limited, machinesWorked, needFor, poolLeft, promised, rentLimit, shortfall, turnedAwayInAll, wouldBreak } from "../sim/game.ts";
import type { Game, Shortfall } from "../sim/game.ts";
import { inWords } from "../sim/words.ts";
import { aboutToBreak, breaksLine, breaksWords, promisedFigure } from "./contracts.ts";
import { dealView } from "./deal.ts";
import { machinesLine, machinesView } from "./machines.ts";
import { compute, money, percent, portion, quarterName } from "./format.ts";

const rates = C.usageRates.map(percent).join(", ").replace(/, ([^,]*)$/, " or $1");
const growth = percent(C.rentLimitGrowth);
const warning = () => `From ${quarterName(C.usageFrom)} you can rent at most ${compute(C.rentLimit)} a quarter, for runs and customers together. That grows ${growth} a quarter. What the same sales need grows faster.`;
const usageRule = `The same sales need ${rates} more. Nobody says which.`;
/**
 * The rules for how the limit and usage grow. The cloud deal, data centres and contracts need the room, so with any of those on
 * show the rules are a hover or a tab away. They're read out in full to a screen reader.
 */
function rule(g: Game): string {
  const most = `You can rent ${compute(rentLimit(g.quarter))}`;
  if (!dealView(g) && !g.centres.length && !contractsIn(g).length) return `${most} this quarter, and ${growth} more each quarter. ${usageRule}`;
  const all = `You can rent ${growth} more each quarter. ${usageRule}`;
  return `${most}. <span class="hint" tabindex="0" role="note" aria-label="${all}" data-tip="${all}">How needs grow</span>.`;
}

/** What the customers of everything still on sale needed in the quarter just ended, and how that compares with the one before it if nothing has changed since. */
function needed(g: Game): string {
  const need = needFor(g);
  if (!need) return "<b>none</b>";
  const [before, last] = [g.history.at(-2)?.need, g.history.at(-1)?.need];
  const grew = before && last && Math.abs(need / last - 1) < 1e-9 ? last / before - 1 : null;
  return `<b>${compute(need)}</b>${grew === null ? "" : percent(grew) === percent(0) ? ", much as before" : `, ${grew > 0 ? "up" : "down"} ${percent(Math.abs(grew))}`}`;
}

/** One figure to a `div`. There should never be more than three, or four while anything is promised. The first less those between is always the last. */
const figure = (name: string, value: string, cls = "") => `<div><dt>${name}</dt> <dd${cls && ` class="${cls}"`}>${value}</dd></div>`;

/**
 * The compute there is, what's promised to big customers if anything is, what the rest need and what that leaves. Before it's limited there's only the warning that it
 * will be, and before that only what the player's own machines give, if they have any. It's brief, as the evidence board
 * below needs the room.
 */
export function computeView(g: Game, selling = false, sellingCentre = false): string {
  if (g.quarter < C.limitNotice) return machinesView(g, selling);
  const sheet = (inside: string) => `<section class="sheet owned compute"><h2 id="compute" tabindex="-1">Compute</h2>
    ${[inside, dealView(g), machinesLine(g, selling, sellingCentre)].filter(Boolean).join(" ")}</section>`;
  if (!limited(g)) return sheet(`<p class="quiet">${warning()}</p>`);
  const { share } = shortfall(g);
  // A promise that's about to be broken takes no compute.
  const given = promised(g) - wouldBreak(g).reduce((sum, c) => sum + c.size, 0), toWhom = promisedFigure(g);
  const left = share ? figure("Turning away", `<b>${portion(share)}</b>`, "bad") : figure("To spare", `<b>${compute(poolLeft(g) - given - needFor(g))}</b>`);
  return sheet(`<dl>${figure(g.rented || dealGave(g) || machinesWorked(g) ? "Pool left" : "Pool", `<b>${compute(poolLeft(g))}</b>`)} ${toWhom ? `${figure("Promised", toWhom)} ` : ""}${figure(toWhom ? "Others needed" : "Customers needed", needed(g))} ${left}</dl>
    ${[aboutToBreak(g), `<p class="quiet">${rule(g)}</p>`].filter(Boolean).join(" ")}`);
}

/** What to know about a product whose customers take more compute than others, before launching it. Empty for any that don't. */
export const appetiteLine = (id: ProductId) => (appetite(id) === 1 ? ""
  : `The same sales take ${inWords(appetite(id))} times the compute of other products, but cost no more.`);

/** What an experiment or a run of this size would do to customers, big and small, and any trouble that would bring. Empty until compute is limited, or with nobody to serve. */
export function turnsAway(g: Game, size: number): string {
  if (!limited(g)) return "";
  const broken = breaksLine(g, size), would = shortfall(g, size);
  if (broken || would.share) return trouble(g, would, broken);
  if (!g.products.length) return "";
  return needFor(g) ? "Leaves enough for every customer, by last quarter's figures." : "Nothing sold last quarter, so there's no telling if that leaves enough for customers.";
}

/** What signing this quarter's offer would do to the customers there are already, or to the promise itself. Empty if there's compute for everyone. */
export function signingTurnsAway(g: Game): string {
  const after = contracted(g), would = shortfall(after);
  if (wouldBreak(after).includes(after.contracts.at(-1)!)) return `<b class="bad">There isn't enough compute left for it this quarter, so you'd break it at once.</b>`;
  return would.share ? `${trouble(after, would)} Signing's effect on cash is then a rougher guess.` : "";
}

function trouble(g: Game, { share, sales, missesTarget, ousts, valuation }: Shortfall, broken = ""): string {
  return `<b class="bad">${[
    broken,
    share && `Turns away ${share > 0.995 ? "all your" : `${portion(share)} of`} customers and about ${money(sales)} of sales, by last quarter's figures.`,
    missesTarget && `That would miss the board's ${money(g.board!.target)} target${ousts ? ", and they'd replace you" : ""}.`,
    valuation && `It's the last quarter, so the company would end up worth about ${money(valuation)} less.`,
  ].filter(Boolean).join(" ")}</b>`;
}

/** The same in a few words, for a screen reader to say as the size changes. Empty if nobody would be. */
export function turnsAwayWords(g: Game, size: number): string {
  const { share } = shortfall(g, size);
  return `${breaksWords(g, size)}${share ? `, turns away ${portion(share)} of customers` : ""}`;
}

/** What to say about a quarter that ended with too little compute. Empty if there was enough. */
export function turnedAwayNews(g: Game): string {
  const { turnedAway, wanted, revenue } = g.history.at(-1)!;
  if (!turnedAway) return "";
  const lost = Object.values(wanted!).reduce((sum, sold) => sum + sold, 0) - revenue;
  return `<b class="bad">You hadn't the compute for everyone, and turned away ${portion(turnedAway)} of customers and ${money(lost)} of sales.</b>`;
}

/** What that came to over the whole game, for when it's over. Empty if it ended before compute was limited. */
export function turnedAwayTruth(g: Game): string {
  if (!g.outcome || !limited(g)) return "";
  const { share, sales } = turnedAwayInAll(g);
  return `<div><dt>Customers</dt><dd>${sales ? `Turned away ${portion(share)} from ${quarterName(C.usageFrom)}, and ${money(sales)} of sales` : "Nobody turned away for want of compute"}</dd></div>`;
}

/** How fast usage really grew, for when the game is over. Empty if it ended before there was any growth. */
export const usageTruth = ({ quarter, outcome, secret: { usageRate } }: Game) =>
  outcome && quarter > C.usageFrom ? `<div><dt>Usage</dt><dd>Grew ${percent(usageRate)} a quarter from ${quarterName(C.usageFrom)}</dd></div>` : "";
