/**
 * How the kinds of model are described once there's more than one. While text is the only one that has
 * opened, nothing here names it. Only `profileTruths` tells the player anything hidden, for when the game is over.
 */
import { CONFIG as C, FAMILIES, MODALITIES, PRODUCTS, TECHNIQUES } from "../sim/config.ts";
import type { Family, Modality, ModalitySettings, ProductId, Profile } from "../sim/config.ts";
import { bestModel, effectiveSize, frontierAt, headquartersBoost, matchesRival, modalityOf, openModalities, openProducts, openTechniques, runsFurther, soldModalities, spreadThin } from "../sim/game.ts";
import type { Game } from "../sim/game.ts";
import { inWords } from "../sim/words.ts";
import { compute, listed, score } from "./format.ts";

const several = (g: Game) => openModalities(g).length > 1;

const named = (m: Modality) => MODALITIES[m].name.toLowerCase();

/** " on images", or nothing for text, which goes without saying. */
export const onWhat = (m: Modality) => (m === "text" ? "" : ` on ${named(m)}`);

/** "model" while there's only one kind, then "text model" or "image model". */
export const modelWord = (g: Game, m: Modality) => (several(g) ? `${m} model` : "model");

/** The modalities to choose between, or none while there's no choice. */
export const choices = (g: Game): Modality[] => (several(g) ? openModalities(g) : []);

/** The buttons that turn a board to one modality, or with `techniques`, to what isn't about any of them. */
export function boardViews(g: Game, shown: Modality | "techniques", place: "view" | "reveal"): string {
  const view = (id: Modality | "techniques", name: string) =>
    `<button class="link" id="${place}-${id}" data-board-view="${id}" aria-pressed="${shown === id}">${name}</button>`;
  const kinds = several(g) ? openModalities(g).map((m) => view(m, MODALITIES[m].name)) : place === "view" ? [view("text", "Architectures")] : [];
  if (place === "view") kinds.push(view("techniques", "Techniques"));
  return kinds.length ? `<div class="views" role="group" aria-label="Evidence about">${kinds.join("")}</div>` : "";
}

/** Your best model of every modality that has opened against its best rival, on one scale. `from` is the state to animate from. */
export function againstRivals(g: Game, from: Game): string {
  const rows = openModalities(g).map((m) => ({
    name: MODALITIES[m].name,
    yours: bestModel(g, m)?.score ?? null,
    yoursBefore: bestModel(from, m)?.score ?? 0,
    rival: frontierAt(g.quarter, m),
    rivalBefore: frontierAt(from.quarter, m),
  }));
  const max = Math.max(60, ...rows.flatMap((r) => [r.rival, r.yours ?? 0]));
  const wide = (v: number) => `${(Math.max(0, v) / max) * 100}%`;
  const bar = (cls: string, v: number, was: number) => `<i class="${cls} ${was === v ? "" : "widen"}" style="width:${wide(v)};--from:${wide(was)}"></i>`;
  return `<table class="rivals"><thead><tr><th><span class="sr">Modality</span></th><td></td><th scope="col"><i class="yours"></i>You</th><th scope="col"><i class="theirs"></i>Rival</th></tr></thead><tbody>${rows.map((r) =>
    `<tr><th scope="row">${r.name}</th><td><span class="track">${r.yours === null ? "" : bar("yours", r.yours, r.yoursBefore)}${bar("theirs", r.rival, r.rivalBefore)}</span></td>
      <td>${r.yours === null ? `<span class="none">None</span>` : `<b>${score(r.yours)}</b>`}</td><td>${score(r.rival)}</td></tr>`).join("")}</tbody></table>`;
}

/** What a modality's best model does for products of the others, going by its benchmark score. Empty if it can't do anything. */
export function liftLine(g: Game, m: Modality): string {
  const { lifts } = MODALITIES[m] as ModalitySettings;
  const gains = (Object.keys(lifts) as ProductId[]).map((id) => `${lifts[id]} to ${PRODUCTS[id].name}`);
  if (!gains.length) return "";
  return matchesRival(g, m) ? `While it keeps up with the best rival, it adds ${listed(gains)}.` : `A model that matches the best rival also adds ${listed(gains)}.`;
}

/** How to read experiments. It mentions modalities only once there's more than one. */
export const experimentAdvice = (g: Game) =>
  `How much an architecture improves with size matters more than any one score.${several(g) ? " Each modality needs its own experiments." : ""}`;

/** What a size comes to in a modality that takes more than text to get as far, or once efficient training is finished or a headquarters is open. Empty if none of those is so. */
export function countsAsLine(g: Game, m: Modality, size: number): string {
  const { name, trainingCost } = MODALITIES[m] as ModalitySettings;
  const helps = [runsFurther(g) > 0 && "efficient training", headquartersBoost(g) > 0 && "your headquarters"].filter((x) => x !== false);
  const [dear, further] = [trainingCost !== 1, helps.length > 0];
  if (!dear && !further) return "";
  const counts = `this counts as ${compute(effectiveSize(g, size, m))}.`;
  const takes = `${name} takes ${inWords(trainingCost)} times text's compute to get as far`;
  if (!further) return `${takes}, so ${counts}`;
  return `${dear ? `${takes}. ` : ""}With ${listed(helps)}, ${counts}`;
}

/** What selling in too many modalities is costing, or an empty string if it costs nothing. */
export const spreadLine = (g: Game) =>
  spreadThin(g) ? `Selling in ${inWords(soldModalities(g).length)} modalities takes ${spreadThin(g)} points off everything.` : "";

/** What launching a product would do to a company that would then be spread too thin, or an empty string. */
export function spreadWarning(g: Game, id: ProductId): string {
  const sold = soldModalities(g);
  if (sold.includes(modalityOf(id)) || sold.length < C.easyModalities) return "";
  return `You'd then sell in ${inWords(sold.length + 1)} modalities. Each one past ${inWords(C.easyModalities)} spreads you thin and takes ${C.spreadCost} points off the quality of everything you sell.`;
}

/** What the best rivals have just gained, in text and wherever else you have a model, as in "+1.5, or +3 on images and audio". */
export function rivalGains(g: Game): string {
  const others = new Map<number, string[]>();
  for (const m of choices(g)) {
    if (m === "text" || !bestModel(g, m)) continue;
    const { frontierGrowth } = MODALITIES[m];
    others.set(frontierGrowth, [...(others.get(frontierGrowth) ?? []), named(m)]);
  }
  return `+${MODALITIES.text.frontierGrowth}${[...others].map(([growth, names]) => `, or +${growth} on ${listed(names)}`).join("")}`;
}

/** What to announce when a quarter opens a modality or a technique, or lets agents be sold, or an empty string if it does none of those. */
export function openingNews(before: Game, after: Game): string {
  const fresh = openModalities(after).filter((m) => !openModalities(before).includes(m));
  if (openProducts(after).includes("agents") && !openProducts(before).includes("agents")) return "You can now sell agents, which do whole jobs by themselves. Launch says what they need.";
  const technique = openTechniques(after).filter((t) => !openTechniques(before).includes(t)).map((t) => `You can now research ${TECHNIQUES[t].name.toLowerCase()}.`);
  return [...(fresh.length ? [`You can now work on ${listed(fresh.map(named))}. What you know about text may not hold there.`] : []), ...technique].join(" ");
}

const PROFILE_WORDS: Record<Profile, string> = {
  scaler: "Weak when small, unbeatable at scale",
  steady: "Solid at every size, best at none",
  plateau: "Impressive in cheap experiments, then flattens out",
};

/** The same in a word or two, for the table that several modalities need. */
const PROFILE_BRIEF: Record<Profile, string> = { scaler: "Best at scale", steady: "Steady", plateau: "Flattens out" };

/** How each architecture really scaled at everything that had opened. Only for when the game is over. */
export function profileTruths(g: Game, label: (f: Family) => string): string {
  const { profiles } = g.secret;
  if (!several(g)) return `<dl class="truths">${FAMILIES.map((f) => `<div><dt>${label(f)}</dt><dd>${PROFILE_WORDS[profiles.text[f]]}</dd></div>`).join("")}</dl>`;
  const kinds = openModalities(g);
  return `<table class="profiles"><thead><tr><th>Architecture</th>${kinds.map((m) => `<th>${MODALITIES[m].name}</th>`).join("")}</tr></thead>
    <tbody>${FAMILIES.map((f) => `<tr><th scope="row"><span>${label(f)}</span></th>${kinds.map((m) => `<td class="${profiles[m][f]}">${PROFILE_BRIEF[profiles[m][f]]}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
