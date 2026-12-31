/** How the likely score of a run is put to the player. */
import { bestModel, climb, effectiveSize, frontierAt, likelyScore, spikeChance } from "../sim/game.ts";
import type { Game } from "../sim/game.ts";
import type { Family, Modality } from "../sim/config.ts";
import { percent, score } from "./format.ts";
import { onWhat } from "./modalities.ts";
import { spikeLine } from "./runs.ts";

const likelyFor = (g: Game, family: Family, size: number, modality: Modality) =>
  likelyScore(g, family, effectiveSize(g, size, modality), modality);

/** How steeply an architecture climbs with size, which most of the likely score rests on, or that it's only a guess so far. Empty without evidence. */
export function climbLine(g: Game, family: Family, modality: Modality): string {
  const seen = climb(g, family, modality);
  if (!seen) return "";
  const { gain, margin, measured } = seen;
  return measured ? `Climb: <b>${score(gain)} ±${margin.toFixed(1)}</b> points each time the size doubles.`
    : `Climb: <b>a guess</b> of ${score(gain)} a doubling. Try a very different size.`;
}

/** The likely score beside what it has to beat, or why there isn't one, and the chance of a spike that it leaves out. */
export function likelyFigures(g: Game, family: Family, size: number, modality: Modality): string {
  const likely = likelyFor(g, family, size, modality);
  const best = bestModel(g, modality);
  const figure = (name: string, value: string) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
  return `<dl>${figure("Likely score", likely ? `${score(likely.score)} <small>±${likely.margin.toFixed(1)}</small>` : "Unknown")}
    ${figure("Your best", best ? score(best.score) : "None")}${figure("Best rival", score(frontierAt(g.quarter, modality)))}</dl>
    ${likely ? `<p class="climb">${climbLine(g, family, modality)}</p>` : ""}<p class="quiet">${likely ? "About two runs in three land in that range, spikes aside."
    : `You haven't tried ${family}${onWhat(modality)} yet.`} ${spikeLine(g, modality, size)}</p>`;
}

/** The same in a few words, for a screen reader to say as the size changes. */
export function likelyWords(g: Game, family: Family, size: number, modality: Modality): string {
  const likely = likelyFor(g, family, size, modality);
  return `${likely ? `likely score ${score(likely.score)}, give or take ${likely.margin.toFixed(1)}` : "no likely score"}, spike chance ${percent(spikeChance(g, size, modality))}`;
}
