/** What the player is told about the risks of a run before it starts, ending one early, and what a finished one shows. */
import { CONFIG as C } from "../sim/config.ts";
import type { Family, Modality } from "../sim/config.ts";
import { betsCompany, computePrice, killRefund, leap, rentFor, runway, spikeChance } from "../sim/game.ts";
import type { Game, TrainingRun } from "../sim/game.ts";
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

/** What an experiment or a run of this size would cost today, and which way the price of compute is going. */
export function rentLine(g: Game, size: number): string {
  const price = g.quarter === 1 ? "" : `, at ${percent(computePrice(g))} of the ${quarterName(1)} price`;
  const falls = g.quarter === C.quarters ? "" : ` ${price ? "It" : "The price"} falls ${percent(C.computePriceFall)} a quarter.`;
  return `Rent today: <b>${money(rentFor(g, size))}</b>${price}.${falls}`;
}

/** What the button that starts a run says. */
export const trainLabel = (g: Game, m: Modality, family: Family, size: number) =>
  betsCompany(g, size) ? "Bet the company" : `Train ${family}${onWhat(m)} for ${money(rentFor(g, size))}`;

/** The cash and the runway that spending this much leaves. */
export const leaves = (g: Game, cost: number) =>
  `Leaves ${money(g.cash - cost)}: ${quarters(runway(g, g.cash - cost)).toLowerCase()}${runway(g) === Infinity ? "" : " of runway"}.`;

/** The same for a run, put more plainly when it bets the company. */
export function whatItLeaves(g: Game, size: number): string {
  if (!betsCompany(g, size)) return leaves(g, rentFor(g, size));
  const left = g.cash - rentFor(g, size);
  return `<b class="bad">If it fails, the ${money(left)} left lasts ${quarters(runway(g, left))}.</b>`;
}

/** What the button that kills a run says. */
export const killChoice = (run: TrainingRun) =>
  `Kill the run, recover ${money(killRefund(run))}<small>Half of what's unspent. You keep the forecast.</small>`;

/** What a run that has just been killed or lost added to the evidence. */
export function forecastKept(g: Game): string {
  const e = g.evidence.at(-1)!;
  const [size, counts] = [compute(e.size), compute(e.effective)];
  return `The evidence board keeps its last forecast: ${e.family}${onWhat(e.modality)}, ${score(e.reading)} ±${e.margin} at ${counts === size ? size : `what counts as ${counts}`}.`;
}

/** What to say once a run has been killed or lost. */
export function unfinishedNews(g: Game): string {
  const { kind, refund, run } = g.lastRun!;
  const back = kind === "killed" ? `You killed the run and recovered ${money(refund)}, half of what was unspent.` : `The run was lost, and none of its ${money(run.rent)} came back.`;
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
  return `${timesTheSize(now.effective / before.effective)} your last ${modelWord(g, now.modality).replace("model", "run")}${wasted}, ${change}.${before.family === now.family ? "" : ` That one was ${before.family}, so size isn't the only difference.`}`;
}
