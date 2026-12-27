/**
 * How the kinds of model are described once there's more than one. While text is the only one that has
 * opened, nothing here names it. Only `profileTruths` tells the player anything hidden, for when the game is over.
 */
import { FAMILIES, MODALITIES, PRODUCTS } from "../sim/config.ts";
import type { Family, Modality, ModalitySettings, ProductId, Profile } from "../sim/config.ts";
import { matchesRival, openModalities } from "../sim/game.ts";
import type { Game } from "../sim/game.ts";
import { listed } from "./format.ts";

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

/** What a modality's best model does for products of the others, going by its benchmark score. Empty if it can't do anything. */
export function liftLine(g: Game, m: Modality): string {
  const { lifts } = MODALITIES[m] as ModalitySettings;
  const gains = (Object.keys(lifts) as ProductId[]).map((id) => `${lifts[id]} to ${PRODUCTS[id].name}`);
  if (!gains.length) return "";
  return matchesRival(g, m) ? `While it keeps up with the best rival, it adds ${listed(gains)}.` : `A model that matches the best rival also adds ${listed(gains)}.`;
}

/** What to announce when a quarter opens a modality, or an empty string if it doesn't. */
export function openingNews(before: Game, after: Game): string {
  const fresh = openModalities(after).filter((m) => !openModalities(before).includes(m));
  return fresh.length ? `You can now work on ${listed(fresh.map(named))}. What you know about text may not hold there.` : "";
}

const PROFILE_WORDS: Record<Profile, string> = {
  scaler: "Weak when small, unbeatable at scale",
  steady: "Solid at every size, best at none",
  plateau: "Impressive in cheap experiments, then flattens out",
};

/** How each architecture really scaled at everything that had opened. Only for when the game is over. */
export const profileTruths = (g: Game, label: (f: Family) => string) =>
  FAMILIES.map((f) => {
    const words = openModalities(g).map((m) => `${several(g) ? `<b>${MODALITIES[m].name}:</b> ` : ""}${PROFILE_WORDS[g.secret.profiles[m][f]]}`);
    return `<div><dt>${label(f)}</dt><dd>${words.join("<br/>")}</dd></div>`;
  }).join("");
