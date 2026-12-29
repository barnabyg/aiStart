/** Plays every scripted player many times, each in a process of its own, as one after another is slow. */
import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PLAYERS, summarise } from "./players.ts";
import type { Player, Summary } from "./players.ts";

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

/** What each of these players makes of the same games, in the same order. */
export async function playAll(games: number, from = 0, players: Player[] = PLAYERS): Promise<Summary[]> {
  const rows: Summary[] = [];
  // From the last back, as the slowest are near the end and shouldn't be left until everyone else is done.
  const queue = [...players.keys()].reverse().values();
  await Promise.all(Array.from({ length: PROCESSES }, async () => {
    for (const i of queue) rows[i] = await playApart(PLAYERS.indexOf(players[i]!), games, from);
  }));
  return rows;
}

// In one of those processes, all there is to do is play.
if (process.argv[1] === HERE) {
  const [player, games, from] = process.argv.slice(2).map(Number);
  process.send!(summarise(PLAYERS[player!]!, games!, from));
}
