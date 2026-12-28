/**
 * How techniques are described and drawn. Like the evidence board, it uses only what the player
 * has been told: readings and progress, never a hidden strength.
 */
import { CONFIG as C, NEEDS, PRODUCT_IDS, PRODUCTS, STRENGTHS, TECHNIQUE_IDS, TECHNIQUES } from "../sim/config.ts";
import type { ProductId, TechniqueId } from "../sim/config.ts";
import { baseServingCost, bestModel, estimate, fullShare, isFinished, latestReading, projectOf, rivalsHave, runsFurther, runsFurtherAt, servingCostAt } from "../sim/game.ts";
import type { Game } from "../sim/game.ts";
import { inWords } from "../sim/words.ts";
import { listed, percent, pips, quarterName, score } from "./format.ts";

const helped = (t: TechniqueId) => PRODUCT_IDS.filter((id) => fullShare(t, id) > 0);

const names = (ids: ProductId[]) => ids.map((id) => PRODUCTS[id].name);

const shareName = (share: number) => (share === 1 ? "Full" : share === 0.5 ? "Half" : percent(share));

/** Which products a technique helps and by how much, as in "Full: Chat. Half: API.", or what it does for the whole company. */
function helpsLine(g: Game, t: TechniqueId): string {
  if (t === "serving") return servingLine(g);
  if (t === "training") return isFinished(g, t) ? `Every experiment and run goes ${percent(runsFurther(g))} further.` : "Makes every experiment and run go further.";
  const shares = [...new Set(helped(t).map((id) => fullShare(t, id)))].sort((a, b) => b - a);
  return shares.map((share) => `${shareName(share)}: ${names(helped(t).filter((id) => fullShare(t, id) === share)).join(", ")}.`).join(" ")
    + (TECHNIQUES[t].highEffortOnly ? " Only at high effort." : "");
}

/** The products that no model can run without this technique, however weak it is. */
export function neededLine(t: TechniqueId): string {
  const needing = PRODUCT_IDS.filter((id) => NEEDS[id]?.technique === t);
  return needing.length ? `Needed for ${listed(names(needing))}.` : "";
}

/** What the player is told about how strengths are dealt. */
export const dealLine = () => {
  const { breakthrough, solid, deadEnd } = STRENGTHS;
  return `Of ${inWords(TECHNIQUE_IDS.length)} techniques, ${inWords(breakthrough.count)} is a breakthrough (${breakthrough.points} points), ${inWords(deadEnd.count)} a dead end (${deadEnd.points}) and ${inWords(solid.count)} are solid (${solid.points}).`;
};

/** What the player now pays to serve customers, before anything a product adds of its own. */
export const servingLine = (g: Game) => `Serving customers costs ${percent(baseServingCost(g))} of revenue.`;

/** What a reading means, for a technique that does something other than add its points to products. */
export const readingMeans = (t: TechniqueId, value: number) =>
  t === "serving" ? `, which would put serving at about ${percent(servingCostAt(value))} of revenue`
  : t === "training" ? `, which would make every run go about ${percent(runsFurtherAt(value))} further` : "";

/** What finishing a technique that isn't part of a model brings, or has brought. Only then is the true figure given. */
export function companyNote(g: Game, t: TechniqueId): string {
  if (t === "training") return isFinished(g, t) ? `Every experiment and run now goes ${percent(runsFurther(g))} further.` : "It then works for every experiment and run you start, straight away.";
  return isFinished(g, t) ? `Serving customers now costs ${percent(baseServingCost(g))} of revenue instead of ${percent(C.servingCost)}.` : "It then works for everything you sell, straight away.";
}

/** What a technique looks like adding to each product it helps. */
export function effectLine(g: Game, t: TechniqueId): string {
  const { points, margin } = estimate(g, t);
  if (!TECHNIQUES[t].inModels) {
    if (isFinished(g, t)) return "";
    const { breakthrough, solid, deadEnd } = STRENGTHS;
    const to = ({ points: p }: { points: number }) => percent((t === "serving" ? servingCostAt : runsFurtherAt)(p));
    const could = t === "serving" ? `${servingLine(g)} A breakthrough cuts that to ${to(breakthrough)}, a solid technique to ${to(solid)} and a dead end to ${to(deadEnd)}.`
      : `A breakthrough makes every experiment and run go ${to(breakthrough)} further, a solid technique ${to(solid)} and a dead end ${to(deadEnd)}.`;
    return `${could} ${margin === null ? "" : `Your latest reading points to about ${to({ points })}.`}`;
  }
  const adds = helped(t).sort((a, b) => fullShare(t, b) - fullShare(t, a)).map((id) => `${score(points * fullShare(t, id))} to ${PRODUCTS[id].name}`);
  if (!adds.length) return "";
  const cost = TECHNIQUES[t].highEffortOnly ? ` Only at high effort, which you set for each product and which adds ${C.highEffortCost * 100} points to its serving cost.` : "";
  return `Adds ${listed(adds)}, ${margin === null ? "if it turns out solid" : "going by your latest reading"}.${cost}`;
}

const reading = (r: { value: number; margin: number }) => `${score(r.value)} ±${r.margin}`;

const progress = (g: Game, t: TechniqueId) => {
  const steps = projectOf(g, t)?.steps ?? 0;
  return `${pips(steps, C.researchSteps)}<span class="sr">${steps} of ${C.researchSteps} steps done</span>`;
};

/** One line for choosing a technique: its name, progress and latest reading. */
export function techniqueChoice(g: Game, t: TechniqueId): string {
  const latest = latestReading(g, t);
  return `<b>${TECHNIQUES[t].name}</b>${progress(g, t)}<small>${latest ? reading(latest) : "Unknown"}</small>`;
}

function yourStatus(g: Game, t: TechniqueId): string {
  if (!isFinished(g, t)) return "";
  const inModel = bestModel(g)?.techniques.includes(t);
  if (t === "reasoning" && inModel && !g.products.some((p) => p.effort === "high")) return "Ready to turn up";
  return !TECHNIQUES[t].inModels ? "Working" : inModel ? "In use" : "Not in a model yet";
}

const status = (g: Game, t: TechniqueId) =>
  [yourStatus(g, t), rivalsHave(g, t) ? "Rivals have it" : ""].filter(Boolean).join(" · ");

/** Whether a rival's quality for a product rests on a technique you have no reading of. */
export const rivalIsGuess = (g: Game, id: ProductId) =>
  g.rivalTechniques.some((t) => fullShare(t, id) > 0 && estimate(g, t).margin === null);

// The scale runs a little past the possible strengths, as readings can.
const [LOW, HIGH] = [-3, 14];
const at = (points: number) => ((Math.min(HIGH, Math.max(LOW, points)) - LOW) / (HIGH - LOW)) * 100;

/** The evidence board's view of techniques: every reading against the strengths one could have. */
export function techniqueBoard(g: Game): string {
  const lines = Object.values(STRENGTHS).map(({ points }) => `<i class="line" style="left:${at(points)}%"></i>`).join("");
  const row = (t: TechniqueId) => {
    const { name } = TECHNIQUES[t];
    const readings = projectOf(g, t)?.readings ?? [];
    const marks = readings.map((r, i) => {
      const says = `${name}: ${reading(r)} (${quarterName(r.quarter)})${readingMeans(t, r.value)}`;
      return `<span class="reading ${i === readings.length - 1 ? "latest" : ""}" tabindex="0" role="img" aria-label="${says}" data-tip="${says}"
        style="left:${at(r.value - r.margin)}%;width:${at(r.value + r.margin) - at(r.value - r.margin)}%"><i style="left:${((at(r.value) - at(r.value - r.margin)) / (at(r.value + r.margin) - at(r.value - r.margin))) * 100}%"></i></span>`;
    });
    const unknown = `${name}: no reading yet, so it counts as solid`;
    // A finished technique has a status in place of its progress, as six rows need the room.
    return `<li><div class="about"><p><b>${name}</b>${isFinished(g, t) ? "" : progress(g, t)}<small>${status(g, t)}</small></p><small class="helps">${helpsLine(g, t)} ${neededLine(t)}</small></div>
      <div class="scale">${lines}${marks.join("") || `<span class="unknown" tabindex="0" role="img" aria-label="${unknown}" data-tip="${unknown}" style="left:${at(STRENGTHS.solid.points)}%">?</span>`}</div></li>`;
  };
  const labels = Object.values(STRENGTHS).map(({ points }) => `<span style="left:${at(points)}%">${points}</span>`).join("");
  return `<div class="techniques"><div class="key"><p>${dealLine()}</p><div class="scale" aria-hidden="true">${labels}</div></div>
    <ul>${TECHNIQUE_IDS.map(row).join("")}</ul></div>`;
}

const STRENGTH_WORDS = { breakthrough: "The breakthrough", solid: "Solid", deadEnd: "The dead end" };

/** What each technique was really worth. Only for when the game is over. */
export const techniqueTruths = (g: Game) =>
  TECHNIQUE_IDS.map((t) => {
    const strength = g.secret.strengths[t];
    const latest = latestReading(g, t);
    return `<div><dt>${TECHNIQUES[t].name}</dt><dd>${STRENGTH_WORDS[strength]}, at ${STRENGTHS[strength].points}. ${latest ? `You read ${reading(latest)}` : "You never looked"}.</dd></div>`;
  }).join("");
