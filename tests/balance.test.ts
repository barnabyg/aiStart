import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAYERS, summarise } from "../src/sim/players.ts";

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
