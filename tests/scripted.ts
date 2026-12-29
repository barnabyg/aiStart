/** What the balance tests share: the scripted players, and what they make of 1,000 games. */
import { playAll } from "../src/sim/apart.ts";
import type { Game } from "../src/sim/game.ts";
import { PLAYERS, rollBack, Table } from "../src/sim/players.ts";
import type { Summary } from "../src/sim/players.ts";

/** A scripted player, by how its name ends. */
export function player(name: string) {
  const found = PLAYERS.find((p) => p.name.endsWith(name));
  if (!found) throw new Error(`No player's name ends with "${name}".`);
  return found;
}

/** Each of these players' results over 1,000 games, all worked out before the first test, as several need the same ones. */
export async function resultsOf(names: string[]) {
  const played = [...new Set(names.map(player))];
  const results = await playAll(1000, 0, played);
  const run = (name: string): Summary => {
    const at = played.indexOf(player(name));
    if (at < 0) throw new Error(`Add "${name}" to the players at the top of this file.`);
    return results[at]!;
  };
  return { run, median: (name: string) => run(name).median };
}

/** Plays one game to the end, showing what each quarter's decisions changed. */
export function playThrough(name: string, seed: number, watch: (before: Game, after: Game) => void = () => {}): Table {
  const t = new Table(seed, rollBack);
  while (!t.g.outcome) {
    const before = t.g;
    player(name).quarter(t);
    watch(before, t.g);
    t.try({ type: "endQuarter" });
  }
  return t;
}
