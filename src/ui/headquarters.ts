/** What the player is told about building a headquarters: what the next stage would do, when it opens and what it came to. */
import { CONFIG as C } from "../sim/config.ts";
import { apply, blocked, effectiveSize, headquartersBoost, headquartersCost, headquartersWorth, likelyScore, nextStage, stagesPaid } from "../sim/game.ts";
import type { Action, Game } from "../sim/game.ts";
import { compute, listed, money, percent, quarterName, score } from "./format.ts";
import { leavesIn } from "./runs.ts";

const BUILD: Action = { type: "headquarters" };

/** Whether it belongs among the actions: once one can be built, until there's nothing left to add or no time for it to open. */
export const canHeadquarters = (g: Game) => g.quarter >= C.headquartersFrom && g.quarter < C.quarters && !!nextStage(g);

/** What the row says while it's closed. */
export const headquartersBlurb = (g: Game) =>
  (stagesPaid(g).length ? `Next, the ${nextStage(g)?.name ?? "party"}` : "A headquarters, in three stages");

/** What makes each stage more than decoration. */
const DRAWS = {
  lobby: "Good people like a good lobby",
  laboratories: "Good people like somewhere to spill things",
  "roof garden": "Good people like a tree to think under",
} as Record<string, string>;

/** What the next stage would do. The headquarters panel shows this before anything is paid. */
export function headquartersLine(g: Game): string {
  const stage = nextStage(g);
  if (!stage) return "There's nowhere left to build.";
  const opens = g.quarter + 1, paid = stagesPaid(g).length;
  return `${DRAWS[stage.name]}, so every experiment and run goes ${percent(C.headquartersBoost * (paid + 1))} further${paid ? ` instead of ${percent(C.headquartersBoost * paid)}` : ""}, from ${quarterName(opens)}. ${opens === C.quarters ? `<b class="bad">That's too late for another run.</b> ` : wouldMean(g)}It costs ${money(C.headquartersUpkeep)} a quarter to run. You can't sell it, but half its price counts in your final score.`;
}

/** What that would come to for a run the size of the last one, by the likely score, and by what the size would count as. Empty before the first. */
function wouldMean(g: Game): string {
  const last = [...g.evidence].reverse().find((e) => e.kind === "run");
  if (!last) return "";
  // Any stage still being built will be open by then too.
  const paid = stagesPaid(g).length, counts = (stages: number) => effectiveSize({ ...g, headquarters: Array<number>(stages).fill(0) }, last.size, last.modality);
  const [before, after] = [counts(paid), counts(paid + 1)];
  const [was, would] = [before, after].map((at) => likelyScore(g, last.family, at, last.modality)!.score) as [number, number];
  return `<b>Your last run, done again, would count as ${compute(after)} instead of ${compute(before)}, and likely score ${score(would)} instead of ${score(was)}.</b> `;
}

/** What paying for the next stage leaves. Empty if it can't be paid for now. */
export const whatHeadquartersLeaves = (g: Game) => (blocked(g, BUILD) ? "" : leavesIn(apply(g, BUILD)));

/** What the button says. */
export const headquartersLabel = (g: Game) => `Build the ${nextStage(g)?.name ?? "rest"} for ${money(nextStage(g)?.price ?? 0)}`;

/** What to say once a stage has been paid for. */
export const headquartersNews = (g: Game) => `Your ${stagesPaid(g).at(-1)!.name} open${stagesPaid(g).at(-1)!.name.endsWith("s") ? "" : "s"} in ${quarterName(g.quarter + 1)}. Until then, mind the wet paint.`;

/** What to say in the quarter that a stage opens. Empty in any other. */
export function openedNews(g: Game): string {
  if (g.headquarters?.at(-1) !== g.quarter - 1) return "";
  const { name } = stagesPaid(g).at(-1)!;
  return `Your ${name} ${name.endsWith("s") ? "are" : "is"} open. Every experiment and run now goes ${percent(headquartersBoost(g))} further.`;
}

/** How much of the final score is the player's share of the headquarters, for the end screen. Empty without one. */
export const headquartersInScore = (g: Game) =>
  (stagesPaid(g).length ? ` The score includes ${money(g.stake * headquartersWorth(g))} for your headquarters, which cost ${money(headquartersCost(g))}.` : "");

/** What a headquarters had to do with a company running out of money, for the end screen. Empty without one. */
export const headquartersInClosing = (g: Game) =>
  (stagesPaid(g).length ? ` It leaves behind a very nice ${listed(stagesPaid(g).map((s) => s.name))}, which cost ${money(headquartersCost(g))}.` : "");
