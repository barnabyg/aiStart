/** Balance checks on big customers' contracts, played by whoever uses everything that came with the limit on compute. The rest are in balance.test.ts and balance-late.test.ts. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../src/sim/config.ts";
import { blocked, contractsIn, offerNow, poolLeft, wouldBreak } from "../src/sim/game.ts";
import type { Action } from "../src/sim/game.ts";
import { summarise } from "../src/sim/players.ts";
import type { Player, Summary } from "../src/sim/players.ts";
import { playThrough, resultsOf } from "./scripted.ts";

const { run, median } = await resultsOf([
  "Ordinary play", "signs contracts",
  "uses everything new", "but signs no contracts", "but signs every contract it can", "but builds one of the biggest at once", "but sells no agents",
]);
const lost = (s: Summary) => s.bankrupt + s.ousted;

test("choosing between contracts beats signing none and signing every one", () => {
  const [chooses, none, all] = [median("uses everything new"), median("but signs no contracts"), median("but signs every contract it can")];
  assert.ok(chooses > none * 1.03, `${chooses} against ${none} without any`);
  assert.ok(chooses > all * 1.03, `${chooses} against ${all} with all of them`);
});

test("a company that uses everything new is no more likely to be lost than a careful one should be, and runs short of compute in most games but not all the time", () => {
  const everything = run("uses everything new"), { some, always } = everything.turnsAway!;
  assert.ok(lost(everything) >= 0.02 && lost(everything) <= 0.12, `lost ${lost(everything)}`);
  assert.ok(some > 0.8 && always < 0.15, `turned customers away in ${some} of games in 2025 or 2026, and in every quarter of both in ${always}`);
});

test("choosing between contracts means turning down at least one in five that it could sign", () => {
  const { turnedDown } = run("uses everything new").signing!;
  assert.ok(turnedDown >= 0.2, `turns down ${turnedDown}`);
});

test("contracts don't rescue ordinary play", () => {
  const [without, signs] = [run("Ordinary play"), run("signs contracts")];
  assert.ok(signs.signing!.ofSales > 0.1, `it should sign some: they came to ${signs.signing!.ofSales} of its sales`);
  assert.ok(Math.max(signs.median, without.median) <= 1.5 * Math.min(signs.median, without.median), `medians within 1.5 times: ${signs.median} and ${without.median}`);
  assert.ok(lost(signs) > lost(without) - 0.05, `lost ${lost(signs)} against ${lost(without)}`);
});

test("one of the biggest data centres as soon as possible is still a mistake for a company that could fill it with contracts", () => {
  const [sensible, biggest] = [run("uses everything new"), run("but builds one of the biggest at once")];
  // The median is only a few percent lower, which leaves less room for luck than the companies it sinks.
  assert.ok(biggest.median < sensible.median, `median ${biggest.median} against ${sensible.median}`);
  assert.ok(lost(biggest) > lost(sensible) + 0.05, `lost ${lost(biggest)} against ${lost(sensible)}`);
});

test("agents are still worth selling to a company with contracts", () => {
  const [sells, leaves] = [median("uses everything new"), median("but sells no agents")];
  assert.ok(sells > leaves * 1.05 && sells <= leaves * 1.5, `${sells} against ${leaves}`);
});

// The margin in 2026 is a point or two, and it's there only because this player often drops agents and brings them back. The design doc has what happens if it doesn't.
test("a company that uses everything new has something to do in most quarters to the end", () => {
  const { years } = run("uses everything new");
  for (const [year, most] of [[2023, 0.2], [2024, 0.2], [2025, 0.2], [2026, 0.4]] as const) {
    const { noWorkAfterLaunch } = years.find((y) => y.year === year)!;
    assert.ok(noWorkAfterLaunch! <= most, `nothing but gigs in ${noWorkAfterLaunch} of the quarters of ${year}`);
  }
});

test("a company that plans around its promises keeps them, and one that signs everything sometimes can't", () => {
  assert.equal(run("uses everything new").signing!.broken, 0);
  const { broken, games, penalty } = run("but signs every contract it can").signing!;
  assert.ok(broken > 0 && games > 0.05, `broke ${broken} of them, in ${games} of games`);
  assert.ok(penalty! > 0.02, `it should be felt: it cost ${penalty} of the cash it had`);
});

test("only players that mean to sign contracts do, and one that signs them all leaves none it had the focus for", () => {
  for (const name of ["Experiments at two sizes", "Ordinary play", "but signs no contracts"]) {
    for (let seed = 0; seed < 5; seed++) assert.equal(playThrough(name, seed).g.contracts.length, 0, name);
  }
  let could = 0;
  for (let seed = 0; seed < 20; seed++) playThrough("but signs every contract it can", seed, (before, after) => {
    if (offerNow(before) && !blocked({ ...before, focus: 1 }, { type: "sign" }) && after.contracts.length === before.contracts.length) assert.equal(after.focus, 0, `seed ${seed}, quarter ${before.quarter}`);
    could += after.contracts.length - before.contracts.length;
  });
  assert.ok(could > 100, `signed ${could}`);
});

test("a report says how many offers were turned down, what contracts brought in, and what became of the promises", () => {
  /** Has a model good enough for anyone and sells the API. It signs in each of these quarters, and breaks whatever is running in one of them, when it has this much cash. */
  const signs = (quarters: number[], breaks: number, cash = 1e6): Player => ({
    name: "Signs some",
    quarter: (t) => {
      const sign: Action = { type: "sign" };
      if (t.g.quarter === 1) t.g = { ...t.g, models: [{ modality: "text", family: "Attention", score: 99, margin: 2, quarter: 1, techniques: [] }], secret: { ...t.g.secret, capabilities: [99] } };
      if (t.g.quarter === 1) t.try({ type: "launch", product: "api" });
      if (t.g.quarter <= CONFIG.offersFrom) t.g = { ...t.g, cash: 1e6 };
      if (quarters.includes(t.g.quarter)) assert.ok(t.try(sign));
      if (t.g.quarter !== breaks) return;
      assert.ok(contractsIn(t.g).length);
      t.g = { ...t.g, cash, rented: poolLeft(t.g) - 1 };
      assert.ok(wouldBreak(t.g).length);
    },
  });
  // One offer a quarter for 16 quarters, and it's good enough for them all.
  const kept = summarise(signs([25, 30, 35, 40], 0), 1);
  assert.equal(kept.signing!.turnedDown, 12 / 16);
  assert.deepEqual([kept.signing!.broken, kept.signing!.games, kept.signing!.penalty, kept.signing!.lost], [0, 0, null, null]);
  assert.ok(kept.signing!.ofSales > 0 && kept.signing!.ofSales < 0.25, `${kept.signing!.ofSales}`);
  assert.deepEqual(kept.years.map((y) => y.onlySigning).slice(6), [0.25, 0.25, 0.25, 0.25], "signing was all it did in one quarter of each year");
  assert.deepEqual(kept.years.map((y) => y.turnedDown).slice(5), [null, 0.75, 0.75, 0.75, 0.75]);
  const broke = summarise(signs([25], 25), 1).signing!;
  assert.deepEqual([broke.broken, broke.games, broke.lost], [1, 1, 0]);
  assert.ok(broke.penalty! > 0 && broke.penalty! < 0.05, `${broke.penalty} of $1B`);
  // With $1k to its name, the penalty is what finishes it.
  assert.equal(summarise(signs([25], 25, 1), 1).signing!.lost, 1);
  assert.equal(summarise(signs([], 0), 1).signing, null);
});

test("a report says what a company typically has in the bank and how big its runs are, year by year", () => {
  const sizes: Record<number, number> = { 1: 1000, 5: 200, 6: 3000, 7: 400 };
  const { years } = summarise({
    name: "Trains now and then",
    quarter: (t) => {
      t.g = { ...t.g, cash: 1e5 };
      const size = sizes[t.g.quarter];
      if (size) assert.ok(t.try({ type: "train", family: "Attention", size }));
      t.g = { ...t.g, cash: t.g.quarter * 1000 };
    },
  }, 1);
  assert.deepEqual(years.slice(0, 3).map((y) => y.run), [1000, 400, null]);
  // The starting team costs $150k a quarter, and nothing is on sale.
  assert.deepEqual(years.slice(0, 2).map((y) => y.cash), [2850, 6850]);
});
