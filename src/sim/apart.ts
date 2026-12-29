/** Plays every scripted player many times, each in a process of its own, as one after another is slow. */
import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PLAYERS, summarise } from "./players.ts";
import type { Summary } from "./players.ts";

const HERE = fileURLToPath(import.meta.url);
const PROCESSES = 4;

/** Plays one scripted player in its own process. Games depend only on their seed, so the order doesn't matter. */
const playApart = (player: number, games: number, from: number) =>
  new Promise<Summary>((resolve, reject) => {
    fork(HERE, [String(player), String(games), String(from)])
      .once("message", (s) => resolve(s as Summary))
      .once("error", reject)
      .once("disconnect", () => reject(new Error(`No result for "${PLAYERS[player]!.name}".`)));
  });

/** What each player makes of the same games, in the order of `PLAYERS`. */
export async function playAll(games: number, from = 0): Promise<Summary[]> {
  const rows: Summary[] = [];
  // From the last back, as the slowest are near the end and shouldn't be left until everyone else is done.
  const queue = [...PLAYERS.keys()].reverse().values();
  await Promise.all(Array.from({ length: PROCESSES }, async () => {
    for (const player of queue) rows[player] = await playApart(player, games, from);
  }));
  return rows;
}

// In one of those processes, all there is to do is play.
if (process.argv[1] === HERE) {
  const [player, games, from] = process.argv.slice(2).map(Number);
  process.send!(summarise(PLAYERS[player!]!, games!, from));
}
