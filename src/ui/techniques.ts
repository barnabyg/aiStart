/**
 * How techniques are described and drawn. Like the evidence board, it uses only what the player
 * has been told: readings and progress, never a hidden strength.
 */
import { CONFIG as C, EARLY_TECHNIQUE_IDS, isCompanyWide, NEEDS, PRODUCTS, STRENGTHS, TECHNIQUES } from "../sim/config.ts";
import type { CompanyWide, ProductId, TechniqueId } from "../sim/config.ts";
import { baseServingCost, bestModel, carriesOver, carriesOverAt, estimate, fullShare, isFinished, latestReading, openProducts, openTechniques, projectOf, rivalsHave, runsFurther, runsFurtherAt, seenFoundations, servingCostAt } from "../sim/game.ts";
import type { Game } from "../sim/game.ts";
import { inWords } from "../sim/words.ts";
import { listed, percent, pips, quarterName, score } from "./format.ts";

/** The products a technique helps, of those anyone can sell by now. */
const helped = (g: Game, t: TechniqueId) => openProducts(g).filter((id) => fullShare(t, id) > 0);

const names = (ids: ProductId[]) => ids.map((id) => PRODUCTS[id].name);

const shareName = (share: number) => (share === 1 ? "Full" : share === 0.5 ? "Half" : percent(share));

/** What there is to say about each technique that works for the whole company. Figures come as they're to be read, such as "15%". */
const COMPANY_WIDE: Record<CompanyWide, {
  /** What it does, or has done, in a few words. */
  does: (g: Game) => string;
  /** The figure that a strength in points stands for. */
  at: (points: number) => number;
  means: (figure: string) => string;
  /** What each strength would bring, strongest first. */
  could: (g: Game, breakthrough: string, solid: string, deadEnd: string) => string;
  brings: string;
  brought: (g: Game) => string;
}> = {
  serving: {
    does: (g) => servingLine(g),
    at: servingCostAt,
    means: (figure) => `, which would put serving at about ${figure} of revenue`,
    could: (g, breakthrough, solid, deadEnd) => `${servingLine(g)} A breakthrough cuts that to ${breakthrough}, a solid technique to ${solid} and a dead end to ${deadEnd}.`,
    brings: "It then works for everything you sell, straight away.",
    brought: (g) => `Serving customers now costs ${percent(baseServingCost(g))} of revenue instead of ${percent(C.servingCost)}.`,
  },
  training: {
    does: (g) => (isFinished(g, "training") ? `Every experiment and run goes ${percent(runsFurther(g))} further.` : "Makes every experiment and run go further."),
    at: runsFurtherAt,
    means: (figure) => `, which would make every run go about ${figure} further`,
    could: (_g, breakthrough, solid, deadEnd) => `A breakthrough makes every experiment and run go ${breakthrough} further, a solid technique ${solid} and a dead end ${deadEnd}.`,
    brings: "It then works for every experiment and run you start, straight away.",
    brought: (g) => `Every experiment and run now goes ${percent(runsFurther(g))} further.`,
  },
  shared: {
    does: (g) => (isFinished(g, "shared") ? `Products beyond text gain ${percent(carriesOver(g))} of what text's techniques are worth.` : "Carries text's techniques over to products beyond text."),
    at: carriesOverAt,
    means: (figure) => `, which would carry over about ${figure} of what text's techniques are worth`,
    could: (g, breakthrough, solid, deadEnd) => `Gives products beyond text a share of the ${score(seenFoundations(g))} points your text model's techniques seem to be worth, leaving out reasoning effort: ${breakthrough} for a breakthrough, ${solid} for a solid technique, ${deadEnd} for a dead end.`,
    brings: "It then works straight away.",
    brought: (g) => `Products beyond text now gain ${percent(carriesOver(g))} of what the techniques in your best text model are worth: ${score(carriesOver(g) * seenFoundations(g))} points, going by what you know.`,
  },
};

/** Which products a technique helps and by how much, as in "Full: Chat. Half: API.", or what it does for the whole company. */
function helpsLine(g: Game, t: TechniqueId): string {
  if (isCompanyWide(t)) return COMPANY_WIDE[t].does(g);
  const shares = [...new Set(helped(g, t).map((id) => fullShare(t, id)))].sort((a, b) => b - a);
  return shares.map((share) => `${shareName(share)}: ${names(helped(g, t).filter((id) => fullShare(t, id) === share)).join(", ")}.`).join(" ")
    + (TECHNIQUES[t].highEffortOnly ? " Only at high effort." : "");
}

/** The products that no model can run without this technique, however weak it is. */
export function neededLine(g: Game, t: TechniqueId): string {
  const needing = openProducts(g).filter((id) => NEEDS[id]?.techniques.includes(t));
  return needing.length ? `Needed for ${listed(names(needing))}.` : "";
}

/** What the player is told about how strengths are dealt. */
export const dealLine = (g: Game) => {
  const { breakthrough, solid, deadEnd } = STRENGTHS;
  const [one, bad, rest] = [breakthrough, deadEnd, solid].map(({ count }) => inWords(count));
  // By the time there's a seventh, the board has less room.
  if (openTechniques(g).includes("shared")) return `Of the first ${inWords(EARLY_TECHNIQUE_IDS.length)}, ${one} is a breakthrough (${breakthrough.points}), ${bad} a dead end (${deadEnd.points}), ${rest} solid (${solid.points}). Shared foundations could be any.`;
  return `Of ${inWords(EARLY_TECHNIQUE_IDS.length)} techniques, ${one} is a breakthrough (${breakthrough.points} points), ${bad} a dead end (${deadEnd.points}) and ${rest} are solid (${solid.points}).`;
};

/** What the player now pays to serve customers, before anything a product adds of its own. */
export const servingLine = (g: Game) => `Serving customers costs ${percent(baseServingCost(g))} of revenue.`;

/** What a reading means, for a technique that does something other than add its points to products. */
export const readingMeans = (t: TechniqueId, value: number) =>
  isCompanyWide(t) ? COMPANY_WIDE[t].means(percent(COMPANY_WIDE[t].at(value))) : "";

/** What finishing a technique that isn't part of a model brings, or has brought. Only then is the true figure given. */
export const companyNote = (g: Game, t: CompanyWide): string => (isFinished(g, t) ? COMPANY_WIDE[t].brought(g) : COMPANY_WIDE[t].brings);

/** What a technique looks like adding to each product it helps. */
export function effectLine(g: Game, t: TechniqueId): string {
  const { points, margin } = estimate(g, t);
  if (isCompanyWide(t)) {
    if (isFinished(g, t)) return "";
    const { could, at: figure } = COMPANY_WIDE[t];
    const to = (strength: { points: number }) => percent(figure(strength.points));
    return `${could(g, to(STRENGTHS.breakthrough), to(STRENGTHS.solid), to(STRENGTHS.deadEnd))} ${margin === null ? "" : `Your latest reading points to about ${to({ points })}.`}`;
  }
  const adds = helped(g, t).sort((a, b) => fullShare(t, b) - fullShare(t, a)).map((id) => `${score(points * fullShare(t, id))} to ${PRODUCTS[id].name}`);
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
  return isCompanyWide(t) ? "Working" : inModel ? "In use" : "Not in a model yet";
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
    // A finished technique has a status in place of its progress, as the rows need the room.
    return `<li><div class="about"><p><b>${name}</b>${isFinished(g, t) ? "" : progress(g, t)}<small>${status(g, t)}</small></p><small class="helps">${helpsLine(g, t)} ${neededLine(g, t)}</small></div>
      <div class="scale">${lines}${marks.join("") || `<span class="unknown" tabindex="0" role="img" aria-label="${unknown}" data-tip="${unknown}" style="left:${at(STRENGTHS.solid.points)}%">?</span>`}</div></li>`;
  };
  const labels = Object.values(STRENGTHS).map(({ points }) => `<span style="left:${at(points)}%">${points}</span>`).join("");
  return `<div class="techniques"><div class="key"><p>${dealLine(g)}</p><div class="scale" aria-hidden="true">${labels}</div></div>
    <ul>${openTechniques(g).map(row).join("")}</ul></div>`;
}

const STRENGTH_WORDS = { breakthrough: "breakthrough", solid: "Solid", deadEnd: "dead end" };

/** What each technique was really worth. Only for when the game is over. */
export const techniqueTruths = (g: Game) =>
  openTechniques(g).map((t) => {
    const strength = g.secret.strengths[t];
    const latest = latestReading(g, t);
    return `<div><dt>${TECHNIQUES[t].name}</dt><dd>${strength === "solid" ? "" : t === "shared" ? "A " : "The "}${STRENGTH_WORDS[strength]}, at ${STRENGTHS[strength].points}. ${latest ? `You read ${reading(latest)}` : "You never looked"}.</dd></div>`;
  }).join("");
