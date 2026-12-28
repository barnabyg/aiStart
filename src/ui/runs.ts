/** What the player is told about ending a run early. */
import { killRefund } from "../sim/game.ts";
import type { Game, TrainingRun } from "../sim/game.ts";
import { money, score } from "./format.ts";
import { onWhat } from "./modalities.ts";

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
