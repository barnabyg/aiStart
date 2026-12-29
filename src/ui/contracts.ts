/** What the player is told about big customers' contracts: what one asks and pays, what's promised, what would break it, and what they all came to. */
import { CONFIG as C } from "../sim/config.ts";
import { CUSTOMERS } from "../sim/customers.ts";
import { contractsIn, feesPaid, lastOfContract, needFor, noSigning, offerNow, penaltyOn, poolLeft, promised, signingMakes, wouldBreak } from "../sim/game.ts";
import type { Contract, Game, Offer } from "../sim/game.ts";
import { inWords } from "../sim/words.ts";
import { compute, listed, money, quarterName } from "./format.ts";

/** Whether Sign belongs among the actions. Every quarter brings an offer, so it stays once one's been signed, until the last. */
export const canSign = (g: Game) => g.quarter >= C.offersFrom && (g.quarter < C.quarters || !!offerNow(g));

/** What the list of actions says of this quarter's offer, so that it needn't be opened to be judged. Empty without one. */
export function offerBlurb(g: Game): string {
  const offer = offerNow(g);
  return offer ? `${money(offer.fee)} a quarter for ${compute(offer.size)} of compute` : "";
}

/** How long an offer would last if it were signed now. */
function lasts(g: Game, offer: Offer): string {
  const last = lastOfContract({ ...offer, signed: g.quarter }), quarters = last - g.quarter + 1;
  if (quarters === 1) return "for this quarter only, as the game then ends";
  return `for ${inWords(quarters)} quarters, this one to ${quarterName(last)}${quarters < offer.quarters ? ", when the game ends" : ""}`;
}

/** Who's asking and what they have to say for themselves, what they'd pay and want, the compute it takes next to what there is, and what it does to this quarter's cash once everything it costs is counted. Empty without an offer. */
export function offerTerms(g: Game): string {
  const offer = offerNow(g);
  if (!offer) return "";
  const { customer, size, fee, score } = offer, given = promised(g), need = needFor(g), makes = signingMakes(g);
  return `<p class="quiet"><b>${customer}</b> is asking. ${CUSTOMERS[customer]}</p>
    <p>It pays <b>${money(fee)} a quarter</b> for <b>${compute(size)}</b> of compute, ${lasts(g, offer)}. It wants a text model that scores at least ${score}.</p>
    <p>You have ${compute(poolLeft(g))} of compute left${given ? `, with ${compute(given)} of it promised already` : ""}. Your other customers needed ${need ? compute(need) : "none"} last quarter. Signing ${makes < 0 ? "costs" : "adds"} about ${money(Math.abs(makes))} this quarter, by last quarter's figures.</p>`;
}

/** What breaking the offer's terms costs, and who cares about its fees. Without an offer, why there's nothing to sign. */
export function contractLine(g: Game): string {
  const offer = offerNow(g);
  if (!offer) return noSigning(g)!;
  return `If a quarter ends without all of that left, you've broken the contract: you get no fee, <b>pay ${money(penaltyOn([{ ...offer, signed: g.quarter }]))}</b> and lose the rest. You can't end it early. The board counts fees as sales, but investors ignore them, as they won't last.`;
}

const names = (contracts: Contract[]) => listed(contracts.map((c) => c.customer));
/** "the contract with Halfway Airlines", or "the contracts with" them all. */
const contractWith = (contracts: Contract[]) => `the contract${contracts.length > 1 ? "s" : ""} with ${names(contracts)}`;

/** What an experiment or a run of this size would break, and what that costs. Empty if every promise would be kept. */
export function breaksLine(g: Game, size = 0): string {
  const broken = wouldBreak(g, size);
  return broken.length ? `Breaks ${contractWith(broken)}, which costs ${money(penaltyOn(broken))} and the rest of ${broken.length > 1 ? "their" : "its"} fees.` : "";
}

/** The same in a few words, for a screen reader to say as the size changes. */
export function breaksWords(g: Game, size: number): string {
  const broken = wouldBreak(g, size);
  return broken.length ? `, breaks ${contractWith(broken)}` : "";
}

/** What to say once one has been signed. */
export function contractNews(g: Game): string {
  const c = g.contracts.at(-1)!;
  return `You've signed. ${c.customer} pays ${money(c.fee)} a quarter for ${compute(c.size)} of compute, to the end of ${quarterName(lastOfContract(c))}.`;
}

/** The compute promised this quarter and when the last of it ends, for the view of compute, which has no room to say who to until it's pointed at. Empty with nothing promised, or nothing that can be kept. */
export function promisedFigure(g: Game): string {
  const broken = wouldBreak(g), kept = contractsIn(g).filter((c) => !broken.includes(c));
  if (!kept.length) return "";
  const each = kept.map((c) => `${c.customer}: ${compute(c.size)} to ${quarterName(lastOfContract(c))}, for ${money(c.fee)} a quarter`).join(". ");
  const until = broken.length ? "" : ` to ${quarterName(Math.max(...kept.map(lastOfContract)))}`;
  return `<b class="hint promised" tabindex="0" role="note" aria-label="${each}" data-tip="${each}">${compute(kept.reduce((sum, c) => sum + c.size, 0))}</b>${until}`;
}

/** That a promise is about to be broken, for the same place. Empty if none is. */
export function aboutToBreak(g: Game): string {
  const broken = wouldBreak(g);
  return broken.length ? `<p class="bad">You're about to break ${broken.length > 1 ? `${inWords(broken.length)} contracts` : contractWith(broken)}, for ${money(penaltyOn(broken))}.</p>` : "";
}

const NONE = { fees: 0, cost: 0, penalties: 0 };
const lastCame = (g: Game) => g.history.at(-1)?.contracts ?? NONE;

/** What contracts came to in the quarter that has just closed, for its summary: the fees, what serving them would cost to rent, and any penalty. */
export function feesLines(g: Game): string {
  const { fees, cost, penalties } = lastCame(g);
  return [
    fees && `<span class="up">+${money(fees)} from contracts</span>`, cost && `<span class="down">${money(-cost)} serving them</span>`,
    penalties && `<span class="down">${money(-penalties)} for breaking a promise</span>`,
  ].filter(Boolean).join(" ");
}

/** What that leaves, for taking out of the rest of the quarter's figures. */
export function feesLeft(g: Game): number {
  const { fees, cost, penalties } = lastCame(g);
  return fees - cost - penalties;
}

const brokenLast = (g: Game) => g.contracts.filter((c) => c.broken === g.history.at(-1)?.quarter);

/** What to say about promises broken as a quarter ended. Empty if none were. */
export function brokenNews(g: Game): string {
  const broken = brokenLast(g);
  return broken.length ? `<b class="bad">You hadn't the compute you'd promised, and broke ${contractWith(broken)}. That cost ${money(penaltyOn(broken))}.</b>` : "";
}

/** What to say about any that ran their course as it ended. Empty if none did, or if the game is over too. */
export function servedNews(g: Game): string {
  const over = g.contracts.filter((c) => !c.broken && lastOfContract(c) === g.history.at(-1)?.quarter);
  return g.outcome || !over.length ? "" : `The contract${over.length > 1 ? "s" : ""} with ${names(over)} ${over.length > 1 ? "are" : "is"} over, and nobody had to call a lawyer.`;
}

/** What to add to a price from investors while contracts pay. Otherwise empty. */
export const investorsIgnore = (g: Game) => (feesPaid(g) ? ` Investors ignore the ${money(feesPaid(g))} that contracts paid last quarter, as it won't last. The board counts it.` : "");

/** What contracts had to do with the final score, for the end screen. Empty if none paid in the last quarter. */
export const feesInScore = (g: Game) => (feesPaid(g) ? ` You keep the ${money(feesPaid(g))} that contracts paid last quarter, but it adds nothing to what the company is worth, as investors know it won't last.` : "");

/** What a broken promise had to do with a company running out of money, for the end screen. Empty if it had none to pay for. */
export function promiseInClosing(g: Game): string {
  const broken = brokenLast(g);
  return broken.length ? ` That was after ${money(penaltyOn(broken))} for breaking ${contractWith(broken)}.` : "";
}

/** What they came to over the whole game, for when it's over. Empty if none was signed. */
export function contractsTruth(g: Game): string {
  if (!g.outcome || !g.contracts.length) return "";
  const paid = g.history.reduce((sum, h) => sum + (h.contracts?.fees ?? 0), 0), broken = g.contracts.filter((c) => c.broken);
  return `<div><dt>Contracts</dt><dd>Signed ${g.contracts.length}, which paid ${paid ? money(paid) : "nothing"}. ${broken.length ? `Broke ${broken.length}, which cost ${money(penaltyOn(broken))}` : "Broke none"}</dd></div>`;
}
