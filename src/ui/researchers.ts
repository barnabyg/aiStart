/** What the player is told about what their researchers are doing for them, under the size of the team. */
import { CONFIG as C } from "../sim/config.ts";
import { isFinished, nextProject, openTechniques, projectLimit, researchersFurther } from "../sim/game.ts";
import type { Game } from "../sim/game.ts";
import { people, percent } from "./format.ts";

/**
 * How many techniques the researchers can work on at once, what it would take to work on another, who that leaves to spare,
 * and how much further they make runs go. It's always on show, so it's kept to two short lines, and only gives facts:
 * whether more researchers are worth their salary depends on the game.
 */
export function researchersLine(g: Game): string {
  const left = openTechniques(g).filter((t) => !isFinished(g, t)).length;
  const working = Math.min(projectLimit(g), left);
  const spare = g.researchers - working * C.researchersPerProject;
  const further = researchersFurther(g);
  // Anyone hired in the last quarter would never start.
  const hiring = g.quarter < C.quarters;
  const soon = hiring ? Math.min(left, Math.floor((g.researchers + g.arriving.researcher) / C.researchersPerProject)) : working;
  const next = hiring ? nextProject(g) : null;
  const more = soon > working ? `, ${soon} next quarter` : next ? `, ${next.projects} with ${next.hires} more` : "";
  return [
    left ? `${people(working, "technique")} at a time${more}.` : "No techniques left to research.",
    spare ? `${spare} to spare.` : "",
    further ? `Runs go ${percent(further)} further.` : "No boost to runs yet.",
  ].filter(Boolean).join(" ");
}
