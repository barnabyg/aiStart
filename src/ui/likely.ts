/** How the likely score of a run is put to the player. */
import { bestModel, effectiveBudget, frontierAt, likelyScore, spikeChance } from "../sim/game.ts";
import type { Game } from "../sim/game.ts";
import type { Family, Modality } from "../sim/config.ts";
import { percent, score } from "./format.ts";
import { onWhat } from "./modalities.ts";
import { spikeLine } from "./runs.ts";

const likelyFor = (g: Game, family: Family, budget: number, modality: Modality) =>
  likelyScore(g, family, effectiveBudget(g, budget, modality), modality);

/** The likely score beside what it has to beat, or why there isn't one, and the chance of a spike that it leaves out. */
export function likelyFigures(g: Game, family: Family, budget: number, modality: Modality): string {
  const likely = likelyFor(g, family, budget, modality);
  const best = bestModel(g, modality);
  const figure = (name: string, value: string) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
  return `<dl>${figure("Likely score", likely ? `${score(likely.score)} <small>±${likely.margin.toFixed(1)}</small>` : "Unknown")}
    ${figure("Your best", best ? score(best.score) : "None")}${figure("Best rival", score(frontierAt(g.quarter, modality)))}</dl>
    <p class="quiet">${likely ? "About two runs in three land in that range, spikes aside."
    : `You haven't tried ${family}${onWhat(modality)} yet.`} ${spikeLine(g, modality, budget)}</p>`;
}

/** The same in a few words, for a screen reader to say as the budget changes. */
export function likelyWords(g: Game, family: Family, budget: number, modality: Modality): string {
  const likely = likelyFor(g, family, budget, modality);
  return `${likely ? `likely score ${score(likely.score)}, give or take ${likely.margin.toFixed(1)}` : "no likely score"}, spike chance ${percent(spikeChance(g, budget, modality))}`;
}
