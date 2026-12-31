/** Pictures of the player's machines, small enough to stand in a line of text: one for each they own, and how all the compute there is compares with what customers need. */
import { CONFIG as C } from "../sim/config.ts";
import { arrivalOf, arrivedCentres, arrivedClusters, centreWillGive, chipsComing, chipsIn, chipsReady, comingCentres, dealCompute, dealGave, freeCompute, needFor, poolLeft, promised, rentLeft } from "../sim/game.ts";
import type { Centre, Game } from "../sim/game.ts";
import { compute, listed, people, percent, quarterName } from "./format.ts";

/** The most clusters drawn one by one. Past that the number says it. */
const MOST = 6;

const svg = (w: number, inside: string, cls = "") => `<svg class="${cls}" width="${w}" height="20" viewBox="0 0 ${w} 20" aria-hidden="true">${inside}</svg>`;

/** A cabinet, or the space marked out for one that's on its way. */
const cabinet = (here: boolean) => svg(12, here
  ? `<rect class="ours" x="1" y="4" width="10" height="15"/>${[7, 11, 15].map((y) => `<path class="slot" d="M3 ${y}h6"/><path class="light" d="M8 ${y}h1"/>`).join("")}`
  : `<rect class="space" x="1" y="4" width="10" height="15"/>`);

/** A data centre, wider the bigger it is. While it's going up only as much of it stands as there is, inside the outline of the rest, with a crane over it. */
function hall(size: number, built: number): string {
  const step = C.centreSizes.indexOf(size), w = 22 + 12 * Math.max(0, step), tall = 13 * built;
  if (built < 1) return svg(w + 8, `<rect class="space" x="1" y="6" width="${w - 2}" height="13"/><rect class="shell" x="1" y="${19 - tall}" width="${w - 2}" height="${tall}"/><path class="crane" d="M${w + 3} 19V2M${w + 6} 3H${w - 10}M${w - 7} 3v4"/>`);
  const windows = Array.from({ length: Math.floor((w - 4) / 5) }, (_, i) => `<path class="window" d="M${4 + i * 5} 9.5v2.5M${4 + i * 5} 14v2.5"/>`).join("");
  return svg(w, `<rect class="ours" x="1" y="6" width="${w - 2}" height="13"/>${windows}`);
}

/** A chip of the player's own, with the cat's paw print on it, or the outline of one that's being designed. */
const chip = (here: boolean) => svg(18, here
  ? `<path class="pins" d="M6 2v17M9 2v17M12 2v17M1 7.5h16M1 10.5h16M1 13.5h16"/><rect class="gold" x="3" y="4.5" width="12" height="12"/><g class="paw"><ellipse cx="9" cy="12.3" rx="2.6" ry="2"/><circle cx="5.9" cy="9.6" r="1"/><circle cx="7.9" cy="7.9" r="1"/><circle cx="10.1" cy="7.9" r="1"/><circle cx="12.1" cy="9.6" r="1"/></g>`
  : `<rect class="space" x="3" y="4.5" width="12" height="12"/>`);

/** Every machine the player has paid for, those that are here before those that aren't, and any chips of their own. `due` says what's still to pay on a data centre. */
export function fleet(g: Game, gives: { clusters: number; centre: (c: Centre) => number }, due: (c: Centre) => string): string {
  const here = arrivedClusters(g).length, coming = g.clusters.length - here, chips = chipsIn(g), designing = chipsComing(g);
  const row = (n: number, there: boolean) => cabinet(there).repeat(Math.min(n, MOST));
  // With much to show, the pictures stand for these words. They're still there for a screen reader, and by pointing.
  const item = (picture: string, kind: string, rest: string) => `<li data-tip="${kind}">${picture} <span class="kind">${kind}</span> ${rest}</li>`;
  const items = [
    here && item(row(here, true), people(here, "cluster"), `<b>${compute(gives.clusters)}</b>`),
    coming && item(row(coming, false), here ? `${coming} more` : people(coming, "cluster"), `in ${quarterName(g.quarter + 1)}`),
    ...arrivedCentres(g).map((c) => item(hall(c.size, 1), "Data centre", `<b>${compute(gives.centre(c))}</b>`)),
    ...comingCentres(g).map((c) => item(hall(c.size, (g.quarter - c.ordered) / C.centreDelay), "Data centre", `<b>${compute(centreWillGive(g, c))}</b> in ${quarterName(arrivalOf(c))}, ${due(c)} due`)),
    chips && item(chip(true), "Own chips", `<b>+${percent(C.chipDesigns[chips.design].boost)}</b>`),
    designing && item(chip(false), "Own chips", `in ${quarterName(chipsReady(designing))}${C.chipDesigns[designing.design].chance === 1 ? "" : ", with luck"}`),
  ];
  return `<ul class="fleet" aria-label="Machines of your own">${items.filter(Boolean).join(" ")}</ul>`;
}

/**
 * A bar of all the compute still to be had this quarter, in the colours the office gives it: orange for the player's own. A mark shows how
 * far customers and promises would reach into it, and what they need beyond it is red. It goes by last quarter's figures, as the numbers above it do.
 */
export function poolBar(g: Game): string {
  const pool = poolLeft(g), needs = needFor(g) + promised(g), whole = Math.max(pool, needs);
  if (!whole) return "";
  const own = freeCompute(g), deal = dealCompute(g) - dealGave(g), rent = rentLeft(g);
  const part = (cls: string, size: number) => (size > 0 ? `<i class="${cls}" style="width:${((size / whole) * 100).toFixed(2)}%"></i>` : "");
  const from = listed([own > 0 && `${compute(own)} from your own machines`, deal > 0 && `${compute(deal)} from the cloud deal`, rent > 0 && `${compute(rent)} to rent`].filter((x) => x !== false));
  const says = `${from ? `${from}. ` : ""}Customers need ${needs ? compute(needs) : "none"} of it by last quarter's figures${needs > pool ? `, which is ${compute(needs - pool)} too much` : ""}.`;
  return `<div class="pool" role="img" tabindex="0" aria-label="${says}" data-tip="${says}">${part("own", own)}${part("cloud", deal)}${part("rent", rent)}${part("short", needs - pool)}${needs ? `<s style="left:${((needs / whole) * 100).toFixed(2)}%"></s>` : ""}</div>`;
}
