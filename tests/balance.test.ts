import { test } from "node:test";
import assert from "node:assert/strict";
import { finishedTechniques } from "../src/sim/game.ts";
import { PLAYERS, rollBack, summarise, Table } from "../src/sim/players.ts";
import type { Player } from "../src/sim/players.ts";

// Guards the design's central claims, with room for noise. Exact figures: npm run balance.
test("skill beats hindsight, which beats trusting cheap experiments; safety achieves little", () => {
  const run = (name: string) => summarise(PLAYERS.find((p) => p.name === name)!, 1500);
  const careful = run("Experiments at two sizes");
  const hindsight = run("Always picks Attention");
  const naive = run("Trusts cheap experiments");
  const safe = run("Only consults");
  const oracle = run("Knows the answer");

  assert.ok(careful.median > hindsight.median, "careful testing should beat hindsight");
  assert.ok(hindsight.median > naive.median, "cheap experiments should be a trap");
  assert.ok(oracle.median > careful.median * 1.4, "good play should leave room to improve");
  assert.ok(careful.foundScaler! > 0.5 && careful.foundScaler! < 0.8, "testing should help, not guarantee");
  assert.ok(safe.bankrupt === 0 && safe.median < careful.median, "playing safe should survive and achieve little");
});

test("selling in both markets and picking one are both worth doing", () => {
  const median = (name: string) => summarise(PLAYERS.find((p) => p.name.endsWith(name))!, 1500).median;
  const one = median("Experiments at two sizes");
  const both = median("sells in both markets");
  assert.ok(Math.max(one, both) <= 1.25 * Math.min(one, both), `medians within 25%: ${one} and ${both}`);
});

test("a player that researches also builds what it learns into its models", () => {
  const player = PLAYERS.find((p) => p.name.endsWith("researches and retrains"))!;
  const t = new Table(3, rollBack);
  while (!t.g.outcome) {
    player.quarter(t);
    t.try({ type: "endQuarter" });
  }
  // The game is too short for it to finish them all.
  assert.deepEqual(finishedTechniques(t.g), ["feedback", "context"]);
  assert.ok(t.g.models.some((m) => m.techniques.length), "a model should have a technique in it");
});

test("how busy a player is counts only the quarters that begin with a product on sale", () => {
  // Launches in Q1, then does three gigs in each even quarter and nothing in the odd ones,
  // apart from a retirement in Q15, which costs no focus and so doesn't count.
  const everyOtherQuarter: Player = {
    name: "Every other quarter",
    quarter: (t) => {
      if (t.g.quarter === 1) {
        t.try({ type: "train", family: "Attention", budget: 200 });
        t.try({ type: "launch", product: "api" });
      } else if (t.g.quarter % 2 === 0) {
        for (let gig = 0; gig < 3; gig++) t.try({ type: "consult" });
      } else if (t.g.quarter === 15) assert.ok(t.try({ type: "retire", product: "api" }));
    },
  };
  const s = summarise(everyOtherQuarter, 1);
  assert.equal(s.bankrupt, 0, "the game should run its full 16 quarters");
  // Q2 to Q15: 7 busy quarters of 3 focus and 7 idle ones. Q1's 3 focus came before the launch,
  // and by Q16 nothing is on sale.
  assert.equal(s.focusAfterLaunch, 21 / 14);
  assert.equal(s.idleAfterLaunch, 7 / 14);
});

test("how busy a player is after launch is unknown if they never launch", () => {
  const s = summarise(PLAYERS.find((p) => p.name === "Only consults")!, 5);
  assert.equal(s.focusAfterLaunch, null);
  assert.equal(s.idleAfterLaunch, null);
});

test("a player that goes for coding products usually gets to sell them, alongside its first product", () => {
  const player = PLAYERS.find((p) => p.name.endsWith("launches coding products"))!;
  const games = 200;
  let [survived, coded, both] = [0, 0, 0];
  for (let seed = 0; seed < games; seed++) {
    const t = new Table(seed, rollBack);
    while (!t.g.outcome) {
      player.quarter(t);
      t.try({ type: "endQuarter" });
    }
    if (t.g.outcome !== "finished") continue;
    survived++;
    const sold = new Set(t.g.history.flatMap((h) => Object.keys(h.sales)));
    if (sold.has("cli") || sold.has("gui")) coded++;
    if (sold.has("cli") && sold.has("gui")) both++;
    assert.ok(sold.has("api") || sold.has("chat"), "it should start with something it can sell straight away");
  }
  assert.ok(survived > games / 2, `finished ${survived}`);
  assert.ok(coded > survived * 0.6, `${coded} of ${survived} sold one`);
  assert.ok(both > survived * 0.3, `${both} of ${survived} sold both`);
});

test("a player that never researches does worse than one that researches and updates its model", () => {
  const median = (name: string) => summarise(PLAYERS.find((p) => p.name.endsWith(name))!, 1500).median;
  const [never, researches] = [median("Experiments at two sizes"), median("researches and updates")];
  assert.ok(researches > never, `medians: ${researches} and ${never}`);
});

test("a scripted player updates the model it has instead of retraining for a technique", () => {
  const player = PLAYERS.find((p) => p.name.endsWith("researches and updates"))!;
  const t = new Table(3, rollBack);
  let updates = 0;
  while (!t.g.outcome) {
    const { models } = t.g;
    player.quarter(t);
    updates += models.filter((m, i) => t.g.models[i]!.techniques.length > m.techniques.length).length;
    t.try({ type: "endQuarter" });
  }
  assert.ok(updates > 0, "it should have updated a model");
});
