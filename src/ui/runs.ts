/** What the player is told about ending a run early, and about what a finished one shows. */
import { killRefund } from "../sim/game.ts";
import type { Game, TrainingRun } from "../sim/game.ts";
import { money, percent, score } from "./format.ts";
import { modelWord, onWhat } from "./modalities.ts";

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
