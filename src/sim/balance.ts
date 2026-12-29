/** Plays every scripted player many times and prints how they did: npm run balance [games] [first seed] */
import { playAll } from "./apart.ts";
import type { Summary } from "./players.ts";

const games = Number(process.argv[2] ?? 5000);
/** Another first seed gives a separate set of games, to tell a real difference from luck. */
const from = Number(process.argv[3] ?? 0);

print(await playAll(games, from));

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

  // Whether data centres are paid for, and used once they're here.
  console.log("\n| Building data centres | Builds | Sunk by the second payment | Quarters with one here that it's partly idle | Of its compute, unused |");
  console.log("|---|---|---|---|---|");
  for (const { name, centres } of rows) {
    if (centres) console.log(`| ${name.trim()} | ${pct(centres.built)} | ${(centres.sunk * 100).toFixed(1)}% | ${pct(centres.idle)} | ${pct(centres.spare)} |`);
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
