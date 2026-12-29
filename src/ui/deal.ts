/** What the player is told about the cloud deal: what it asks and gives before it's signed, how long it has left, and when it's over. */
import { CONFIG as C } from "../sim/config.ts";
import { dealCompute, dealDates, dealGave, stakeAfterDeal } from "../sim/game.ts";
import type { Game } from "../sim/game.ts";
import { inWords } from "../sim/words.ts";
import { compute, percent, quarterName } from "./format.ts";

const amount = () => compute(C.dealCompute);

/** The offer in full, and plainly if the game would end before the deal does. */
export function offerLine(g: Game): string {
  const { first, last, quarters } = dealDates(g.quarter);
  const dates = quarters === 1 ? `one quarter, ${quarterName(first)}` : `${inWords(quarters)} quarters, ${quarterName(first)} to ${quarterName(last)}`;
  const short = quarters < C.dealQuarters ? ` <b class="bad">It's a ${inWords(C.dealQuarters)}-quarter deal, but the game ends after ${inWords(quarters)}.</b>` : "";
  return `A cloud giant offers ${amount()} of compute a quarter for ${dates}, with no rent to pay. It wants ${percent(C.dealShare)} of the company, which would take your share from ${percent(g.stake)} to ${percent(stakeAfterDeal(g))}. Runs take it before anything you rent, and customers get the rest. What's left over each quarter is lost. You can't sell the deal or end it early.${short}`;
}

/** The first and last quarters in which a deal that's been signed gives its compute. */
const datesOf = (g: Game) => dealDates(g.deal!.signed);

/** What to say once it's signed. */
export const signedNews = (g: Game) => `You've signed, and own ${percent(g.stake)}. The cloud deal gives ${amount()} of compute a quarter from ${quarterName(datesOf(g).first)} to the end of ${quarterName(datesOf(g).last)}.`;

/** What the view of compute says of it, in a few words, as there's no room there for another line. Empty without a deal, or once it's over. */
export function dealView(g: Game): string {
  if (!g.deal || g.quarter > dealDates(g.deal.signed).last) return "";
  const used = dealGave(g), { first, last } = datesOf(g);
  return `<p>Cloud deal: <b>${amount()}</b>${used ? `, ${compute(used)} in use,` : ""} ${g.quarter < first ? `${quarterName(first)} ` : ""}to ${quarterName(last)}.</p>`;
}

/** What to say when a quarter that was the deal's last has ended. Otherwise empty. */
export const dealOver = (before: Game, after: Game) =>
  dealCompute(before) && !dealCompute(after) ? `The cloud deal is over, and its ${amount()} of compute a quarter has gone with it.` : "";
