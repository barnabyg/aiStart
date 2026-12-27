import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAYERS, summarise } from "../src/sim/players.ts";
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

test("how busy a player is counts only the quarters that begin with a product on sale", () => {
  // Launches in Q1, then does two gigs in each even quarter and nothing in the odd ones.
  const everyOtherQuarter: Player = {
    name: "Every other quarter",
    quarter: (t) => {
      if (t.g.quarter === 1) {
        t.try({ type: "train", family: "Attention", budget: 200 });
        t.try({ type: "launch", market: "Enterprise" });
      } else if (t.g.quarter % 2 === 0) {
        t.try({ type: "consult" });
        t.try({ type: "consult" });
      }
    },
  };
  const s = summarise(everyOtherQuarter, 1);
  assert.equal(s.bankrupt, 0, "the game should run its full 16 quarters");
  // Q2 to Q16: 8 busy quarters of 2 focus and 7 idle ones. Q1's 3 focus came before the launch.
  assert.equal(s.focusAfterLaunch, 16 / 15);
  assert.equal(s.idleAfterLaunch, 7 / 15);
});

test("how busy a player is after launch is unknown if they never launch", () => {
  const s = summarise(PLAYERS.find((p) => p.name === "Only consults")!, 5);
  assert.equal(s.focusAfterLaunch, null);
  assert.equal(s.idleAfterLaunch, null);
});
