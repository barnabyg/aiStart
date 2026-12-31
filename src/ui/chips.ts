/** What the player is told about designing chips of their own: what each design would do and how likely it is to, when it's ready, and how it turned out. */
import { CONFIG as C } from "../sim/config.ts";
import type { ChipDesign } from "../sim/config.ts";
import { apply, blocked, chipsComing, chipsIn, chipsReady, chipsWould, needFor, noChips, whenBuilt } from "../sim/game.ts";
import type { Chips, Game } from "../sim/game.ts";
import { inWords } from "../sim/words.ts";
import { compute, listed, money, percent, quarterName } from "./format.ts";
import { leavesIn } from "./runs.ts";

const more = (design: ChipDesign) => percent(C.chipDesigns[design].boost);
const sure = (design: ChipDesign) => C.chipDesigns[design].chance === 1;
const named = (design: ChipDesign) => design[0]!.toUpperCase() + design.slice(1);
const failed = (g: Game) => g.chips?.filter((c) => c.works === false) ?? [];

/** Whether it belongs among the actions: once there's anyone to design them, until there are some or it's too late. */
export const canChips = (g: Game) => !noChips(g);

/** What the row says while it's closed. */
export const chipsBlurb = (g: Game) => (failed(g).length ? "Have another go at your own" : "Make your machines do more");

/** One design to choose. */
export const chipsLabel = (design: string) =>
  `<b>${named(design as ChipDesign)}</b> <small>${more(design as ChipDesign)} more${sure(design as ChipDesign) ? ", certain" : " or nothing"}</small>`;

/** What this design would cost, do and leave, and how likely it is to do it. */
export function chipsLine(g: Game, design: ChipDesign): string {
  const ready = g.quarter + C.chipsDelay, left = C.quarters - ready + 1;
  const odds = sure(design) ? "They're certain to work." : `<b>There's a ${percent(C.chipDesigns[design].chance)} chance they work. If they don't, you get nothing.</b>`;
  const time = `They're ready in ${quarterName(ready)}, ${left === 1 ? "the last quarter there is" : `with ${inWords(left)} quarters left to earn that back`}.`;
  const after = blocked(g, { type: "chips", design }) ? "" : leavesIn(apply(g, { type: "chips", design }));
  return `Costs ${money(C.chipsPrice)} now. ${time} ${odds} ${whatTheyWouldDo(g, design)} ${after}`;
}

/** What they'd do for the machines there are, and whether customers should need it by the time they're ready. Which rate usage grows at is the player's to work out, so the need is a range. */
function whatTheyWouldDo(g: Game, design: ChipDesign): string {
  if (!g.clusters.length && !g.centres.length) return `Every machine you own would give ${more(design)} more compute. <b class="bad">You don't own any.</b>`;
  const { gives, without, save, serve } = chipsWould(g, design);
  const does = [save >= 1 && `save ${money(save)} a quarter`, serve >= 1 && `serve customers you'd turn away, worth ${money(serve)} of sales`].filter((x) => x !== false);
  const { pool, least, most } = whenBuilt(g, C.chipsDelay);
  const later = needFor(g) ? ` By ${quarterName(g.quarter + C.chipsDelay)} the same sales will need ${compute(least)} to ${compute(most)}, and you could get ${compute(pool)} without them.` : "";
  return `Your machines${g.centres.length || g.clusters.some((c) => c.bought === g.quarter) ? ", with any on order," : ""} would give <b>${compute(gives)} of compute a quarter instead of ${compute(without)}</b>. Here now, that would ${does.length ? does.join(" and ") : "save nothing more"}.${later}`;
}

/** What the button says. */
export const chipsButton = (design: ChipDesign) => `${sure(design) ? "Design" : "Bet on"} ${design} chips for ${money(C.chipsPrice)}`;

/** What to say once a design has been paid for. */
export const designingNews = (g: Game) => `Your chips will be ready in ${quarterName(chipsReady(chipsComing(g)!))}. The drawings are on the big table. Keep the door shut.`;

/** The design that came back as this quarter began, if one did. */
const back = (g: Game) => g.chips?.find((c) => chipsReady(c) === g.quarter);

/** What to say in the quarter that some come back and work. Empty in any other. */
export function chipsWorkNews(g: Game): string {
  const c = back(g);
  return c?.works ? `Your ${c.design} chips work. Every machine you own now gives ${more(c.design)} more compute.` : "";
}

/** The same for some that don't. */
export function chipsFailedNews(g: Game): string {
  const c = back(g);
  return !c || c.works ? "" : `Your ${c.design} chips don't work. That's ${money(C.chipsPrice)} of very small coasters.${canChips(g) ? " You could pay to try again." : ""}`;
}

/** How each design turned out, for when it's over. Empty without any. */
export function chipsTruth(g: Game): string {
  if (!g.outcome || !g.chips) return "";
  const came = g.chips.map((c) => `${named(c.design)}: ${unfinished(g, c) ? "never finished" : c.works ? `${more(c.design)} more from ${quarterName(chipsReady(c))}` : "didn't work"}`);
  return `<div><dt>Chips</dt><dd>Cost ${money(g.chips.length * C.chipsPrice)}. ${came.join(". ")}</dd></div>`;
}

const unfinished = (g: Game, c: Chips) => chipsReady(c) > g.quarter;

/** What chips had to do with a company running out of money, for the end screen. Empty without any. */
export function chipsInClosing(g: Game): string {
  if (!g.chips) return "";
  const how = listed([failed(g).length > 0 && "didn't work", chipsComing(g) && "were never finished", chipsIn(g) && "worked"].filter((x) => typeof x === "string"));
  return ` You'd spent ${money(g.chips.length * C.chipsPrice)} on chips that ${how}.`;
}
