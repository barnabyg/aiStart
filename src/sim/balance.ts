/** Plays every scripted player many times and prints how they did: npm run balance [games] [first seed] */
import { playAll } from "./apart.ts";
import { CONFIG } from "./config.ts";
import type { Summary } from "./players.ts";
import { compute, money, yearOf } from "./words.ts";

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

  // Whether contracts are chosen between, what breaking one does, and what they're worth.
  console.log("\n| Signing contracts | Turns down, of what it could sign | Of its sales from 2023 | Contracts broken | Games with one broken | What that cost, of the cash it had | Of those games, lost within a year |");
  console.log("|---|---|---|---|---|---|---|");
  for (const { name, signing } of rows) {
    if (signing) console.log(`| ${name.trim()} | ${pct(signing.turnedDown)} | ${pct(signing.ofSales)} | ${(signing.broken * 100).toFixed(1)}% | ${pct(signing.games)} | ${pct(signing.penalty)} | ${pct(signing.lost)} |`);
  }

  // The years with a limit on compute, for the careful player and those who use all that came with it.
  console.log("\n| Year by year | Nothing but gigs | Nothing but signing | Of its sales, from contracts | Turns down, of what it could sign | Typically in the bank | Typical size of a run |");
  console.log("|---|---|---|---|---|---|---|");
  for (const { name, years } of rows.filter((s) => s.name === "Experiments at two sizes" || s.name.includes("uses everything new"))) {
    for (const y of years.filter((y) => y.year >= yearOf(CONFIG.usageFrom))) {
      console.log(`| ${name.trim()}: ${y.year} | ${pct(y.noWorkAfterLaunch)} | ${pct(y.onlySigning)} | ${pct(y.fromContracts)} | ${pct(y.turnedDown)} | ${y.cash === null ? "n/a" : money(y.cash)} | ${y.run === null ? "n/a" : compute(y.run)} |`);
    }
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
