/** Plays every scripted player many times and prints how they did: npm run balance [games] */
import { PLAYERS, summarise } from "./players.ts";

const games = Number(process.argv[2] ?? 5000);
const pct = (x: number | null) => (x === null ? "n/a" : `${Math.round(x * 100)}%`);
const num = (x: number) => Math.round(x).toLocaleString("en-US");

console.log("| Strategy | Bankrupt | Ousted | Median score | Top 10% score | Found the scaler |");
console.log("|---|---|---|---|---|---|");
for (const player of PLAYERS) {
  const s = summarise(player, games);
  console.log(`| ${s.name} | ${pct(s.bankrupt)} | ${pct(s.ousted)} | ${num(s.median)} | ${num(s.top10)} | ${pct(s.foundScaler)} |`);
}
