/**
 * Which moments earn a cut-scene, and what each one says. Kept free of drawing so it can be
 * tested, and fed only things the player already knows: a scene must never hint at a hidden
 * truth. (`finalScore` is safe because it is zero until the game is over.)
 */
import { CODING, TECHNIQUES } from "../sim/config.ts";
import { bestModel, finalScore, isFinished } from "../sim/game.ts";
import type { Action, Game, Role } from "../sim/game.ts";
import type { Family, ProductId, TechniqueId } from "../sim/config.ts";
import { money, quarterName } from "./format.ts";

export type Cue =
  | { id: "garage" }
  | { id: "rack" }
  | { id: "training"; family: Family; budget: number }
  | { id: "words"; score: number }
  | { id: "technique"; technique: TechniqueId }
  | { id: "launch"; product: ProductId }
  | { id: "coding"; product: ProductId }
  | { id: "board"; amount: number }
  | { id: "hire"; role: Role }
  | { id: "finished"; worth: number }
  | { id: "bankrupt"; quarter: number }
  | { id: "ousted"; quarter: number };

/** The scenes an action has just earned, in order, leaving out any already shown this game. */
export function cuesFor(before: Game, a: Action, after: Game, seen: ReadonlySet<Cue["id"]>): Cue[] {
  const cues: Cue[] = [];
  if (a.type === "test" || a.type === "train") cues.push({ id: "rack" });
  if (a.type === "train") cues.push({ id: "training", family: a.family, budget: a.budget });
  const speaks = bestModel(after);
  if (!bestModel(before) && speaks) cues.push({ id: "words", score: speaks.score });
  if (a.type === "research" && isFinished(after, a.technique)) cues.push({ id: "technique", technique: a.technique });
  if (a.type === "launch") cues.push({ id: "launch", product: a.product });
  if (a.type === "launch" && CODING.includes(a.product)) cues.push({ id: "coding", product: a.product });
  if (a.type === "raise") cues.push({ id: "board", amount: a.amount });
  if (after.outcome === "finished") cues.push({ id: "finished", worth: finalScore(after) });
  else if (after.outcome) cues.push({ id: after.outcome, quarter: after.quarter });
  else if (a.type === "endQuarter" && before.arriving.researcher + before.arriving.engineer > 0) {
    cues.push({ id: "hire", role: before.arriving.researcher ? "researcher" : "engineer" });
  }
  return cues.filter((c) => !seen.has(c.id));
}

/** What the first model says. It depends only on the benchmark score the player has just seen. */
export function firstWords(score: number): string {
  if (score < 15) return "hello hello the the of cat";
  if (score < 25) return "Hello. I am a cat of business.";
  if (score < 35) return "Hello! How can I help you to help?";
  return "Hello. What shall we build?";
}

const FIRST_CUSTOMERS: Record<ProductId, string> = {
  api: "Somewhere across town, a procurement department opens a ticket about you.",
  chat: "Total strangers are using it. Several are trying to make it swear.",
  cli: "Somewhere across town, a security team asks who installed you.",
  gui: "Total strangers are using it. Most of them are making to-do lists.",
};

export function captionFor(cue: Cue): { title: string; text: string } {
  switch (cue.id) {
    case "garage": return {
      title: "Day one", text: "Three employees, one table and a whiteboard. You're the one in the orange jumper." };
    case "rack": return {
      title: "Your first GPU rack", text: "Eight trays of graphics cards built for video games. The lights dim when you switch it on." };
    case "training": return {
      title: "Your first model starts training", text: "It reads everything you could find and guesses the next word. The early guesses are terrible." };
    case "words": return {
      title: "Your first model says hello", text: cue.score < 15 ? "It isn't much of a conversation. Nobody in the room cares." : "Nobody in the room typed that." };
    case "technique": return {
      title: "Your first finished technique", text: `Everything you know about ${TECHNIQUES[cue.technique].name.toLowerCase()} is now in one binder. How much it helps isn't in there.` };
    case "launch": return { title: "Your first launch", text: FIRST_CUSTOMERS[cue.product] };
    case "coding": return {
      title: "Your first coding product", text: cue.product === "cli"
        ? "It fixed the bug, then wrote a longer apology than you would have."
        : "Someone who has never written a line of code has shipped an app. It's for their cat." };
    case "board": return {
      title: `${money(cue.amount)} in the bank`, text: "The money comes with three new colleagues. You can't fire them." };
    case "hire": return {
      title: "Your first new hire", text: cue.role === "engineer"
        ? "They've just opened the codebase. They've gone very quiet."
        : "They've read every paper on the subject. They have notes on yours." };
    case "finished": return {
      title: "The last night of 2024", text: "Eight years ago this was four people in a garage." };
    case "bankrupt": return {
      title: `The lights go out, ${quarterName(cue.quarter)}`, text: "The rack went first. They let you keep the plant." };
    case "ousted": return {
      title: `Your last day, ${quarterName(cue.quarter)}`, text: "The board thanks you for your vision and asks for your keycard." };
  }
}
