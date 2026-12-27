import { test } from "node:test";
import assert from "node:assert/strict";
import { CONFIG as C, FAMILIES, PRODUCTS } from "../src/sim/config.ts";
import {
  apply, bestModel, blocked, burn, consultIncome, finalScore, FOCUS_COST, frontierAt, maxRaise, newGame, pastItsUse, quarterRevenue, runway,
  trueCapability, valuation,
} from "../src/sim/game.ts";
import type { ProductId } from "../src/sim/config.ts";
import type { Action, Game } from "../src/sim/game.ts";

const play = (g: Game, ...actions: Action[]) => actions.reduce(apply, g);
const end: Action = { type: "endQuarter" };
const train: Action = { type: "train", family: "Attention", budget: 400 };
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

/** First seed whose opening training run does (or doesn't) hit a spike at the first pause. */
function runWith(spike: boolean): Game {
  for (let seed = 1; ; seed++) {
    const g = apply(newGame(seed), train);
    if (spike ? g.run!.spike : g.secret.run!.spikeAt === null) return g;
  }
}

/** A company holding a model of known capability. */
function withModel(capability: number, seed = 1): Game {
  const g = newGame(seed);
  g.models = [{ family: "Attention", score: capability, margin: 2, quarter: 1 }];
  g.secret.capabilities = [capability];
  return g;
}

/** The product that sells to the market about to take off, and the one that doesn't. */
const hotAndCold = (g: Game): [ProductId, ProductId] => (g.secret.hotMarket === "Enterprise" ? ["api", "chat"] : ["chat", "api"]);

test("the same seed and actions replay to the same game", () => {
  const script: Action[] = [{ type: "test", family: "Recurrent", budget: 60 }, { type: "consult" }, { type: "scout" }, end];
  assert.deepEqual(play(newGame(7), ...script), play(newGame(7), ...script));
  assert.notDeepEqual(play(newGame(7), ...script), play(newGame(8), ...script));
});

test("apply never changes the state it is given, whatever the action", () => {
  const step = (g: Game, a: Action) => {
    const saved = structuredClone(g);
    const next = apply(g, a);
    assert.deepEqual(g, saved, a.type);
    return next;
  };
  for (let seed = 1; seed <= 30; seed++) {
    let g = newGame(seed);
    const quarters: Action[][] = [
      [{ type: "raise", amount: 1000 }, { type: "consult" }],
      [train, { type: "scout" }],
      [{ type: "launch", product: "chat" }, { type: "hire", role: "engineer" }, { type: "test", family: "Recurrent", budget: 30 }],
      [train],
      [], [], [],
    ];
    for (const actions of quarters) {
      for (const a of [...actions, end]) {
        if (blocked(g, a)) continue;
        g = step(g, a);
        while (g.run) {
          const spike = g.run.spike;
          g = step(g, { type: spike ? (seed % 2 ? "pushOn" : "rollBack") : g.run.stage === 3 && seed % 5 === 0 ? "kill" : "continue" });
        }
      }
    }
  }
});

test("hidden truths vary: each family gets a distinct profile, and every family can be the scaler", () => {
  const scalers = new Set<string>();
  for (let seed = 0; seed < 100; seed++) {
    const { profiles, takeoff } = newGame(seed).secret;
    assert.equal(new Set(Object.values(profiles)).size, 3);
    assert.ok(takeoff >= 8 && takeoff <= 14);
    scalers.add(FAMILIES.find((f) => profiles[f] === "scaler")!);
  }
  assert.equal(scalers.size, 3);
});

test("capability matches the design table, with the cheap-test ranking reversed at scale", () => {
  const row = (p: "scaler" | "steady" | "plateau") => [50, 200, 400, 800, 1600].map((b) => trueCapability(p, b));
  assert.deepEqual(row("scaler"), [5, 23, 32, 41, 50]);
  assert.deepEqual(row("steady"), [14, 26, 32, 38, 44]);
  assert.deepEqual(row("plateau"), [22, 28, 31, 34, 37]);
});

test("the starting team burns $150k a quarter", () => {
  const g = newGame(1);
  assert.equal(burn(g), 150);
  near(runway(g), 1000 / 150);
  assert.equal(apply(g, end).cash, 850);
});

test("focus limits a quarter and resets with the next", () => {
  const g = play(newGame(1), { type: "consult" }, { type: "consult" }, { type: "consult" });
  assert.equal(g.focus, 0);
  assert.equal(blocked(g, { type: "consult" }), "Needs 1 focus.");
  assert.throws(() => apply(g, { type: "consult" }));
  assert.equal(apply(g, end).focus, 3);
});

test("each consulting gig in a quarter pays half the last, and the fee resets", () => {
  let g = play(newGame(1), { type: "consult" }, { type: "consult" });
  assert.equal(g.cash, 1000 + 90 + 45);
  assert.equal(consultIncome(g), 90 + 45);
  g = apply(g, end);
  assert.equal(consultIncome(g), 0);
  assert.equal(apply(g, { type: "consult" }).cash - g.cash, 90);
});

test("hires cost focus now, and arrive and draw pay next quarter", () => {
  let g = apply(newGame(1), { type: "hire", role: "researcher" });
  assert.deepEqual([g.researchers, burn(g)], [2, 150]);
  g = apply(g, end);
  assert.deepEqual([g.researchers, burn(g), g.cash], [3, 195, 850]);
});

test("engineers can't be hired past the revenue cap, counting any still to join; researchers can", () => {
  const engineer: Action = { type: "hire", role: "engineer" };
  const researcher: Action = { type: "hire", role: "researcher" };
  const one = play(newGame(1), engineer);
  assert.equal(blocked(one, engineer), null);
  const joining = apply(one, engineer);
  const joined = apply(joining, end);
  for (const g of [joining, joined]) {
    assert.equal(blocked(g, engineer), "More engineers won't add revenue.");
    assert.equal(blocked(g, researcher), null);
  }
  assert.equal(joined.engineers, 3);
});

test("nothing can be bought without the cash, or below its minimum", () => {
  const g = newGame(1);
  assert.ok(blocked(g, { type: "test", family: "Attention", budget: 1001 }));
  assert.ok(blocked(g, { type: "test", family: "Attention", budget: 29 }));
  assert.ok(blocked(g, { type: "test", family: "Attention", budget: NaN }));
  assert.ok(blocked(g, { type: "train", family: "Attention", budget: 199 }));
  assert.ok(blocked(g, { type: "launch", product: "chat" }));
});

test("a clean run pauses three times, then yields a model close to its true capability", () => {
  let g = runWith(false);
  assert.equal(g.cash, 600);
  assert.equal(blocked(g, end), "A training run is in progress.");
  for (const stage of [1, 2, 3]) {
    assert.equal(g.run!.stage, stage);
    assert.equal(g.run!.forecasts.length, stage);
    g = apply(g, { type: "continue" });
  }
  assert.equal(g.run, null);
  assert.equal(g.lastRun!.kind, "finished");
  assert.ok(Math.abs(bestModel(g)!.score - g.secret.capabilities[0]!) < 10);
  assert.equal(g.focus, 1);
});

test("killing a run refunds the unspent budget but not the focus", () => {
  const first = apply(runWith(false), { type: "kill" });
  assert.deepEqual([first.cash, first.focus, bestModel(first)], [600 + 300, 1, null]);
  const third = play(runWith(false), { type: "continue" }, { type: "continue" }, { type: "kill" });
  assert.equal(third.cash, 600 + 100);
});

test("a spike must be answered, and rolling back costs 40% of the budget's effect", () => {
  const g = runWith(true);
  assert.ok(blocked(g, { type: "continue" }));
  const back = apply(g, { type: "rollBack" });
  const { slope } = { scaler: { slope: 9 }, steady: { slope: 6 }, plateau: { slope: 3 } }[g.secret.profiles.Attention];
  near(back.secret.run!.final - g.secret.run!.final, slope * Math.log2(0.6));
  assert.equal(blocked(back, { type: "continue" }), null);
});

test("pushing on either costs nothing or loses the run", () => {
  const seen = { lost: 0, fine: 0 };
  for (let seed = 1; seed < 400; seed++) {
    const g = apply(newGame(seed), train);
    if (!g.run!.spike) continue;
    const next = apply(g, { type: "pushOn" });
    if (next.run) {
      seen.fine++;
      assert.equal(next.secret.run!.final, g.secret.run!.final);
    } else {
      seen.lost++;
      assert.deepEqual([next.lastRun!.kind, next.cash, bestModel(next)], ["lost", 600, null]);
    }
  }
  assert.ok(seen.lost > 5 && seen.fine > 5, JSON.stringify(seen));
});

test("a worse-scoring model doesn't replace a better one", () => {
  let g = apply({ ...withModel(90), focus: 4 }, { type: "launch", product: "api" });
  const earned = quarterRevenue(g);
  g = apply(g, train);
  while (g.run) g = apply(g, { type: g.run.spike ? "rollBack" : "continue" });
  assert.equal(g.lastRun!.adopted, false);
  assert.deepEqual([bestModel(g)!.score, quarterRevenue(g)], [90, earned]);
});

test("a better-scoring model goes straight into the product on sale", () => {
  let g = apply({ ...withModel(1), cash: 1e4, focus: 3 }, { type: "launch", product: "api" });
  const earned = quarterRevenue(g);
  g = apply(g, { ...train, budget: 1600 });
  while (g.run) g = apply(g, { type: g.run.spike ? "rollBack" : "continue" });
  assert.equal(g.lastRun!.adopted, true);
  assert.equal(bestModel(g)!.score, g.lastRun!.score);
  assert.ok(quarterRevenue(g) > earned * 2);
});

test("the API sells to Enterprise and Chat to Consumer, and a launch replaces what was on sale", () => {
  assert.deepEqual([PRODUCTS.api.market, PRODUCTS.chat.market], ["Enterprise", "Consumer"]);
  const api = apply(withModel(frontierAt(1)), { type: "launch", product: "api" });
  assert.deepEqual([api.cash, api.focus], [940, 2]);
  assert.equal(blocked(api, { type: "launch", product: "api" }), "API is already on sale.");
  const chat = apply(api, { type: "launch", product: "chat" });
  assert.deepEqual(chat.products.map((p) => p.id), ["chat"]);
  assert.equal(blocked(chat, { type: "launch", product: "api" }), null);
});

test("matching the frontier earns a quarter of the market, and only the hot market takes off", () => {
  for (const id of ["api", "chat"] as const) {
    near(quarterRevenue(apply(withModel(frontierAt(1)), { type: "launch", product: id })), 350 * 0.25);
  }
  const { takeoff } = newGame(1).secret;
  const g = { ...withModel(frontierAt(takeoff)), quarter: takeoff };
  const [hot, cold] = hotAndCold(g).map((product) => quarterRevenue(apply(g, { type: "launch", product })));
  near(hot! / cold!, 4);
});

test("takeoff is announced once you sell in that market, and never if you don't", () => {
  const start = withModel(60);
  const { hotMarket, takeoff } = start.secret;
  const [hot, cold] = hotAndCold(start);
  const sell = (product: ProductId, quarter: number): Game => apply({ ...start, cash: 1e5, quarter }, { type: "launch", product });

  const early = apply(sell(hot, takeoff - 1), end);
  assert.equal(early.tookOff, null);
  assert.equal(apply(early, end).tookOff, hotMarket);

  let g = sell(cold, takeoff);
  while (!g.outcome) {
    g = apply(g, end);
    assert.equal(g.tookOff, null);
  }

  const late = play(sell(cold, takeoff), end, { type: "launch", product: hot });
  assert.equal(late.tookOff, null, "launching alone shouldn't give it away");
  const seen = apply(late, end);
  assert.equal(seen.tookOff, hotMarket);
  assert.equal(play(seen, { type: "launch", product: cold }, end).tookOff, hotMarket, "it isn't forgotten");
});

test("raising dilutes, can only happen once, and is capped at half the valuation", () => {
  const g = newGame(1);
  assert.equal(valuation(g), 3000);
  assert.equal(maxRaise(g), 1500);
  assert.ok(blocked(g, { type: "raise", amount: 1501 }));
  const after = apply(g, { type: "raise", amount: 1500 });
  near(after.stake, 2 / 3);
  assert.equal(after.cash, 2500);
  assert.deepEqual(after.board, { target: 150, due: 5, confidence: 3 });
  assert.ok(blocked(apply(after, end), { type: "raise", amount: 1 }));
});

test("experiments are past their use after a launch but stay allowed; raising is once it's done", () => {
  const past = (g: Game) => (Object.keys(FOCUS_COST) as (keyof typeof FOCUS_COST)[]).filter((a) => pastItsUse(g, a));
  const g = withModel(30);
  assert.deepEqual(past(g), [], "holding a model isn't enough");
  const launched = apply(g, { type: "launch", product: "chat" });
  assert.deepEqual(past(launched), ["test"]);
  assert.equal(blocked(launched, { type: "test", family: "Recurrent", budget: 30 }), null);
  assert.deepEqual(past(apply(g, { type: "raise", amount: 1000 })), ["raise"]);
});

test("the board waits four quarters, then ousts after three misses", () => {
  let g = apply(newGame(1), { type: "raise", amount: 1500 });
  for (let i = 0; i < 4; i++) g = apply(g, end);
  assert.deepEqual([g.quarter, g.board!.confidence], [5, 3]);
  g = play(g, end, end);
  assert.deepEqual([g.board!.confidence, g.outcome], [1, null]);
  g = apply(g, end);
  assert.equal(g.outcome, "ousted");
  assert.equal(finalScore(g), 0);
  assert.ok(blocked(g, end));
});

test("doing nothing goes bankrupt in quarter 7", () => {
  let g = newGame(1);
  while (!g.outcome) g = apply(g, end);
  assert.deepEqual([g.outcome, g.quarter, finalScore(g)], ["bankrupt", 7, 0]);
});

test("the game ends after quarter 16 and scores true capability, not the benchmark", () => {
  const g = withModel(60);
  g.quarter = C.quarters;
  g.models[0]!.score = 90;
  const over = apply(g, end);
  assert.deepEqual([over.outcome, over.quarter], ["finished", 16]);
  near(finalScore(over), 3000 + 250 * (60 - 50.5 + 8) + 850);
});
