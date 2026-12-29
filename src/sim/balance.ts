/** Plays every scripted player many times and prints how they did: npm run balance [games] [first seed] */
import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PLAYERS, summarise } from "./players.ts";
import type { Summary } from "./players.ts";

const games = Number(process.argv[2] ?? 5000);
/** Another first seed gives a separate set of games, to tell a real difference from luck. */
const from = Number(process.argv[3] ?? 0);
/** Set only in the processes this script starts: the one player to play. */
const only = process.argv[4];
const PROCESSES = 4;

/** Plays one scripted player in its own process. Games depend only on their seed, so the order doesn't matter. */
const playApart = (player: number) =>
  new Promise<Summary>((resolve, reject) => {
    fork(fileURLToPath(import.meta.url), [String(games), String(from), String(player)])
      .once("message", (s) => resolve(s as Summary))
      .once("error", reject)
      .once("disconnect", () => reject(new Error(`No result for "${PLAYERS[player]!.name}".`)));
  });

if (only) {
  process.send!(summarise(PLAYERS[Number(only)]!, games, from));
} else {
  const rows: Summary[] = [];
  const queue = PLAYERS.keys();
  await Promise.all(Array.from({ length: PROCESSES }, async () => {
    for (const player of queue) rows[player] = await playApart(player);
  }));
  print(rows);
}

function print(rows: Summary[]) {
  const pct = (x: number | null) => (x === null ? "n/a" : `${Math.round(x * 100)}%`);
  const num = (x: number) => Math.round(x).toLocaleString("en-US");
  const focus = (x: number | null) => (x === null ? "n/a" : x.toFixed(1));

  console.log("| Strategy | Bankrupt | Ousted | Median score | Top 10% score | Found the scaler | Focus used per quarter after launch | Without gigs | Quarters after launch with no action | Or nothing but gigs |");
  console.log("|---|---|---|---|---|---|---|---|---|---|");
  for (const s of rows) {
    console.log(`| ${s.name} | ${pct(s.bankrupt)} | ${pct(s.ousted)} | ${num(s.median)} | ${num(s.top10)} | ${pct(s.foundScaler)} | ${focus(s.focusAfterLaunch)} | ${focus(s.workAfterLaunch)} | ${pct(s.idleAfterLaunch)} | ${pct(s.noWorkAfterLaunch)} |`);
  }

  // What the limit on compute does to those who share it out in different ways, and to those who picked a weaker architecture before it.
  console.log("\n| Sharing out compute | Turned customers away in 2025 or 2026 | In every quarter of both | Median with a weaker architecture by 2023 |");
  console.log("|---|---|---|---|");
  for (const name of ["Experiments at two sizes", "  … and always trains", "  … and always serves customers first", "  … and tests the others again if it falls behind"]) {
    const { turnsAway, medianIfWrong } = rows.find((s) => s.name === name)!;
    console.log(`| ${name.trim()} | ${pct(turnsAway && turnsAway.some)} | ${((turnsAway?.always ?? 0) * 100).toFixed(1)}% | ${num(medianIfWrong ?? 0)} |`);
  }

  // How the careful player gets on as the game goes by, renting and owning, to show where it runs short of money or of things to do.
  for (const name of ["Experiments at two sizes", "  … and buys machines"]) {
    const { years } = rows.find((s) => s.name === name)!;
    console.log(`\n| ${name.trim()}: year | Can afford to match the best rival | Lost | Without gigs | Nothing but gigs |`);
    console.log("|---|---|---|---|---|");
    for (const y of years) {
      console.log(`| ${y.year} | ${pct(y.affords)} | ${(y.lost * 100).toFixed(1)}% | ${focus(y.workAfterLaunch)} | ${pct(y.noWorkAfterLaunch)} |`);
    }
  }
}
