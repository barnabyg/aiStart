/** What the player is told about the risks of a run before it starts, and about ending one early. */
import { CONFIG as C } from "../sim/config.ts";
import type { Family, Modality } from "../sim/config.ts";
import { betsCompany, killRefund, leap, runway, spikeChance } from "../sim/game.ts";
import type { Game, TrainingRun } from "../sim/game.ts";
import { money, percent, quarters, score } from "./format.ts";
import { onWhat } from "./modalities.ts";

/** How likely a run is to spike, and why if that's more than usual. */
export function spikeLine(g: Game, m: Modality, budget: number): string {
  const chance = percent(spikeChance(g, budget, m));
  if (chance === percent(C.spikeChance)) return `Spike chance ${chance}.`;
  const { times, untried } = leap(g, budget, m);
  const than = untried ? `the smallest run and you've tried nothing bigger${onWhat(m)}` : `your biggest experiment or finished run${onWhat(m)} so far`;
  return `Spike chance ${chance}, as it's ${Number(times.toFixed(times < 10 ? 1 : 0))} times ${than}.`;
}

/** What the button that starts a run says. */
export const trainLabel = (g: Game, m: Modality, family: Family, budget: number) =>
  betsCompany(g, budget) ? "Bet the company" : `Train ${family}${onWhat(m)} for ${money(budget)}`;

/** The cash and the runway that spending this much leaves. */
export const leaves = (g: Game, cost: number) =>
  `Leaves ${money(g.cash - cost)}: ${quarters(runway(g, g.cash - cost)).toLowerCase()}${runway(g) === Infinity ? "" : " of runway"}.`;

/** The same for a run, put more plainly when it bets the company. */
export function whatItLeaves(g: Game, budget: number): string {
  if (!betsCompany(g, budget)) return leaves(g, budget);
  const left = g.cash - budget;
  const lasts = runway(g, left);
  return `<b class="bad">If it fails, the company lasts ${quarters(lasts)} on the ${money(left)} left.${lasts < 1 ? " That won't cover this quarter's costs." : ""}</b>`;
}

/** What the button that kills a run says. */
export const killChoice = (run: TrainingRun) =>
  `Kill the run, recover ${money(killRefund(run))}<small>Half of what's unspent. You keep the forecast.</small>`;

/** What a run that has just been killed or lost added to the evidence. */
export function forecastKept(g: Game): string {
  const e = g.evidence.at(-1)!;
  const [paid, counts] = [money(e.cost), money(e.effective)];
  return `The evidence board keeps its last forecast: ${e.family}${onWhat(e.modality)}, ${score(e.reading)} ±${e.margin} at ${counts === paid ? paid : `what counts as ${counts}`}.`;
}

/** What to say once a run has been killed or lost. */
export function unfinishedNews(g: Game): string {
  const { kind, refund, run } = g.lastRun!;
  const back = kind === "killed" ? `You killed the run and recovered ${money(refund)}, half of what was unspent.` : `The run was lost, and none of its ${money(run.budget)} came back.`;
  return `${back} ${forecastKept(g)}`;
}
