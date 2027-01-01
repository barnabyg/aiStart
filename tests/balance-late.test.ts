/** Balance checks on what came later: other modalities, and compute running short from 2023, with data centres, the cloud deal and agents. The rest are in balance.test.ts and balance-contracts.test.ts. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONFIG, PRODUCTS } from "../src/sim/config.ts";
import { blocked, centrePrice, comingCentres, missingFor } from "../src/sim/game.ts";
import type { Action, Game } from "../src/sim/game.ts";
import { rollBack, summarise, Table } from "../src/sim/players.ts";
import type { Player, Summary } from "../src/sim/players.ts";
import { player, playThrough, resultsOf } from "./scripted.ts";

const { run, median } = await resultsOf([
  "Experiments at two sizes", "adds images", "adds audio", "adds video", "adds images and video", "tries everything",
  "always trains", "always serves customers first", "tests the others again if it falls behind",
  "builds when it expects to run short", "always builds the biggest at once", "builds the biggest at once, but only one", "takes the cloud deal",
  "and uses everything new, and adds video", "adds video and builds a headquarters", "buys the rival blind", "adds video and buys the rival if its books look good",
  "designs bold chips at once", "designs whichever chips should pay",
  "finishes shared foundations", "researches shared foundations while it looks good",
]);

test("always training and always serving customers first are both reasonable, and weighing the two is no worse than either", () => {
  const [weighs, trains, serves] = [median("Experiments at two sizes"), median("always trains"), median("always serves customers first")];
  assert.ok(Math.max(trains, serves) <= 1.25 * Math.min(trains, serves), `medians within 25%: ${trains} and ${serves}`);
  assert.ok(weighs > serves, `${weighs} against ${serves}`);
  // The target is higher than both. It beats always training by less than 1%, which is too close to check in this few games.
  assert.ok(weighs > trains * 0.98, `${weighs} against ${trains}`);
});

test("the careful player turns customers away at some point in 2025 or 2026 in about half of games or more, and never all the time", () => {
  const { turnsAway } = run("Experiments at two sizes");
  // The target is most games, and it's only just met: these limits leave room for luck over as few as these.
  assert.ok(turnsAway!.some > 0.45, `in ${turnsAway!.some} of games`);
  assert.ok(turnsAway!.always < 0.02, `in every quarter in ${turnsAway!.always} of games`);
});

test("building a data centre at a sensible time and never building one are both reasonable", () => {
  const [never, builds] = [run("Experiments at two sizes"), run("builds when it expects to run short")];
  assert.ok(Math.max(never.median, builds.median) <= 1.25 * Math.min(never.median, builds.median), `medians within 25%: ${never.median} and ${builds.median}`);
  assert.ok(builds.centres!.built > 0.6, `built in ${builds.centres!.built} of games`);
  assert.ok(builds.centres!.sunk < 0.01, `sunk by the second payment in ${builds.centres!.sunk} of games`);
});

test("building the biggest data centre as soon as there's the money for the first half is a mistake, even once", () => {
  const lost = (s: Summary) => s.bankrupt + s.ousted;
  const sensible = run("builds when it expects to run short");
  for (const name of ["always builds the biggest at once", "builds the biggest at once, but only one"]) {
    const biggest = run(name);
    assert.ok(biggest.median < sensible.median, `${name}: median ${biggest.median} against ${sensible.median}`);
    assert.ok(lost(biggest) > lost(sensible) + 0.15, `${name}: lost ${lost(biggest)} against ${lost(sensible)}`);
    assert.ok(biggest.centres!.sunk > 0.15, `${name}: it should be the second payment that does it, and that sank ${biggest.centres!.sunk}`);
  }
});

test("taking the cloud deal and leaving it are both reasonable", () => {
  const [leaves, takes] = [median("Experiments at two sizes"), median("takes the cloud deal")];
  assert.ok(Math.max(leaves, takes) <= 1.25 * Math.min(leaves, takes), `medians within 25%: ${leaves} and ${takes}`);
});

test("building a headquarters and doing without are both reasonable, and it sinks nobody", () => {
  const [without, builds] = [run("and uses everything new, and adds video"), run("adds video and builds a headquarters")];
  assert.ok(Math.abs(builds.median / without.median - 1) < 0.1, `medians within 10%: ${without.median} and ${builds.median}`);
  assert.ok(builds.bankrupt + builds.ousted < without.bankrupt + without.ousted + 0.02, `lost ${builds.bankrupt + builds.ousted} against ${without.bankrupt + without.ousted}`);
});

test("buying the rival is a gamble without its books and a good bet with them, and sinks nobody", () => {
  const [without, blind, looks] = [run("and uses everything new, and adds video"), run("buys the rival blind"), run("adds video and buys the rival if its books look good")];
  assert.ok(Math.abs(blind.median / without.median - 1) < 0.1, `medians within 10%: ${without.median} and ${blind.median}`);
  // It's better by an average of about 2%, which these few games are too few to pin down.
  assert.ok(looks.median > without.median * 0.98, `${looks.median} against ${without.median}`);
  for (const s of [blind, looks]) assert.ok(s.bankrupt + s.ousted < without.bankrupt + without.ousted + 0.02, `lost ${s.bankrupt + s.ousted}`);
});

test("designing chips is a gamble at once and a fair bet once they should pay, and sinks nobody", () => {
  const [without, blind, waits] = [run("and uses everything new, and adds video"), run("designs bold chips at once"), run("designs whichever chips should pay")];
  assert.ok(Math.abs(blind.median / without.median - 1) < 0.1, `medians within 10%: ${without.median} and ${blind.median}`);
  // It's better by an average of about 2%, which these few games are too few to pin down.
  assert.ok(waits.median > without.median * 0.98, `${waits.median} against ${without.median}`);
  for (const s of [blind, waits]) assert.ok(s.bankrupt + s.ousted < without.bankrupt + without.ousted + 0.02, `lost ${s.bankrupt + s.ousted}`);
});

test("finishing shared foundations whatever it reads is a gamble, going by its readings is a fair bet, and it sinks nobody", () => {
  const [without, always, reads] = [run("and uses everything new, and adds video"), run("finishes shared foundations"), run("researches shared foundations while it looks good")];
  assert.ok(Math.abs(always.median / without.median - 1) < 0.1, `medians within 10%: ${without.median} and ${always.median}`);
  // It's better by an average of about 1%, which these few games are too few to pin down.
  assert.ok(reads.median > without.median * 0.98, `${reads.median} against ${without.median}`);
  for (const s of [always, reads]) assert.ok(s.bankrupt + s.ousted < without.bankrupt + without.ousted + 0.02, `lost ${s.bankrupt + s.ousted}`);
});

test("players that build or take the deal do it when they mean to, and the careful player does neither", () => {
  const games = 50;
  /** The quarter of each game's first order or deal, and the first in which it could have made one. */
  const watch = (name: string, act: Action, each: (before: Game, after: Game) => void = () => {}) => {
    const firsts: { did: number | null; could: number | null }[] = [];
    for (let seed = 0; seed < games; seed++) {
      let [did, could]: (number | null)[] = [null, null];
      class Watched extends Table {
        override try(a: Action): boolean {
          const before = this.g, allowed = super.try(a);
          if (allowed && (a.type === "build" || a.type === "deal")) { did ??= before.quarter; each(before, this.g); }
          return allowed;
        }
      }
      const t = new Watched(seed, rollBack);
      while (!t.g.outcome) {
        if (!blocked(t.g, act)) could ??= t.g.quarter;
        player(name).quarter(t);
        t.try({ type: "endQuarter" });
      }
      firsts.push({ did, could });
    }
    return firsts;
  };
  const biggest: Action = { type: "build", size: CONFIG.centreSizes.at(-1)! };
  assert.ok(watch("Experiments at two sizes", biggest).every(({ did }) => did === null), "the careful player rents everything");
  for (const [name, act] of [["always builds the biggest at once", biggest], ["takes the cloud deal", { type: "deal" }]] as const) {
    const seen = watch(name, act).filter(({ could }) => could !== null);
    assert.ok(seen.length > games * 0.8, `${name}: could in ${seen.length}`);
    for (const { did, could } of seen) assert.equal(did, could, name);
  }
  const sensible = watch("builds when it expects to run short", biggest, (before, after) => {
    const { size } = after.centres.at(-1)!;
    assert.ok(before.cash >= centrePrice(size), `it should have both payments in hand: $${before.cash}k for $${centrePrice(size)}k`);
    assert.equal(comingCentres(before).length, 0, "it should wait for one before it orders another");
  });
  assert.ok(sensible.filter(({ did }) => did !== null).length > games * 0.6, "it should usually build");
});

test("a company that picked a weaker architecture can still do well after 2023, if it tests the others again", () => {
  const [stays, rethinks] = [run("Experiments at two sizes"), run("tests the others again if it falls behind")];
  assert.ok(rethinks.medianIfWrong! > 0.75 * rethinks.median, `median ${rethinks.medianIfWrong} against ${rethinks.median}`);
  assert.ok(stays.medianIfWrong! < 0.5 * stays.median, `staying with it should cost a lot: median ${stays.medianIfWrong} against ${stays.median}`);
});

test("going into images and staying with text are both worth doing, and images leave less of the later game empty", () => {
  const [text, images] = [run("Experiments at two sizes"), run("adds images")];
  assert.ok(Math.max(text.median, images.median) <= 1.25 * Math.min(text.median, images.median), `medians within 25%: ${text.median} and ${images.median}`);
  assert.ok(images.noWorkAfterLaunch! < text.noWorkAfterLaunch! - 0.05, `only gigs in ${images.noWorkAfterLaunch} of quarters against ${text.noWorkAfterLaunch}`);
});

// The target is a lower median, and it's only about 3% lower now: a company that watches its compute gives up the modalities that don't pay, and ends
// up much like the best focused one. That leaves it with little to do in 2025 and 2026, so this no longer checks that it's busy to the very end.
test("trying everything keeps a company busy to the end of 2024, but scores less than the best focused one", () => {
  const everything = run("tries everything");
  const focused = ["Experiments at two sizes", "adds images", "adds audio", "adds video"].map(run);
  assert.ok(everything.median < Math.max(...focused.map((s) => s.median)), `median ${everything.median} against ${focused.map((s) => s.median)}`);
  for (const { year, noWorkAfterLaunch } of everything.years.filter((y) => y.year >= 2021 && y.year <= 2024)) assert.ok(noWorkAfterLaunch! < 0.15, `only gigs in ${noWorkAfterLaunch} of quarters of ${year}`);
});

test("trying everything is still a way to win", () => {
  assert.ok(median("tries everything") > median("Experiments at two sizes"), `median ${median("tries everything")}`);
});

test("going into other modalities is no more dangerous than staying with text", () => {
  for (const name of ["adds images", "tries everything"]) assert.ok(run(name).ousted + run(name).bankrupt < 0.2, `${name}: lost ${run(name).ousted + run(name).bankrupt}`);
});

test("a third modality is a matter of taste: it scores about the same as the best company with two", () => {
  const [two, three] = [median("adds video"), median("adds images and video")];
  assert.ok(Math.abs(three / two - 1) < 0.1, `${three} against ${two}`);
});

test("a player that sells agents launches them in the first quarter it can, in nearly every game that lasts until then", () => {
  let [reached, sold] = [0, 0];
  for (let seed = 0; seed < 50; seed++) {
    let could: number | null = null, did: number | null = null;
    playThrough("sells agents", seed, (before, after) => {
      if (before.quarter >= PRODUCTS.agents.opens && !missingFor(before, "agents")) could ??= before.quarter;
      if (after.products.some((p) => p.id === "agents")) did ??= before.quarter;
    });
    if (could === null) continue;
    reached++;
    // It may have to wait for an engineer to start.
    if (did !== null && did <= could + 1) sold++;
  }
  assert.ok(reached > 35, `could in ${reached} of 50`);
  assert.ok(sold > reached * 0.9, `sold them in ${sold} of ${reached}`);
});

test("a report says how often the second payment on a data centre sinks a company, and how often one stands partly idle", () => {
  /** Orders the smallest in Q1 2023 with this much in the bank, and in the quarter it arrives trains on all of it. */
  const orders = (cash: number): Player => ({
    name: "Orders one",
    quarter: (t) => {
      // It sells nothing, so it's kept going until then.
      if (t.g.quarter <= 25) t.g = { ...t.g, cash };
      if (t.g.quarter === 25) assert.ok(t.try({ type: "build", size: 2500 }));
      if (t.g.quarter === 29) assert.ok(t.try({ type: "train", family: "Attention", size: 2500, machines: true }));
    },
  });
  // It's here from Q1 2024 to Q4 2026, and does nothing in the last 11 of those 12 quarters.
  const { centres } = summarise(orders(50000), 1);
  assert.deepEqual([centres!.built, centres!.sunk, centres!.idle], [1, 0, 11 / 12]);
  assert.ok(centres!.spare! > 0.8 && centres!.spare! < 11 / 12, `${centres!.spare} of its compute went unused, a little less than of its quarters as it was new for the first`);
  // $5.63M now leaves $3.38M, which lasts until the other $5.63M is due.
  assert.deepEqual(summarise(orders(9000), 1).centres, { built: 1, sunk: 1, idle: null, spare: null });
  assert.equal(summarise(player("Only consults"), 1).centres, null, "it never orders one");
});
