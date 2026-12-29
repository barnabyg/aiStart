/** What the player is told about the risks of a run before it starts, ending one early, and what a finished one shows. */
import { CONFIG as C } from "../sim/config.ts";
import type { Family, Modality } from "../sim/config.ts";
import { betsCompany, booked, comingCentres, computePrice, killRefund, leap, rentFor, runway, sources, spikeChance, untilPaid } from "../sim/game.ts";
import type { Game, Job, TrainingRun } from "../sim/game.ts";
import { compute, money, percent, quarterName, quarters, score } from "./format.ts";
import { modelWord, onWhat } from "./modalities.ts";

/** How likely a run is to spike, and why if that's more than usual. */
export function spikeLine(g: Game, m: Modality, size: number): string {
  const chance = percent(spikeChance(g, size, m));
  if (chance === percent(C.spikeChance)) return `Spike chance ${chance}.`;
  const { times, untried } = leap(g, size, m);
  // Short enough for one line of the Train panel.
  const than = untried ? `the smallest run${onWhat(m)}` : "the biggest you've finished";
  return `Spike chance ${chance}: ${Number(times.toFixed(times < 10 ? 1 : 0))} times ${than}.`;
}

/** What an experiment or a run of this size would cost today, on one line. `priceNote` says which way that's going. */
export function rentLine(g: Game, size: number, machines = false): string {
  const rent = rentFor(g, size, machines);
  const { deal, own, rented } = sources(g, size, machines);
  if (!rent) return `Rent today: <b>nothing</b>, as ${!deal ? "your machines can do it all" : own ? "the cloud deal and your machines can do it all" : "the cloud deal covers it"}.`;
  // With machines or the deal on it, how much is left for the market to do. There's only room for one line.
  return `Rent ${own || deal ? `for ${compute(rented)}` : "today"}: <b>${money(rent)}</b>${g.quarter === 1 ? "" : `, at ${percent(computePrice(g))} of the ${quarterName(1)} price`}.`;
}

/** A rent in the middle of a sentence, as your own machines may leave none to pay. */
export const rentWords = (rent: number) => (rent ? money(rent) : "no rent");

/** What the button that starts a run says. */
export const trainLabel = (g: Game, m: Modality, family: Family, size: number, machines = false) =>
  betsCompany(g, size, machines) ? "Bet the company" : `Train ${family}${onWhat(m)} for ${rentWords(rentFor(g, size, machines))}`;

/** The cash and the runway of a company that has just paid for something. */
export const leavesIn = (after: Game) =>
  `Leaves ${money(after.cash)}: ${quarters(runway(after)).toLowerCase()}${runway(after) === Infinity ? "" : " of runway"}.`;

/** The cash and the runway that spending this much leaves. */
export const leaves = (g: Game, cost: number) => leavesIn({ ...g, cash: g.cash - cost });

/** The same for an experiment or a run, which can also take machines away from customers. It's put more plainly for a run that bets the company. */
export function whatItLeaves(g: Game, size: number, machines = false, kind: Job = "train"): string {
  const after = booked(g, size, machines);
  if (kind === "test" || !betsCompany(g, size, machines)) return leavesIn(after);
  // While a data centre is still to be paid for, it may only be a bet because of that, however long the runway sounds.
  const left = runway(after), wait = untilPaid(after), yours = `your data centre${comingCentres(after).length > 1 ? "s" : ""}`;
  const paying = !wait ? "" : left < wait ? `, so you couldn't pay for ${yours}` : `, ${ofThem(left - wait)} after paying for ${yours}`;
  return `<b class="bad">If it fails, the ${money(after.cash)} left lasts ${quarters(left)}${paying}.</b>`;
}

/** How much of a runway comes after something that has to be paid for first: "just 1.1 of them". */
export const ofThem = (left: number) => `${left.toFixed(1) === "0.0" ? "none" : `just ${left.toFixed(1)}`} of them`;

/** What the button that kills a run says. */
export const killChoice = (run: TrainingRun) => !run.rent
  ? `Kill the run<small>${run.byDeal ? "None of it was rented, so there's nothing" : "Your machines did it all, so there's no rent"} to recover. You keep the forecast.</small>`
  : `Kill the run, recover ${money(killRefund(run))}<small>Half of what's unspent. You keep the forecast.</small>`;

/** What a run that has just been killed or lost added to the evidence. */
export function forecastKept(g: Game): string {
  const e = g.evidence.at(-1)!;
  const [size, counts] = [compute(e.size), compute(e.effective)];
  return `The evidence board keeps its last forecast: ${e.family}${onWhat(e.modality)}, ${score(e.reading)} ±${e.margin} at ${counts === size ? size : `what counts as ${counts}`}.`;
}

/** What to say once a run has been killed or lost. */
export function unfinishedNews(g: Game): string {
  const { kind, refund, run } = g.lastRun!;
  const back = !run.rent ? (kind === "killed" ? "You killed the run. There was no rent to recover." : `The run was lost, and ${run.byDeal ? "the compute that went into it" : "your machines' quarter"} with it.`)
    : kind === "killed" ? `You killed the run and recovered ${money(refund)}, half of what was unspent.` : `The run was lost, and none of its ${money(run.rent)} came back.`;
  return `${back} ${forecastKept(g)}`;
}

const timesTheSize = (ratio: number) =>
  Math.abs(ratio - 1) < 0.05 ? "The same size as"
  : Math.abs(ratio - 2) < 0.05 ? "Twice the size of"
  : Math.abs(ratio - 0.5) < 0.02 ? "Half the size of"
  : ratio < 1 ? `${percent(ratio)} of the size of` : `${Number(ratio.toFixed(1))} times the size of`;

/** What a different size did for the run that has just finished, next to the last one to finish in its modality. Empty if it was the first. */
export function comparedWithLast(g: Game): string {
  const finished = g.evidence.filter((e) => e.kind === "run");
  const now = finished.at(-1);
  const before = finished.filter((e) => e.modality === now?.modality).at(-2);
  if (!now || !before) return "";
  const points = Math.round(Math.abs(now.reading - before.reading));
  const change = points ? `${points} ${points === 1 ? "point" : "points"} ${now.reading > before.reading ? "better" : "worse"}` : "about the same score";
  const wasted = g.lastRun?.run.rolledBackAt ? " after the rollback" : "";
  // The same compute can come to more than it did, for one thing because of efficient training.
  const gained = now.effective / now.size / (before.effective / before.size);
  const times = timesTheSize(now.effective / before.effective);
  return `${wasted || Math.abs(gained - 1) < 0.02 ? times : `Counts as ${times[0]!.toLowerCase()}${times.slice(1)}`} your last ${modelWord(g, now.modality).replace("model", "run")}${wasted}, ${change}.${before.family === now.family ? "" : ` That one was ${before.family}, so size isn't the only difference.`}`;
}
