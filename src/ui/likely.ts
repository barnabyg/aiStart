/** How the likely score of a run is put to the player, and how a finished run is compared with the one before. */
import { bestModel, effectiveBudget, frontierAt, likelyScore } from "../sim/game.ts";
import type { Game, Model } from "../sim/game.ts";
import type { Family, Modality } from "../sim/config.ts";
import { percent, score } from "./format.ts";
import { modelWord, onWhat } from "./modalities.ts";

const likelyFor = (g: Game, family: Family, budget: number, modality: Modality) =>
  likelyScore(g, family, effectiveBudget(g, budget, modality), modality);

/** The likely score beside what it has to beat, or why there isn't one. */
export function likelyFigures(g: Game, family: Family, budget: number, modality: Modality): string {
  const likely = likelyFor(g, family, budget, modality);
  const best = bestModel(g, modality);
  const figure = (name: string, value: string) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
  return `<dl>${figure("Likely score", likely ? `${score(likely.score)} <small>±${likely.margin.toFixed(1)}</small>` : "Unknown")}
    ${figure("Your best", best ? score(best.score) : "None")}${figure("Best rival", score(frontierAt(g.quarter, modality)))}</dl>
    <p class="quiet">${likely ? "About two runs in three land in that range, spikes aside."
    : `You haven't tried ${family}${onWhat(modality)} yet.`}</p>`;
}

/** The same in a few words, for a screen reader to say as the budget changes. */
export function likelyWords(g: Game, family: Family, budget: number, modality: Modality): string {
  const likely = likelyFor(g, family, budget, modality);
  return likely ? `likely score ${score(likely.score)}, give or take ${likely.margin.toFixed(1)}` : "no likely score";
}

/** The effective size a model was trained at. Its score went on the evidence board as it finished, which no unfinished run's does. */
const sizeOf = (g: Game, model: Model) =>
  g.evidence.find((e) => e.kind === "run" && e.modality === model.modality && e.quarter === model.quarter && e.reading === model.score)?.effective;

const timesTheSize = (ratio: number) =>
  Math.abs(ratio - 1) < 0.05 ? "The same size as"
  : Math.abs(ratio - 2) < 0.05 ? "Twice the size of"
  : Math.abs(ratio - 0.5) < 0.02 ? "Half the size of"
  : ratio < 1 ? `${percent(ratio)} of the size of` : `${Number(ratio.toFixed(1))} times the size of`;

/** What a different size did for the run that has just finished, next to the last one to finish in its modality. Empty if it was the first. */
export function comparedWithLast(g: Game): string {
  const model = g.models.at(-1);
  const before = g.models.filter((m) => m.modality === model?.modality).at(-2);
  const [size, was] = [model, before].map((m) => m && sizeOf(g, m));
  if (!model || !before || !size || !was) return "";
  const points = Math.round(Math.abs(model.score - before.score));
  const change = points ? `${points} ${points === 1 ? "point" : "points"} ${model.score > before.score ? "better" : "worse"}` : "about the same score";
  const kind = modelWord(g, model.modality).replace("model", "run");
  const wasted = g.lastRun?.run.rolledBackAt ? " after the rollback" : "";
  return `${timesTheSize(size / was)} your last ${kind}${wasted}, ${change}.${before.family === model.family ? "" : ` That one was ${before.family}, so size isn't the only difference.`}`;
}
