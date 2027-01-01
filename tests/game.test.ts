import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { CONFIG as C, EARLY_TECHNIQUE_IDS, FAMILIES, MODALITIES, MODALITY_IDS, PRODUCTS, PROFILES, TECHNIQUE_IDS, TECHNIQUES } from "../src/sim/config.ts";
import {
  centresAtWork, clustersAtWork, orderBetsCompany,
  anotherCentreWould, whenBuilt, machinesGave, rentLimit,
  anotherWouldSave, anotherWouldServe, apply, bestModel, boardTargetIfRaised, betsCompany, betterOnRun, blocked, burn, climb, clusterPrice, computePrice, consultIncome, dealDates, dealOnOffer, stakeAfterDeal, effectiveSize, engineerBoost, estimate, finalScore, finishedTechniques, FOCUS_COST, freeCompute, frontierAt, inShortage, likelyScore, machineCompute, machinesBusy, machinesWouldSave, maxRaise, modelFor, needFor, contractsIn, offerNow, poolLeft, promised, shortfall, signingMakes, wouldBreak,
  boughtCustomers, centreWillGive, chipsComing, chipsIn, chipsWould, headquartersCost, newClusterGives, ifBought, sellerWaiting, stagesOpen, moreToLaunch, newGame, nextProject, pastItsUse, productRevenue, projectOf, quality, quarterFocus, quarterRevenue, rentFor, resalePrice, rivalQuality, roundClosed, runsFurtherAt, runway, servingCost, servingCostAt, shortageSoFar, sizeFor, spareEngineers, spikeChance, spreadThin, trueCapability, unsold, valuation,
  openTechniques,
} from "../src/sim/game.ts";
import { adoptionHeadline, AGENTS_ARRIVE, limitHeadline, openingHeadline, RIVALS, SHARED_OPENS, SHORTAGE_ENDS, SHORTAGE_STARTS } from "../src/sim/headlines.ts";
import { quarterName } from "../src/sim/words.ts";
import { engineersLine } from "../src/ui/engineers.ts";
import { researchersLine } from "../src/ui/researchers.ts";
import type { EarlyTechniqueId, Family, Modality, ProductId, Strength, TechniqueId } from "../src/sim/config.ts";
import type { Action, Contract, Evidence, Game, Model } from "../src/sim/game.ts";

const play = (g: Game, ...actions: Action[]) => actions.reduce(apply, g);
const end: Action = { type: "endQuarter" };
const buy: Action = { type: "buy" };
const sell: Action = { type: "sell" };
const train: Action = { type: "train", family: "Attention", size: 400 };
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

/** First seed whose opening training run does (or doesn't) hit a spike at the first pause. */
function runWith(spike: boolean): Game {
  for (let seed = 1; ; seed++) {
    const g = apply(newGame(seed), train);
    if (spike ? g.run!.spike : g.secret.run!.spikeAt === null) return g;
  }
}

/** The seed of a game whose opening training run never spikes. */
const calmSeed = () => runWith(false).seed;

/** A company holding a model of known capability. */
function withModel(capability: number, seed = 1): Game {
  const g = newGame(seed);
  g.models = [{ modality: "text", family: "Attention", score: capability, margin: 2, quarter: 1, techniques: [] }];
  g.secret.capabilities = [capability];
  return g;
}

/** Does something with the game set to last this many quarters, and then puts its length back. */
function lasting<T>(quarters: number, then: () => T): T {
  const usual = C.quarters;
  C.quarters = quarters;
  try { return then(); } finally { C.quarters = usual; }
}

const research = (technique: TechniqueId): Action => ({ type: "research", technique });

/** Works on a technique until it's finished, one step a quarter. */
const finish = (g: Game, technique: TechniqueId) => play(g, research(technique), end, research(technique), end, research(technique));

/** The same game with the techniques' hidden strengths swapped for chosen ones. */
const withStrengths = (g: Game, strengths: Partial<Record<TechniqueId, Strength>>): Game =>
  ({ ...g, secret: { ...g.secret, strengths: { ...g.secret.strengths, ...strengths } } });

/** Trains to the end, rolling back any spike. */
function trainOut(g: Game, size = 400): Game {
  g = apply(g, { ...train, size } as Action);
  while (g.run) g = apply(g, { type: g.run.spike ? "rollBack" : "continue" });
  return g;
}

/** A rich company with fresh focus, which is what the tests of big leaps need. */
const rich = (g: Game): Game => ({ ...g, cash: 1e5, focus: 9 });
const atSize = (size: number, modality: Modality = "text"): Action => ({ type: "train", modality, family: "Attention", size });

/** The product that sells to the market about to take off, and the one that doesn't. */
const hotAndCold = (g: Game): [ProductId, ProductId] => (g.secret.hotMarket === "Enterprise" ? ["api", "chat"] : ["chat", "api"]);

test("the same seed and actions replay to the same game", () => {
  const script: Action[] = [{ type: "test", family: "Recurrent", size: 60 }, { type: "consult" }, { type: "scout" }, end, { type: "raise", amount: 1000 }, buy, end, { type: "test", family: "Recurrent", size: 300, machines: true }, end, sell, end];
  assert.deepEqual(play(newGame(7), ...script), play(newGame(7), ...script));
  assert.notDeepEqual(play(newGame(7), ...script), play(newGame(8), ...script));
});

test("once compute is limited, the same seed and actions still replay, and no state is changed by an action", () => {
  const script: Action[] = [experiment(5000), end, experiment(8000, true), end, { type: "retire", product: "chat" }, experiment(8900), end];
  const start = serving(25, 24, 25);
  const saved = structuredClone(start);
  const g = play(start, ...script);
  assert.deepEqual(start, saved);
  assert.deepEqual(g, play(serving(25, 24, 25), ...script));
  let step = start;
  for (const a of script) {
    const before = structuredClone(step), next = apply(step, a);
    assert.deepEqual(step, before, a.type);
    step = next;
  }
  assert.ok(g.history.at(-1)!.turnedAway! > 0);
});

test("experiments and training runs that don't name a modality are text, so older lists of actions still replay", () => {
  const script = [{ type: "test", family: "Recurrent", size: 60 }, train] as const;
  const named = script.map((a): Action => ({ ...a, modality: "text" }));
  const g = play(newGame(7), ...script);
  assert.deepEqual(g, play(newGame(7), ...named));
  assert.deepEqual([g.evidence[0]!.modality, g.run!.modality], ["text", "text"]);
  assert.equal(bestModel(trainOut(newGame(7)))!.modality, "text");
});

test("lists of actions from before size and price were separate, which chose a budget, still replay", () => {
  const old: Action[] = [{ type: "test", family: "Recurrent", budget: 60 }, { type: "train", family: "Attention", budget: 400 }];
  const g = play(newGame(7), ...old);
  assert.deepEqual(g, play(newGame(7), { type: "test", family: "Recurrent", size: 60 }, train));
  assert.deepEqual([g.evidence[0]!.effective, g.run!.size, g.cash], [60, 400, 540]);
  assert.ok(blocked(newGame(7), { type: "train", family: "Attention", budget: 199 }));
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
      [buy],
      [train, { type: "scout" }],
      [{ type: "launch", product: "chat" }, { type: "hire", role: "engineer" }, { type: "test", family: "Recurrent", size: 30 }],
      [{ type: "launch", product: "api" }, { type: "retire", product: "chat" }, train],
      [research("feedback"), research("context")], [research("feedback")], [research("feedback"), update],
      [{ type: "raise", amount: 500 }],
      [{ type: "test", family: "Recurrent", size: 100, machines: true }], [{ ...train, machines: true } as Action], [sell],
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
    const { profiles: { text: profiles }, takeoff } = newGame(seed).secret;
    assert.equal(new Set(Object.values(profiles)).size, 3);
    assert.ok(takeoff >= 8 && takeoff <= 14);
    scalers.add(FAMILIES.find((f) => profiles[f] === "scaler")!);
  }
  assert.equal(scalers.size, 3);
});

test("capability matches the design table, with the cheap-test ranking reversed at scale", () => {
  const row = (p: "scaler" | "steady" | "plateau") => [50, 200, 400, 800, 1600].map((b) => trueCapability(p, b));
  assert.deepEqual(row("scaler"), [5, 23, 32, 41, 50]);
  assert.deepEqual(row("steady"), [15, 25, 30, 35, 40]);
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

test("engineers are limited to one per product, one for the next launch if there is one, and two to spare, counting any still to join", () => {
  const engineer: Action = { type: "hire", role: "engineer" };
  const limit = (g: Game) => {
    g = { ...g, focus: 99 };
    while (!blocked(g, engineer)) g = apply(g, engineer);
    assert.equal(blocked(g, engineer), "More engineers won't add revenue.");
    assert.equal(blocked(apply(g, end), engineer), "More engineers won't add revenue.", "once they've started, too");
    assert.equal(blocked(g, { type: "hire", role: "researcher" }), null);
    return g.engineers + g.arriving.engineer;
  };
  const none = { ...withModel(20), engineers: 2 };
  const one = apply(none, { type: "launch", product: "api" });
  const two = apply(one, { type: "launch", product: "chat" });
  // The coding products are still to come, even while they're locked.
  assert.deepEqual([none, one, two].map(limit), [3, 4, 5]);
  const everything = play(withModels([40, "tools"]), launch("api"), launch("chat"), launch("cli"), launch("gui"));
  assert.equal(limit({ ...everything, engineers: 4 }), 6);
});

test("the line about engineers says where they are, what any to spare add, and how many are still to start", () => {
  const line = (engineers: number, joining: number, quarter = 5) => engineersLine({
    ...withModel(20), quarter, engineers, arriving: { researcher: 3, engineer: joining },
    products: (engineers === 1 ? ["api"] as const : ["api", "chat"] as const).map((id) => ({ id, since: 1, effort: "normal" })),
  });
  assert.equal(line(1, 0), "1 engineer on 1 product, none spare.");
  assert.equal(line(2, 0), "2 engineers on 2 products, none spare.");
  assert.equal(line(2, 1), "2 engineers on 2 products, 1 joining.");
  assert.equal(line(3, 0), "1 spare engineer adds 25% to all of it.");
  assert.equal(line(3, 1), "1 spare engineer adds 25%, 1 joining.");
  assert.equal(line(5, 0), "3 spare engineers add 50% to all of it.");
  // Nobody hired in the last quarter ever starts.
  assert.equal(line(2, 1, C.quarters), line(2, 0, C.quarters));
});

test("the line about researchers says how many techniques they can work on, what another would take, who is to spare and what they do for runs", () => {
  const line = (researchers: number, joining = 0, more: Partial<Game> = {}) =>
    researchersLine({ ...newGame(1), researchers, arriving: { researcher: joining, engineer: 3 }, ...more });
  assert.equal(line(2), "1 technique at a time, 2 with 2 more. No boost to runs yet.");
  assert.equal(line(3), "1 technique at a time, 2 with 1 more. 1 to spare. Runs go 10% further.");
  assert.equal(line(4), "2 techniques at a time, 3 with 2 more. Runs go 20% further.");
  assert.equal(line(7), "3 techniques at a time, 4 with 1 more. 1 to spare. Runs go 50% further.");
  // Nobody counts as working until they start.
  assert.equal(line(2, 1), "1 technique at a time, 2 with 1 more. No boost to runs yet.");
  assert.equal(line(3, 1), "1 technique at a time, 2 next quarter. 1 to spare. Runs go 10% further.");
  // With six techniques, a seventh project would have nothing to do.
  assert.equal(line(12), "6 techniques at a time. Runs go 100% further.");
  assert.equal(line(14), "6 techniques at a time. 2 to spare. Runs go 120% further.");
  const { projects } = knowing(newGame(1), ...EARLY_TECHNIQUE_IDS);
  assert.equal(line(4, 0, { projects }), "No techniques left to research. 4 to spare. Runs go 20% further.");
  assert.equal(line(4, 0, { projects: projects.slice(1) }), "1 technique at a time. 2 to spare. Runs go 20% further.");
  // Shared foundations gives them something to do again.
  assert.equal(line(4, 0, { projects, quarter: C.sharedFrom }), "1 technique at a time. 2 to spare. Runs go 20% further.");
  // Nobody hired in the last quarter ever starts.
  for (const researchers of [2, 3]) assert.equal(line(researchers, 1, { quarter: C.quarters }), line(researchers, 0, { quarter: C.quarters }));
});

test("each engineer beyond one per product adds 25% to the revenue of every product, up to 50%", () => {
  const selling = (engineers: number, ...products: ProductId[]): Game =>
    ({ ...withModel(frontierAt(1)), engineers, products: products.map((id) => ({ id, since: 1, effort: "normal" })) });
  // Level with the best rival, a product earns a quarter of its $350k market.
  const each = 87.5;
  assert.deepEqual([1, 2, 3, 4].map((n) => quarterRevenue(selling(n, "api"))), [each, each * 1.25, each * 1.5, each * 1.5]);
  assert.deepEqual([2, 3, 4, 5].map((n) => quarterRevenue(selling(n, "api", "chat"))), [each * 2, each * 2.5, each * 3, each * 3]);
});

test("nothing can be bought without the cash, or below its minimum", () => {
  const g = newGame(1);
  assert.ok(blocked(g, { type: "test", family: "Attention", size: 1001 }));
  assert.ok(blocked(g, { type: "test", family: "Attention", size: 29 }));
  assert.ok(blocked(g, { type: "test", family: "Attention", size: NaN }));
  assert.ok(blocked(g, { type: "train", family: "Attention", size: 199 }));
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

test("killing a run returns half of the unspent rent and none of the focus", () => {
  // The bet the design is built round: $1M of the last $1.1M.
  const bet = apply({ ...newGame(calmSeed()), cash: 1100 }, { ...train, size: 1000 } as Action);
  const kill: Action = { type: "kill" }, go: Action = { type: "continue" };
  const killed = [play(bet, kill), play(bet, go, kill), play(bet, go, go, kill)];
  assert.deepEqual(killed.map((g) => g.cash), [475, 350, 225]);
  assert.deepEqual(killed.map((g) => g.lastRun!.refund), [375, 250, 125]);
  assert.deepEqual(killed.map((g) => g.focus), [1, 1, 1]);
});

test("compute starts at a price of 1 and gets 2% cheaper every quarter", () => {
  const price = (quarter: number) => computePrice({ ...newGame(1), quarter });
  [[1, 1], [2, 0.98], [3, 0.9604], [5, 0.92236816], [32, 0.53457463]].forEach(([quarter, expected]) => near(price(quarter!), expected!));
  near(computePrice(play(newGame(1), end)), 0.98);
  near(rentFor({ ...newGame(1), quarter: 5 }, 1000), 922.36816);
});

/** The same game with compute running short from a chosen quarter. */
const withShortage = (g: Game, shortage: number): Game => ({ ...g, secret: { ...g.secret, shortage } });

test("compute runs short once a game, from any quarter from Q1 2020 to Q4 2022", () => {
  const seen = new Set(Array.from({ length: 300 }, (_, seed) => newGame(seed).secret.shortage));
  assert.deepEqual([...seen].sort((a, b) => a - b), [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]);
  assert.deepEqual([13, 24].map(quarterName), ["Q1 2020", "Q4 2022"]);
});

test("a shortage doubles what the falling price would have been, for four quarters", () => {
  const g = withShortage({ ...newGame(1), cash: 1e5 }, 15);
  const price = (quarter: number) => computePrice({ ...g, quarter });
  // 0.98 to the power of 13 to 18.
  [[14, 0.76902239], [15, 2 * 0.75364194], [16, 2 * 0.73856910], [18, 2 * 0.70932177], [19, 0.69513533], [32, 0.53457463]].forEach(([quarter, expected]) => near(price(quarter!), expected!));
  assert.deepEqual([14, 15, 18, 19].map((quarter) => inShortage({ ...g, quarter })), [false, true, true, false]);
  // What a size costs follows, and so does what killing a run returns.
  near(rentFor({ ...g, quarter: 15 }, 1000), 1507.283883);
  const killed = play({ ...withShortage(newGame(calmSeed()), 15), cash: 2000, quarter: 15 }, atSize(1000), { type: "kill" });
  near(killed.lastRun!.refund, 1507.283883 * 0.375);
});

test("a headline announces the shortage in the quarter it starts, and another its end", () => {
  for (const shortage of [13, 24]) {
    let g: Game = withShortage({ ...newGame(1), cash: 1e6 }, shortage);
    while (!g.outcome) g = apply(g, end);
    const said = (text: string) => g.headlines.filter((h) => h.text === text).map((h) => h.quarter);
    assert.deepEqual([said(SHORTAGE_STARTS), said(SHORTAGE_ENDS)], [[shortage], [shortage + 4]]);
  }
});

test("until it starts, nothing a player can see gives away when compute will run short", () => {
  const seen = (shortage: number) => {
    let g: Game = withShortage({ ...withModel(40), quarter: 11, cash: 1e5 }, shortage);
    const shown = [];
    for (; g.quarter < 23; g = apply(g, end)) {
      g = play({ ...g, focus: 9 }, { type: "test", family: "Attention", size: 100 }, buy, atSize(1000), { type: "kill" });
      const { secret: _, ...rest } = g;
      shown.push({ ...rest, price: computePrice(g), machines: clusterPrice(g), resale: g.clusters.map((c) => resalePrice(g, c)), saves: machinesWouldSave(g, 500), short: inShortage(g), dates: shortageSoFar(g) });
    }
    return shown;
  };
  const [sooner, later] = [seen(18), seen(23)];
  assert.deepEqual(sooner.slice(0, 7), later.slice(0, 7));
  assert.notDeepEqual(sooner[7], later[7], "from Q2 2021 they differ");
});

test("the shortage leaves the game's own dice and every other headline as they were", () => {
  const told = (shortage: number) => {
    let g: Game = withShortage({ ...newGame(7), cash: 1e6 }, shortage);
    while (!g.outcome) g = apply(g, end);
    return [g.rng, g.headlines.filter((h) => h.text !== SHORTAGE_STARTS && h.text !== SHORTAGE_ENDS)];
  };
  assert.deepEqual(told(13), told(99));
});

/** The same game with usage growing at a chosen rate. */
const withUsage = (g: Game, usageRate: number): Game => ({ ...g, secret: { ...g.secret, usageRate } });

test("each game is dealt one of three rates at which usage grows, each as likely as the others", () => {
  const dealt = Array.from({ length: 3000 }, (_, seed) => newGame(seed).secret.usageRate);
  for (const rate of [0.06, 0.1, 0.14]) {
    const share = dealt.filter((r) => r === rate).length / dealt.length;
    assert.ok(share > 0.3 && share < 0.37, `${rate}: ${share}`);
  }
  assert.deepEqual([...new Set(dealt)].sort(), [0.06, 0.1, 0.14]);
});

/** A company selling the API and Chat from some quarter, with a model good enough to keep selling, and clusters bought in these ones. */
const serving = (quarter: number, ...bought: number[]): Game =>
  play(withMachines({ ...withModel(70), quarter, cash: 1e5, engineers: 2 }, ...bought), launch("api"), launch("chat"));

test("a dollar of serving cost needs a unit of compute until Q1 2023, and more each quarter after, by the game's own rate", () => {
  assert.equal(quarterName(C.usageFrom), "Q1 2023");
  for (const [rate, times] of [[0.06, [1, 1, 1, 1.06, 1.1236]], [0.1, [1, 1, 1, 1.1, 1.21]], [0.14, [1, 1, 1, 1.14, 1.2996]]] as const) {
    let g = withUsage(serving(23), rate);
    for (const usage of times) {
      g = apply(g, end);
      const { revenue, need } = g.history.at(-1)!;
      near(need!, revenue * 0.25 * usage);
    }
  }
});

test("high effort, efficient serving and what's on sale change what customers need as they change the cost", () => {
  // Two quarters of 10% on top of the first.
  const company = withUsage(withStrengths(reasoningCompany(), { serving: "breakthrough" }), 0.1);
  const g: Game = { ...company, quarter: 27, cash: 1e4 };
  const closed = (g: Game) => { const { sales, need } = apply(g, end).history.at(-1)!; return { api: sales.api ?? 0, chat: sales.chat ?? 0, need: need! }; };
  const served: Game["projects"] = [{ technique: "serving", steps: 3, readings: [], worked: 1 }];
  for (const [then, onApi, onChat] of [
    [g, 0.25, 0.25], [apply(g, effort("api", "high")), 0.35, 0.25], [{ ...g, projects: served }, 0.1, 0.1], [apply(g, { type: "retire", product: "chat" }), 0.25, 0],
  ] as const) {
    const { api, chat, need } = closed(then);
    near(need, (api * onApi + chat * onChat) * 1.21);
  }
  const none = apply(play(g, { type: "retire", product: "chat" }, { type: "retire", product: "api" }), end).history.at(-1)!;
  assert.deepEqual([none.need, none.usage, none.saved], [undefined, undefined, 0], "nobody to serve, and no usage to see");
});

test("machines cover the share of the serving bill that they cover of what customers need", () => {
  for (const [quarter, usage] of [[24, 1], [25, 1], [26, 1.14], [28, 1.481544], [40, 7.137937978388]] as const) {
    const g = withUsage(serving(quarter, quarter - 1), 0.14);
    const after = apply(g, end), { revenue, saved } = after.history.at(-1)!;
    const bill = revenue * 0.25;
    assert.ok(bill * usage > 250, "more than the machines can serve");
    near(saved, 250 / usage);
    near(kept(g, after), revenue - bill + 250 / usage);
    // With machines to spare, the whole bill, however much each customer uses.
    const plenty = withMachines(g, ...Array<number>(29).fill(quarter - 1));
    near(apply(plenty, end).history.at(-1)!.saved, bill);
  }
});

test("once usage has grown, what a job leaves of the machines serves fewer customers too", () => {
  // Two quarters of 10%, of which the player has seen one.
  const g = apply(withUsage(serving(26, 26), 0.1), end);
  const probe: Action = { type: "test", family: "Attention", size: 100, machines: true };
  near(machinesWouldSave(g, 100).run, 100 * computePrice(g) + 150 / 1.1);
  near(apply(apply(g, probe), end).history.at(-1)!.saved, 150 / 1.21);
});

test("a company without machines gets the same results whatever its usage", () => {
  const results = (rate: number) => {
    let g = withUsage(serving(22), rate);
    while (!g.outcome) g = apply(g, end);
    const { secret: _, history, ...rest } = g;
    return { ...rest, score: finalScore(g), history: history.map(({ need: _, usage: __, ...h }) => h) };
  };
  assert.deepEqual(results(0.06), results(0.14));
});

/** Everything the rules offer for showing about machines and serving, for a company that may buy or sell one. */
const shownOfServing = (g: Game) => {
  const [bought, sold] = [buy, sell].map((a) => (blocked(g, a) ? null : apply(g, a)));
  const { secret: _, ...rest } = g;
  return [
    rest, runway(g), anotherWouldSave(g), machinesWouldSave(g, 500), betterOnRun(g, 300), needFor(g), poolLeft(g), ...[0, 4000, poolLeft(g)].map((size) => shortfall(g, size)), betsCompany(g, g.cash * 0.6, true),
    ...[bought, sold].map((then) => then && [then.cash, runway(then), anotherWouldSave(then)]),
  ];
};

test("until a quarter ends, nothing a player can see depends on how much compute its customers will use", () => {
  for (const sold of [true, false]) {
    for (let g: Game = { ...serving(22, 20, 21, 21), focus: 9, cash: 3000 }; !g.outcome; g = { ...apply(g, end), focus: 9 }) {
      if (!sold) g = { ...g, products: [] };
      const [slow, middling, fast] = [0.06, 0.1, 0.14].map((rate) => shownOfServing(withUsage(g, rate)));
      assert.deepEqual(slow, fast, quarterName(g.quarter));
      assert.deepEqual(middling, fast, quarterName(g.quarter));
    }
  }
});

test("the end of Q2 2023 is the first to show how fast usage grows", () => {
  const seen = (rate: number) => {
    const shown = [];
    for (let g = withUsage(serving(23, 22, 22), rate); g.quarter < 28; g = apply(g, end)) shown.push(shownOfServing(g));
    return shown;
  };
  const [slow, fast] = [seen(0.06), seen(0.14)];
  assert.deepEqual(slow.slice(0, 4), fast.slice(0, 4), "Q3 2022 to Q2 2023");
  assert.notDeepEqual(slow[4], fast[4], "from Q3 2023");
});

test("runway, another cluster and what machines save on customers all go by the usage last seen", () => {
  // Serving cost $500k last quarter, and took 1.5 units of compute for each dollar.
  const g: Game = {
    ...withMachines(newGame(1), 29), quarter: 30, cash: 1000, researchers: 40, products: [{ id: "api", since: 1, effort: "normal" }],
    history: [{ quarter: 29, revenue: 2000, sales: { api: 2000 }, saved: 0, need: 750, usage: 1.5, cash: 0 }],
  };
  near(machinesWouldSave(g, 100).customers, 250 / 1.5);
  // Next quarter the first gives 237.5, and the two together cover 487.5 of the 750.
  near(anotherWouldSave(g), 250 / 1.5);
  near(anotherWouldSave(withMachines(g, 29, 29, 29)), (750 - 3 * 237.5) / 1.5);
  near(runway(g), 1000 / (burn(g) - 1500 - 250 / 1.5));
  // A quarter with nothing to sell shows nothing new about usage.
  near(machinesWouldSave({ ...g, history: [...g.history, { quarter: 30, revenue: 0, sales: { api: 2000 }, saved: 0, cash: 0 }] }, 100).customers, 250 / 1.5);
});

/** A company selling the API and Chat, and what one of its quarters would be if it did nothing. */
const quiet = (g: Game) => apply(g, end).history.at(-1)!;
/** An experiment of any size, for taking compute from customers. */
const experiment = (size: number, machines = false): Action => ({ type: "test", family: "Attention", size, ...(machines && { machines }) });
/** The most a company without machines can rent, by the design's table: 8M in Q1 2023, and 3% more each quarter. */
const LIMITS = [[25, 8000], [26, 8240], [28, 8741.816], [32, 9838.990923399], [40, 12463.739332806]] as const;

test("from Q1 2023 only so much compute can be rented each quarter, and 3% more each quarter after", () => {
  assert.equal(poolLeft({ ...newGame(1), quarter: 24 }), Infinity);
  for (const [quarter, most] of LIMITS) near(poolLeft({ ...newGame(1), quarter }), most);
  // Machines add what they give, from when they arrive.
  near(poolLeft({ ...withMachines(newGame(1), 24, 25), quarter: 25 }), 8250);
});

test("a run or an experiment may take the whole pool, and one bigger than what's left is refused with the reason", () => {
  const g = { ...withMachines(rich(newGame(1)), 24), quarter: 25 };
  assert.equal(blocked(g, experiment(8250)), null);
  assert.equal(blocked(g, experiment(8251)), "There's only 8.25M of compute left to get this quarter.");
  assert.equal(blocked(g, { ...atSize(8251), machines: true } as Action), "There's only 8.25M of compute left to get this quarter.");
  const some = apply(g, experiment(5000));
  near(poolLeft(some), 3250);
  assert.equal(blocked(some, experiment(3251)), "There's only 3.25M of compute left to get this quarter.");
  const none = apply(some, experiment(3250));
  assert.deepEqual([poolLeft(none), blocked(none, experiment(30))], [0, "Your runs and experiments have used all the compute there is until next quarter."]);
  near(poolLeft(apply(none, end)), 8240 + 237.5);
  // Nothing of the kind before then.
  assert.equal(blocked({ ...rich(newGame(1)), quarter: 24 }, experiment(1e5)), null);
});

test("what a run took stays used when it's killed", () => {
  const g = play({ ...rich(newGame(calmSeed())), quarter: 25 }, atSize(6000), { type: "kill" });
  near(poolLeft(g), 2000);
});

test("a job too big to rent uses the player's own machines for the rest, even if they're meant for customers", () => {
  const g = { ...withMachines(rich(newGame(1)), 24, 24), quarter: 25 };
  const { size, byMachines, cost } = apply(g, experiment(8100)).evidence.at(-1)!;
  assert.deepEqual([size, byMachines], [8100, 100]);
  near(cost, 8000 * computePrice(g));
  near(freeCompute(apply(g, experiment(8100))), 400);
  assert.equal(machinesBusy(apply(g, experiment(8500))), true);
  assert.equal(apply(g, experiment(8000)).evidence.at(-1)!.byMachines, undefined, "it rents all it can first");
  near(sizeFor(g, 1e5), 8500);
  near(sizeFor(g, 1000), 1000 / computePrice(g));
});

test("whether machines work on a job or stay on customers decides which bill they save, and not how many customers are served", () => {
  const g = serving(25, 24, 24, 24);
  const [own, rent] = [true, false].map((machines) => apply(g, experiment(8500, machines)));
  near(poolLeft(own!), poolLeft(rent!));
  const [a, b] = [quiet(own!), quiet(rent!)];
  near(a.revenue, b.revenue);
  assert.ok(a.turnedAway! > 0 && b.turnedAway! > 0);
  // Its 750k all went on the job in one, and 250k of it stayed behind in the other.
  assert.equal(a.saved, 0);
  near(b.saved, 250);
});

test("too little compute cuts every product's sales by the same share, and cash counts the sales made", () => {
  const g = withUsage(serving(27), 0.1);
  const all = quiet(g);
  assert.equal(all.turnedAway, undefined, "there's plenty for everyone");
  for (const share of [0.25, 1]) {
    const short = apply(g, experiment(poolLeft(g) - all.need! * (1 - share)));
    const after = apply(short, end), h = after.history.at(-1)!;
    near(h.turnedAway!, share);
    near(h.need!, all.need!);
    for (const id of ["api", "chat"] as const) near(h.sales[id]!, all.sales[id]! * (1 - share));
    near(h.revenue, all.revenue * (1 - share));
    near(after.revenue, h.revenue);
    near(kept(short, after), h.revenue * 0.75);
    // They all come back once there's room.
    const next = quiet(after);
    near(next.revenue, quiet(apply(g, end)).revenue);
    assert.equal(next.turnedAway, undefined);
  }
});

test("the board judges the sales made", () => {
  const g: Game = { ...serving(27), board: { target: 1000, due: 20, confidence: 2 } };
  assert.ok(quiet(g).revenue > 1000);
  assert.equal(apply(g, end).board!.confidence, 3);
  assert.equal(apply(apply(g, experiment(poolLeft(g))), end).board!.confidence, 1);
});

test("turning customers away doesn't buy an easier target from the next investors", () => {
  const g = serving(27);
  const [served, starved] = [apply(g, end), apply(apply(g, experiment(poolLeft(g))), end)];
  assert.equal(boardTargetIfRaised(starved), boardTargetIfRaised(served));
  assert.ok(valuation(starved) < valuation(served), "but they pay for the sales it made");
});

test("retiring a product or turning down its effort frees compute the same quarter", () => {
  const g: Game = { ...apply({ ...reasoningCompany(), quarter: 27, cash: 1e5 }, effort("api", "high")), focus: 9 };
  const short = apply(g, experiment(poolLeft(g) - quiet(g).need! / 2));
  const away = (g: Game) => quiet(g).turnedAway ?? 0;
  assert.ok(away(short) > 0);
  assert.ok(away(apply(short, effort("api", "normal"))) < away(short));
  assert.ok(away(apply(short, { type: "retire", product: "chat" })) < away(short));
  // The player can see it straight away, by last quarter's sales.
  const seen = apply(apply(g, end), experiment(8000));
  assert.ok(needFor(apply(seen, effort("api", "normal"))) < needFor(seen));
});

test("a shortage still on in 2023 doubles the price of renting and leaves the limit alone", () => {
  const [short, usual] = [24, 13].map((q) => ({ ...withShortage(rich(newGame(1)), q), quarter: 26 }));
  near(computePrice(short!), 2 * computePrice(usual!));
  near(poolLeft(short!), 8240);
  near(poolLeft(short!), poolLeft(usual!));
});

test("what a job would turn away goes by last quarter, and says when it would cost the board's patience or the final valuation", () => {
  // They needed 1.5M, at a dollar and a half for each of serving cost.
  const g: Game = {
    ...newGame(1), quarter: 27, products: [{ id: "api", since: 1, effort: "normal" }],
    history: [{ quarter: 26, revenue: 4000, sales: { api: 4000 }, saved: 0, need: 1500, usage: 1.5, cash: 0 }],
  };
  const left = poolLeft(g);
  assert.deepEqual(shortfall(g), { share: 0, sales: 0, missesTarget: false, ousts: false, valuation: 0 });
  assert.equal(shortfall(g, left - 1500 - 1e-9).share, 0);
  const some = shortfall(g, left - 1200);
  near(some.share, 0.2);
  near(some.sales, 800);
  near(shortfall(g, left).share, 1);
  // Once it has turned some away, it goes by what customers wanted.
  const after: Game = { ...g, history: [{ ...g.history[0]!, revenue: 0, sales: { api: 0 }, wanted: { api: 4000 }, turnedAway: 1 }] };
  near(shortfall(after, left - 1200).sales, 800);
  const answers = (g: Game) => { const { missesTarget, ousts } = shortfall(g, left - 1200); return [missesTarget, ousts]; };
  const board = (target: number, due: number, confidence: number): Game => ({ ...g, board: { target, due, confidence } });
  assert.deepEqual(answers(board(3100, 27, 1)), [false, false]);
  assert.deepEqual(answers(board(3300, 28, 1)), [false, false], "the board isn't looking yet");
  assert.deepEqual(answers(board(3300, 27, 3)), [true, false]);
  assert.deepEqual(answers(board(3300, 27, 1)), [true, true]);
  const last = { ...g, quarter: C.quarters };
  near(shortfall(last, poolLeft(last) - 1200).valuation, 12 * 800);
});

test("runway counts the customers a job turns away this quarter, and has them back in the next", () => {
  const g: Game = {
    ...newGame(1), quarter: 27, cash: 1000, researchers: 20, products: [{ id: "api", since: 1, effort: "normal" }],
    history: [{ quarter: 26, revenue: 2000, sales: { api: 2000 }, saved: 0, need: 500, usage: 1, cash: 0 }],
  };
  assert.equal(runway(g), Infinity);
  const busy = { ...g, rented: 8000 * 1.03 ** 2 };
  near(runway({ ...busy, cash: 900 }), 900 / burn(g));
  assert.equal(runway(busy), Infinity);
  // The same after a quarter in which nobody was served.
  assert.equal(runway({ ...g, history: [{ ...g.history[0]!, revenue: 0, sales: { api: 0 }, wanted: { api: 2000 }, turnedAway: 1 }] }), Infinity);
});

test("a headline in Q1 2022 warns that renting will be limited, and uses none of the game's dice", () => {
  const warning = limitHeadline();
  let g: Game = { ...newGame(7), cash: 1e6 };
  while (!g.outcome) g = apply(g, end);
  assert.deepEqual(g.headlines.filter((h) => h.text === warning).map((h) => quarterName(h.quarter)), ["Q1 2022"]);
  assert.match(warning, /From Q1 2023 .*8\.00M.* customers will use more/);
  // No limit anyone would notice, and no word of it.
  const [notice, limit] = [C.limitNotice, C.rentLimit];
  try {
    [C.limitNotice, C.rentLimit] = [99, 1e9];
    let free: Game = { ...newGame(7), cash: 1e6 };
    while (!free.outcome) free = apply(free, end);
    assert.deepEqual([free.rng, free.headlines], [g.rng, g.headlines.filter((h) => h.text !== warning)]);
  } finally { [C.limitNotice, C.rentLimit] = [notice, limit]; }
});

test("until the end of 2022 a game is the same whatever the limit will be", () => {
  const usual = C.rentLimit;
  const played = (limit: number) => {
    C.rentLimit = limit;
    try {
      let g: Game = { ...serving(19, 18), focus: 9 };
      for (; g.quarter < C.usageFrom; g = { ...apply(g, end), focus: 9 }) g = apply(apply(g, experiment(20000)), experiment(300, true));
      return { ...g, headlines: g.headlines.filter((h) => h.quarter !== C.limitNotice) };
    } finally { C.rentLimit = usual; }
  };
  assert.deepEqual(played(1), played(8000));
});

const sign: Action = { type: "deal" };

test("from Q1 2024 a cloud giant offers compute for 8% of the company, once, for 2 focus and no money", () => {
  const g: Game = { ...serving(29), focus: 3, stake: 0.5 };
  assert.equal(dealOnOffer(g), true);
  assert.equal(stakeAfterDeal(g), 0.46);
  const signed = apply(g, sign);
  assert.deepEqual([signed.focus, signed.cash, signed.stake, signed.rounds, signed.board], [1, g.cash, 0.46, [], null]);
  assert.equal(dealOnOffer(signed), false);
  assert.equal(blocked({ ...signed, focus: 9 }, sign), "You've already signed the only deal on offer.");
  assert.equal(blocked(apply(signed, end), sign), "You've already signed the only deal on offer.");
});

test("the deal is refused, with the reason, too early, too late, without the focus or during a run", () => {
  for (const [change, why] of [
    [{ quarter: 28 }, "Nobody has offered you a deal yet."], [{ focus: 1 }, "Needs 2 focus."], [{ quarter: C.quarters }, "Its compute would start after the game ends."],
  ] as const) assert.equal(blocked({ ...serving(29), ...change }, sign), why);
  assert.deepEqual([28, 29, 39, 40].map((quarter) => dealOnOffer({ ...newGame(1), quarter })), [false, true, true, false]);
  assert.equal(blocked(apply({ ...rich(newGame(calmSeed())), quarter: 29 }, atSize(400)), sign), "A training run is in progress.");
});

test("a deal signed late is cut short by the end of the game", () => {
  assert.deepEqual([29, 34, 35, 39].map((signed) => Object.values(dealDates(signed))), [[30, 35, 6], [35, 40, 6], [36, 40, 5], [40, 40, 1]]);
});

test("the deal isn't a round: it leaves the board, its target and the next round as they were", () => {
  const g: Game = { ...serving(29), focus: 9, revenue: 5000, rounds: [{ amount: 500, quarter: 20 }], board: { target: 4000, due: 24, confidence: 2 } };
  const signed = apply(g, sign);
  assert.deepEqual([signed.board, signed.rounds, roundClosed(signed), maxRaise(signed), boardTargetIfRaised(signed)], [g.board, g.rounds, roundClosed(g), maxRaise(g), boardTargetIfRaised(g)]);
});

/** The same company with the cloud deal signed in some quarter. */
const withDeal = (g: Game, signed: number): Game => ({ ...g, deal: { signed, used: null, left: 0 } });

test("the deal's compute joins the pool for exactly six quarters, starting with the next, and what's left over is lost", () => {
  let g = apply({ ...rich(newGame(1)), quarter: 29, products: [] }, sign);
  const added = [];
  for (; g.quarter <= 37; g = apply(g, end)) added.push(Math.round(poolLeft(g) - poolLeft({ ...g, deal: null })));
  assert.deepEqual(added, [0, 4000, 4000, 4000, 4000, 4000, 4000, 0, 0], "Q1 2024 to Q1 2026");
});

test("a run or an experiment takes the deal's compute first, then any machines it may use, and rents only the rest", () => {
  const g: Game = withDeal({ ...withMachines(rich(newGame(1)), 29, 29), quarter: 30 }, 29);
  for (const [size, machines, byDeal, byMachines, rented] of [
    [1000, false, 1000, undefined, 0], [1000, true, 1000, undefined, 0], [4300, true, 4000, 300, 0], [5000, true, 4000, 500, 500], [5000, false, 4000, undefined, 1000],
  ] as const) {
    const after = apply(g, experiment(size, machines)), e = after.evidence.at(-1)!;
    assert.deepEqual([e.byDeal, e.byMachines], [byDeal, byMachines], `${size}`);
    near(e.cost, rented * computePrice(g));
    near(g.cash - after.cash, e.cost);
    near(poolLeft(g) - poolLeft(after), size);
  }
  // Too big for the deal and all there is to rent, so it needs machines whatever the player would rather.
  const most = apply(g, experiment(poolLeft(g) - 200));
  near(most.evidence.at(-1)!.byMachines!, 300);
  near(freeCompute(most), 200);
  near(sizeFor(g, 1000), 4000 + 1000 / computePrice(g));
  near(sizeFor(g, 1000, true), 4500 + 1000 / computePrice(g));
  near(sizeFor(g, 1e5), poolLeft(g));
});

test("what one job leaves of the deal's compute can go to another that quarter, and it's all there again in the next", () => {
  const g: Game = withDeal({ ...rich(newGame(calmSeed())), quarter: 30 }, 29);
  const two = play(g, experiment(3000), experiment(1500));
  assert.deepEqual(two.evidence.map((e) => e.byDeal), [3000, 1000]);
  near(two.evidence[1]!.cost, 500 * computePrice(g));
  assert.equal(apply(apply(two, end), experiment(4000)).evidence.at(-1)!.cost, 0);
  const killed = play(g, atSize(3000), { type: "kill" });
  assert.deepEqual([killed.lastRun!.run.byDeal, killed.evidence.at(-1)!.byDeal, killed.lastRun!.refund, killed.cash], [3000, 3000, 0, g.cash]);
  near(poolLeft(killed), poolLeft(g) - 3000);
});

test("machines that a job didn't need, because the deal did it all, haven't worked and can still be sold", () => {
  const g = withDeal({ ...withMachines(rich(newGame(1)), 29), quarter: 30 }, 29);
  const after = apply(g, experiment(4000, true));
  assert.deepEqual([freeCompute(after), blocked(after, sell)], [250, null]);
  assert.match(blocked(apply(g, experiment(4001, true)), sell)!, /can't be sold|can be sold until the next/);
});

test("on customers the deal saves the serving bill as machines do, before them, and what a run took can't", () => {
  // By Q2 2024, usage has grown 10% five times.
  const g = withDeal(withUsage(serving(30, 29), 0.1), 29);
  const bill = (after: Game) => after.history.at(-1)!.revenue * 0.25;
  const all = apply(g, end);
  near(all.history.at(-1)!.savedByDeal!, bill(all));
  assert.equal(all.history.at(-1)!.saved, 0, "it leaves the machines nothing to do");
  near(kept(g, all), all.revenue);
  // An experiment leaves 100k of it, and the machines carry on from there.
  const busy = apply(g, experiment(3900)), after = apply(busy, end);
  near(after.history.at(-1)!.savedByDeal!, 100 / 1.61051);
  near(after.history.at(-1)!.saved, 250 / 1.61051);
  near(kept(busy, after), after.revenue - bill(after) + 350 / 1.61051);
  assert.equal(quiet(withDeal(g, 23)).savedByDeal, undefined, "it's over");
  assert.equal(quiet(withDeal(g, 30)).savedByDeal, undefined, "it hasn't begun");
});

test("the deal serves customers there'd be no compute for without it", () => {
  const g = withUsage(serving(30), 0.1);
  const { need } = quiet(g);
  const taken = 8000 * 1.03 ** 5 - need! / 2;
  near(quiet(apply(g, experiment(taken))).turnedAway!, 0.5);
  assert.equal(quiet(apply(withDeal(g, 29), experiment(taken))).turnedAway, undefined);
  // It makes no difference which of the compute the job took.
  near(quiet(apply(withDeal(g, 29), experiment(taken + 4000))).turnedAway!, 0.5);
  const next = apply(g, end);
  assert.deepEqual([shortfall(withDeal(next, 29), taken).share, shortfall(next, taken).share > 0], [0, true], "and what a job would turn away says so first");
});

test("runway counts what the deal saves only while it lasts", () => {
  // Serving cost $5M last quarter. It loses $1,040k a quarter while the deal pays for $4M of that, and $5,040k otherwise.
  const g = (signed: number, researchers = 444, cash = 10000): Game => ({
    ...newGame(1), quarter: 30, cash, researchers, products: [{ id: "api", since: 1, effort: "normal" }], deal: { signed, used: null, left: 0 },
    history: [{ quarter: 29, revenue: 20000, sales: { api: 20000 }, saved: 0, need: 5000, usage: 1, cash: 0 }],
  });
  near(runway(g(29)), 6 + (10000 - 6 * 1040) / 5040);
  near(runway(g(26)), 3 + (10000 - 3 * 1040) / 5040);
  near(runway(g(24)), 1 + (10000 - 1040) / 5040);
  near(runway(g(23)), 10000 / 5040);
  near(runway(g(30)), 1 + (10000 - 5040) / 1040);
  // A job that takes it all puts the bill back for this quarter only.
  near(runway(apply(g(29), experiment(4000))), 1 + 4960 / 1040);
  // A company it makes profitable has to look past its end.
  near(runway(g(29, 400, 1000)), 6 + (1000 + 6 * 940) / 3060);
  assert.equal(runway(g(29, 300)), Infinity);
});

test("runway counts the end of the deal, the second payment on a data centre and its arrival, each in its own quarter", () => {
  // Serving cost $5M last quarter. The deal pays for $4M of that until Q4 2024, and the data centre for all of it from Q1 2025, for $500k.
  const g = (cash: number): Game => ({
    ...newGame(1), quarter: 30, cash, researchers: 444, products: [{ id: "api", since: 1, effort: "normal" }], deal: { signed: 26, used: null, left: 0 }, centres: [{ size: 5000, ordered: 29 }],
    history: [{ quarter: 29, revenue: 20000, sales: { api: 20000 }, saved: 0, need: 5000, usage: 1, cash: 0 }],
  });
  near(runway(g(15000)), 3 + (15000 - 3 * 1040 - 11250) / 540);
  near(runway(g(13000)), 2 + (13000 - 2 * 1040) / 12290);
  // A gap of a quarter between the two costs the full bill.
  near(runway({ ...g(20000), deal: { signed: 25, used: null, left: 0 } }), 3 + (20000 - 2 * 1040 - 16290) / 540);
});

test("what machines and another cluster would save counts only what the deal doesn't", () => {
  // Customers cost $4.4M to serve and take as much compute, and the deal covers 4M of it.
  const g: Game = {
    ...withMachines(newGame(1), 29), quarter: 30, cash: 1e5, products: [{ id: "api", since: 1, effort: "normal" }], deal: { signed: 29, used: null, left: 0 },
    history: [{ quarter: 29, revenue: 17600, sales: { api: 17600 }, saved: 0, need: 4400, usage: 1, cash: 0 }],
  };
  // Next quarter the first gives 237.5 of the 400 that are left.
  near(anotherWouldSave(g), 162.5);
  // A job the deal can do needs no machines. A bigger one leaves nothing of the deal for customers either way.
  const small = machinesWouldSave(g, 1000);
  near(small.run, small.customers);
  const big = machinesWouldSave(g, 4100);
  near(big.run, 100 * computePrice(g) + 150);
  near(big.customers, 250);
  assert.equal(betterOnRun(g, 1000), false);
});

test("the deal adds nothing to the final score but the share it cost", () => {
  const g: Game = { ...serving(C.quarters), stake: 0.5, products: [] };
  near(finalScore(apply(withDeal(g, 36), end)), finalScore(apply(g, end)));
});

test("a game with the deal replays from the same seed and actions, no state is changed by an action, and nothing shown gives away how fast usage grows", () => {
  const script: Action[] = [sign, end, experiment(3000), experiment(3000, true), end, atSize(9000), { type: "kill" }, end, sell, ...wait(5)];
  const start: Game = { ...serving(29, 28), focus: 3 };
  let step = start;
  for (const a of script) {
    const before = structuredClone(step), next = apply(step, a);
    assert.deepEqual(step, before, a.type);
    const [slow, fast] = [0.06, 0.14].map((rate) => shownOfServing(withUsage(next, rate)));
    assert.deepEqual(slow, fast);
    step = next;
  }
  assert.deepEqual(step, play({ ...serving(29, 28), focus: 3 }, ...script));
  assert.equal(step.quarter, 37);
});

const signing: Action = { type: "sign" };

/** A company in some quarter whose products could have sold this much in the last, if it had served everyone. */
const wanting = (quarter: number, sales: number, seed = 1): Game => ({
  ...newGame(seed), quarter, history: [{ quarter: quarter - 1, revenue: sales, sales: { api: sales }, saved: 0, need: sales / 4, usage: 1, cash: 0 }],
});

test("from Q1 2023 to Q4 2026 a big customer makes one offer a quarter, within the design's limits", () => {
  assert.deepEqual([24, 25, 40].map((q) => [quarterName(q), !!offerNow(wanting(q, 1e6))]), [["Q4 2022", false], ["Q1 2023", true], ["Q4 2026", true]]);
  const seen = LIMITS.flatMap(([quarter, limit]) => Array.from({ length: 300 }, (_, seed) => {
    const { size, fee, score, quarters } = offerNow(wanting(quarter, 1e6, seed))!;
    return { share: size / limit, price: fee / size, gap: score - (16 + 1.5 * (quarter - 1)), quarters };
  }));
  for (const [of, low, high] of [["share", 0.15, 0.45], ["price", 0.62, 1.85], ["gap", -15, 5]] as const) {
    const all = seen.map((o) => o[of]).sort((a, b) => a - b), room = (high - low) / 50;
    // They're rounded to whole numbers, and reach nearly all the way at both ends.
    assert.ok(all[0]! > low - 0.001 && all[0]! < low + room && all.at(-1)! < high + 0.001 && all.at(-1)! > high - room, `${of}: ${all[0]} to ${all.at(-1)}`);
  }
  for (const quarters of [2, 3, 4]) assert.ok(Math.abs(seen.filter((o) => o.quarters === quarters).length / seen.length - 1 / 3) < 0.05);
});

test("no fee is more than a quarter of what products could have sold last quarter, and a bigger offer comes in smaller at the same price", () => {
  const big = offerNow(wanting(30, 1e6))!;
  assert.deepEqual(offerNow(wanting(30, big.fee * 4)), big);
  for (const sales of [4000, 1000, 200]) {
    const { size, fee, ...rest } = offerNow(wanting(30, sales))!;
    assert.ok(fee <= sales / 4 && fee > sales / 4 - 1, `${fee}`);
    assert.ok(Math.abs(fee / size / (big.fee / big.size) - 1) < 0.05);
    assert.deepEqual(rest, { customer: big.customer, score: big.score, quarters: big.quarters });
  }
  // It goes by what customers wanted, so a big run doesn't frighten the next one off.
  const starved = wanting(30, 4000);
  starved.history = [{ ...starved.history[0]!, revenue: 0, sales: { api: 0 }, wanted: { api: 4000 }, turnedAway: 1 }];
  assert.deepEqual(offerNow(starved), offerNow(wanting(30, 4000)));
  assert.deepEqual([wanting(30, 0), { ...newGame(1), quarter: 30, history: [] }].map(offerNow), [null, null], "nobody asks a company that sells nothing");
});

test("no choice changes which offers come, and none of a game's asks twice", () => {
  const offers = (then: (g: Game) => Game) => {
    const all = [];
    for (let g: Game = { ...serving(24), cash: 1e6 }; !g.outcome; g = apply(then({ ...g, focus: 9 }), end)) if (g.quarter > 24) all.push(offerNow(g)!);
    return all.map(({ customer, score, quarters }) => ({ customer, score, quarters }));
  };
  const idle = offers((g) => g);
  assert.equal(new Set(idle.map((o) => o.customer)).size, 16);
  assert.deepEqual(offers((g) => apply(apply(g, experiment(8000)), { type: "consult" })), idle);
  assert.deepEqual(offers((g) => (blocked(g, signing) ? g : apply(g, signing))), idle);
  // Neither an offer nor whoever makes it uses the game's own dice.
  assert.equal(new Set(Array.from({ length: 40 }, (_, seed) => offerNow(wanting(25, 1e6, seed))!.customer)).size > 10, true);
});

test("signing takes 1 focus and starts at once, and a refusal says why", () => {
  const g: Game = { ...wanting(30, 1e5), focus: 1 };
  const offer = offerNow(g)!;
  const scoring = (score: number): Game => ({ ...g, models: withModel(score).models });
  const signed = apply(scoring(offer.score), signing);
  assert.deepEqual([signed.focus, signed.cash, signed.contracts], [0, g.cash, [{ ...offer, signed: 30 }]]);
  near(promised(signed), offer.size);
  for (const [refused, why] of [
    [scoring(offer.score - 0.1), `They want a text model that scores at least ${offer.score}. Your best scores ${(offer.score - 0.1).toFixed(1)}.`],
    [g, `They want a text model that scores at least ${offer.score}. You haven't one.`],
    [{ ...scoring(90), focus: 0 }, "Needs 1 focus."],
    [{ ...scoring(90), history: [] }, "Nobody offers a contract to a company that sold nothing last quarter."],
    [{ ...scoring(90), quarter: 24 }, "Nobody will offer you a contract until Q1 2023."],
    [{ ...signed, focus: 9 }, "You've signed this quarter's offer. There'll be another in Q3 2024."],
  ] as [Game, string][]) assert.equal(blocked(refused, signing), why);
  assert.equal(blocked(apply({ ...rich(newGame(calmSeed())), quarter: 30 }, atSize(400)), signing), "A training run is in progress.");
});

/** A contract with somebody for this much compute and money a quarter, signed in some quarter. */
const contract = (size: number, fee: number, signed: number, quarters = 4, customer = "Somebody"): Contract => ({ customer, size, fee, score: 0, quarters, signed });
/** The same company with contracts already signed, oldest first. */
const promising = (g: Game, ...contracts: Contract[]): Game => ({ ...g, contracts });
/** An experiment that leaves this much of the pool. */
const leaving = (g: Game, left: number) => apply(g, experiment(poolLeft(g) - left));

test("a contract pays every quarter it lasts, takes compute before other customers do, and the rent on that is paid for", () => {
  let g = promising(serving(29), contract(2000, 3000, 29, 3));
  for (const paid of [true, true, true, false]) {
    const alone = quiet({ ...g, contracts: [] }), after: Game = apply(g, end), h = after.history.at(-1)!;
    assert.deepEqual([h.revenue, h.saved, after.revenue], [alone.revenue, 0, alone.revenue], "products sell as they would have");
    near(h.cash - alone.cash, paid ? 3000 - 2000 * computePrice(g) : 0);
    assert.deepEqual(h.contracts, paid ? { fees: 3000, cost: 2000 * computePrice(g), penalties: 0 } : undefined);
    g = after;
  }
  // With room for the contract and half the customers, it's the customers who go short.
  const busy = promising(serving(29), contract(2000, 3000, 29));
  const { need } = quiet(busy);
  const short = quiet(leaving(busy, 2000 + need! / 2));
  near(short.turnedAway!, 0.5);
  assert.equal(short.contracts!.fees, 3000);
});

test("contracts are served from the deal and the player's own compute before any that's rented, which is then not there for other customers", () => {
  const plain = withUsage(withMachines(serving(30), 29, 29, 29, 29), 0);
  const { need } = quiet(plain);
  assert.ok(need! > 200 && need! < 900);
  // The machines give 1M. What the contract leaves of that saves customers' bills, a dollar for each unit at this usage.
  for (const [size, forCustomers] of [[100, need!], [900, 100], [1000, 0], [1500, 0]] as const) {
    const g = promising(plain, contract(size, 3000, 30)), h = quiet(g);
    near(h.saved, Math.min(size, 1000) * computePrice(g) + forCustomers);
    near(h.cash - g.cash + burn(g), h.revenue * 0.75 + forCustomers + 3000 - Math.max(0, size - 1000) * computePrice(g));
  }
  const dealt = quiet(promising(withDeal(plain, 29), contract(3900, 3000, 30)));
  near(dealt.savedByDeal!, 3900 * computePrice(plain) + 100);
  near(dealt.saved, need! - 100);
});

test("a contract that can't be served in full pays nothing, takes no compute, costs two quarters' fees and is over", () => {
  const g = promising(serving(30), contract(2000, 3000, 29));
  const { need } = quiet(g);
  assert.deepEqual([contractsIn(leaving(g, 2000)).length, wouldBreak(leaving(g, 2000)).length, wouldBreak(leaving(g, 1999)).length], [1, 0, 1]);
  const busy = leaving(g, 1999), after = apply(busy, end), h = after.history.at(-1)!;
  assert.deepEqual(h.contracts, { fees: 0, cost: 0, penalties: 6000 });
  near(kept(busy, after), h.revenue * 0.75 - 6000);
  assert.equal(h.turnedAway, undefined, `there's 1999 for customers, who need ${need}`);
  assert.deepEqual([after.contracts[0]!.broken, contractsIn(after), promised(after)], [30, [], 0]);
  assert.equal(quiet(after).contracts, undefined, "it isn't paid for twice");
});

test("the oldest contract is served first, and one that's broken leaves its compute for the others", () => {
  const g = promising(serving(30), contract(3000, 3000, 28, 4, "First"), contract(2000, 2000, 29, 4, "Second"), contract(1000, 1000, 30, 4, "Third"));
  near(promised(g), 6000);
  const breaks = (left: number) => wouldBreak(leaving(g, left)).map((c) => c.customer);
  assert.deepEqual([6000, 5999, 4000, 3999, 2999, 1999, 999].map(breaks), [[], ["Third"], ["Second"], ["Second", "Third"], ["First", "Third"], ["First", "Second"], ["First", "Second", "Third"]]);
  const { contracts, cash } = apply(leaving(g, 2999), end);
  assert.deepEqual(contracts.map((c) => c.broken), [30, undefined, 30]);
  assert.ok(cash < g.cash);
});

test("a company that can't pay for the promise it broke goes bankrupt, with its products or without", () => {
  const g: Game = { ...promising(serving(30), contract(2000, 3000, 30)), cash: 6000 };
  const probe = experiment(poolLeft(g) - 1000);
  assert.equal(apply(apply({ ...g, cash: 30000 }, probe), end).outcome, null);
  const { outcome, history } = apply(apply(g, probe), end);
  assert.equal(outcome, "bankrupt");
  assert.equal(history.at(-1)!.contracts!.penalties, 6000);
});

test("the board counts fees as sales, in what it judges, what lets it hear of another round and what it asks for next, and investors ignore them", () => {
  const g: Game = { ...promising(serving(27), contract(500, 3000, 27)), rounds: [{ amount: 1, quarter: 20 }] };
  const { revenue } = quiet(g);
  const board = (target: number): Game => ({ ...g, board: { target, due: 20, confidence: 2 } });
  const [met, missed] = [revenue + 2999, revenue + 3001].map((target) => apply(board(target), end));
  assert.deepEqual([met!.board!.confidence, missed!.board!.confidence], [3, 1]);
  assert.equal(roundClosed(met!), null);
  assert.match(roundClosed(missed!)!, /^Investors will only put in more after a quarter that meets the board's target/);
  const alone = apply({ ...g, contracts: [] }, end), after = apply(g, end);
  assert.equal(valuation(after), valuation(alone));
  assert.equal(boardTargetIfRaised(after), Math.round((revenue + 3000) * 1.5));
  const last = (contracts: Contract[]) => apply({ ...serving(C.quarters), contracts }, end);
  const [with_, without] = [last([contract(500, 3000, 40)]), last([])];
  near(finalScore(with_) - finalScore(without), with_.cash - without.cash);
});

test("what a job would do to customers and to the board counts what's promised", () => {
  const g: Game = { ...apply(serving(26), end), rented: 0 };
  const need = needFor(g), signed = promising(g, contract(2000, 1000, 27));
  const { revenue } = g;
  near(shortfall(signed, poolLeft(g) - 2000 - need / 2).share, 0.5);
  assert.equal(shortfall(signed, poolLeft(g) - 2000 - need - 1).share, 0);
  // One it would break leaves its compute to everyone else.
  assert.equal(shortfall(signed, poolLeft(g) - 1999).share, 0);
  assert.deepEqual([2000, 1999].map((left) => wouldBreak(signed, poolLeft(g) - left).length), [0, 1]);
  const judged = (target: number): Game => ({ ...signed, board: { target, due: 20, confidence: 1 } });
  assert.equal(shortfall(judged(revenue + 999), 1000).missesTarget, false);
  assert.deepEqual([shortfall(judged(revenue + 999), poolLeft(g) - 1999)].map((s) => [s.missesTarget, s.ousts]), [[true, true]], "nobody's turned away, but the fee is lost");
});

test("what signing does to a quarter's cash counts the machines it takes from other customers, and the sales lost if they're turned away", () => {
  /** A quarter after it began to sell, with a model and the focus for any offer. */
  const selling = (rate: number, ...bought: number[]): Game => ({ ...apply({ ...withUsage(serving(29, ...bought), rate), models: withModel(99).models }, end), focus: 9 });
  /** What the quarter's end makes of it, signed against not. */
  const really = (g: Game) => apply(apply(g, signing), end).cash - apply(g, end).cash;
  const rents = selling(0), offer = offerNow(rents)!, rent = offer.size * computePrice(rents);
  near(signingMakes(rents), offer.fee - rent);
  near(signingMakes(rents), really(rents));
  // The machine was saving a dollar for each unit, and spares only the rent on a contract.
  const owns = selling(0, 28), taken = Math.min(offer.size, 250 * 0.95);
  near(signingMakes(owns), offer.fee - rent - taken * (1 - computePrice(owns)));
  near(signingMakes(owns), really(owns));
  // Usage has grown since, but nobody has seen by how much.
  near(signingMakes(withUsage(owns, 0.14)), signingMakes(owns));
  // With room for the contract and half the customers, the others' sales are gone, less what serving them costs.
  const busy = { ...rents, rented: poolLeft(rents) - offer.size - needFor(rents) / 2 };
  near(signingMakes(busy), offer.fee - rent - (rents.revenue / 2) * 0.75);
  // And one that would be broken at once costs its penalty.
  near(signingMakes({ ...rents, rented: poolLeft(rents) - offer.size + 1 }), -2 * offer.fee);
});

test("runway counts the fees to come and what serving them costs, until each contract ends", () => {
  // It burns $960k a quarter and sells nothing.
  const g = (cash: number, ...contracts: Contract[]): Game => ({ ...promising(newGame(1), ...contracts), quarter: 30, cash, researchers: 20 });
  assert.equal(burn(g(1)), 960);
  const rent = computePrice(g(1));
  const makes = 960 - 900 + 500 * rent;
  near(runway(g(2000)), 2000 / 960);
  near(runway(g(2000, contract(500, 900, 30, 3))), 3 + (2000 - 3 * makes) / 960);
  near(runway(g(2000, contract(500, 900, 28, 3))), 1 + (2000 - makes) / 960);
  near(runway(g(2000, contract(500, 900, 27, 3))), 2000 / 960);
  // One that more than pays its way still ends.
  near(runway(g(100, contract(500, 2000, 30, 2))), 2 + (100 + 2 * (2000 - 500 * rent - 960)) / 960);
  // Two that end apart.
  near(runway(g(5000, contract(500, 900, 29, 2), contract(500, 900, 30, 3))), 3 + (5000 - (2 * makes - 960) - 2 * makes) / 960);
  // Breaking one costs its penalty now, and there's nothing more to come.
  const busy = { ...g(9000, contract(500, 900, 30, 3)), rented: 8000 * 1.03 ** 5 - 499 };
  near(runway(busy), 1 + (9000 - 960 - 1800) / 960);
});

test("what machines save counts the rent they spare on contracts, for keeping them, buying another and choosing what they do", () => {
  const g: Game = promising({ ...withMachines(newGame(1), 29), quarter: 30, cash: 1e5 }, contract(400, 900, 30, 2));
  // Next quarter it's a year older and there's one more.
  near(anotherWouldSave(g), 162.5 * computePrice({ ...g, quarter: 31 }));
  assert.equal(anotherWouldSave({ ...g, quarter: 31 }), 0, "the contract is over by the time it arrives");
  // Whatever a run has rented this quarter is back by then, so nothing it breaks now changes the answer.
  const mixed: Game = { ...promising(serving(30), contract(4000, 900, 29, 4)), centres: [{ size: 4000, ordered: 20 }] };
  const busy = { ...mixed, rented: 8000 * 1.03 ** 5 - 100 };
  assert.deepEqual([mixed, busy].map((x) => wouldBreak(x).length), [0, 1]);
  assert.ok(anotherWouldSave(mixed) > 0);
  assert.deepEqual([anotherWouldSave(busy), anotherWouldServe(busy)], [anotherWouldSave(mixed), anotherWouldServe(mixed)]);
  // Nor does a promise that only another cluster would keep.
  const full = 8000 * 1.03 ** 6, over: Game = { ...g, clusters: [], contracts: [contract(full - 1000, 900, 30, 3), contract(1100, 900, 30, 3)] };
  assert.equal(anotherWouldSave(over), 250 * computePrice({ ...g, quarter: 31 }));
  assert.equal(anotherWouldServe(over), 0);
  const { run, customers } = machinesWouldSave(g, 100);
  near(run, customers);
});

test("a game with contracts replays from the same seed and actions, no state is changed by an action, and nothing shown gives away how fast usage grows", () => {
  const script: Action[] = [signing, end, experiment(3000), signing, end, atSize(8000), { type: "kill" }, end, signing, ...wait(5)];
  const start: Game = { ...serving(29, 28), focus: 3 };
  // Whatever is asked for, this one is good enough.
  start.models = withModel(99).models;
  const sold = apply(start, end);
  let step = sold;
  for (const a of script) {
    const before = structuredClone(step), next = apply(step, a);
    assert.deepEqual(step, before, a.type);
    const [slow, fast] = [0.06, 0.14].map((rate) => shownOfServing(withUsage(next, rate)));
    assert.deepEqual(slow, fast);
    step = next;
  }
  assert.deepEqual(step, play(sold, ...script));
  assert.equal(step.contracts.length, 3);
});

test("the same size shows the same thing whatever it costs, and only the rent follows the price", () => {
  const now = { ...newGame(calmSeed()), cash: 1100 }, later = { ...now, quarter: 5 };
  const probe: Action = { type: "test", family: "Recurrent", size: 100 };
  const [dear, cheap] = [apply(now, probe), apply(later, probe)];
  assert.deepEqual([dear.evidence[0]!.reading, dear.evidence[0]!.effective], [cheap.evidence[0]!.reading, cheap.evidence[0]!.effective]);
  near(dear.cash, 1000);
  near(cheap.cash, 1100 - 92.236816);
  near(cheap.evidence[0]!.cost, 92.236816);
  assert.equal(spikeChance(now, 1000), spikeChance(later, 1000));
  const [first, second] = [apply(now, atSize(1000)), apply(later, atSize(1000))];
  assert.deepEqual([first.secret.run, first.run!.forecasts], [second.secret.run, second.run!.forecasts]);
  near(second.cash, 1100 - 922.36816);
});

test("killing a run returns half of the unspent rent at the price paid", () => {
  const start = { ...newGame(calmSeed()), cash: 1100, quarter: 5 };
  const killed = apply(apply(start, atSize(1000)), { type: "kill" });
  // Three quarters of $922k was unspent.
  near(killed.lastRun!.refund, 345.88806);
  near(killed.cash, 1100 - 922.36816 + 345.88806);
});

test("what's allowed goes by size for the smallest, by the rent for what you can pay for, and a bet by the rent", () => {
  const g = { ...newGame(1), quarter: 5, cash: 1000 };
  const probe = (size: number): Action => ({ type: "test", family: "Attention", size });
  assert.equal(blocked(g, probe(1080)), null, "it rents for $996k");
  assert.equal(blocked(g, probe(1090)), "Not enough cash.");
  assert.equal(blocked(g, probe(30)), null);
  assert.equal(blocked(g, probe(29.9)), "The smallest experiment is a size of 30k.");
  assert.equal(blocked(g, atSize(200)), null);
  assert.equal(blocked(g, atSize(199.9)), "The smallest run is a size of 200k.");
  // Half of $500k is a size of 271 by now, and leaves less than two quarters.
  assert.deepEqual([betsCompany({ ...g, cash: 500 }, 270), betsCompany({ ...g, cash: 500 }, 272)], [false, true]);
});

test("serving customers stays a share of revenue, whatever compute costs", () => {
  const closing = (quarter: number) => {
    const g = play({ ...withModel(40), quarter, cash: 1e4 }, { type: "launch", product: "api" });
    const after = apply(g, end);
    return (after.cash - g.cash + burn(g)) / after.revenue;
  };
  near(closing(1), 0.75);
  near(closing(20), 0.75);
});

test("machines cost cash and focus now, and arrive, work and need upkeep from next quarter", () => {
  const start = { ...newGame(1), cash: 3000 };
  const bought = apply(start, buy);
  assert.deepEqual([bought.cash, bought.focus, burn(bought), machineCompute(bought)], [2000, 2, 150, 0]);
  const arrived = apply(bought, end);
  assert.deepEqual([arrived.cash, burn(arrived), machineCompute(arrived)], [1850, 200, 250]);
  assert.equal(apply(arrived, end).cash, 1650);
});

test("each cluster gives 250k of compute in its first quarter, and 5% less each quarter after, from its own arrival", () => {
  let g = play({ ...newGame(1), cash: 1e4 }, buy, end);
  const gives: number[] = [];
  for (const actions of [[], [buy], [buy, buy], []]) {
    gives.push(machineCompute(g));
    g = play(g, ...actions, end);
  }
  // 250, 250 x 0.95 and so on: the second cluster arrives in the third of these quarters, and two more in the fourth.
  [250, 237.5, 225.625 + 250, 214.34375 + 237.5 + 500].forEach((expected, i) => near(gives[i]!, expected));
  assert.equal(burn(g), 150 + 4 * 50);
});

/** The same game with clusters bought in these quarters. */
const withMachines = (g: Game, ...bought: number[]): Game => ({ ...g, clusters: bought.map((quarter) => ({ bought: quarter })) });

/** What a quarter's sales left once served, whatever its running costs were. */
const kept = (before: Game, after: Game) => after.cash - before.cash + burn(before);

test("machines cover what serving costs, dollar for dollar in compute, and the rest is paid as before", () => {
  const selling = (capability: number, ...bought: number[]) =>
    play(withMachines({ ...withModel(capability), quarter: 20, cash: 1e4, engineers: 2 }, ...bought), launch("api"), launch("chat"));
  // Serving costs less than one cluster gives, and then more than one but less than two.
  for (const [capability, low, high] of [[40, 100, 237], [80, 250, 487]] as const) {
    const before = selling(capability);
    const cost: number = apply(before, end).revenue * 0.25;
    assert.ok(cost > low && cost < high, `${cost}`);
    for (const [bought, gives] of [[[], 0], [[19], 250], [[18], 237.5], [[19, 18], 487.5]] as const) {
      const g = selling(capability, ...bought);
      const after = apply(g, end);
      const saved = Math.min(cost, gives);
      near(kept(g, after), after.revenue - cost + saved);
      near(after.history.at(-1)!.saved, saved);
      assert.deepEqual([after.revenue, valuation(after)], [apply(before, end).revenue, valuation(apply(before, end))], "sales and the valuation are the same");
    }
  }
});

test("machines serve the customers of every kind of product, and stop for one that's retired", () => {
  for (const [modality, product] of [["text", "api"], ["image", "image"], ["audio", "voice"], ["video", "studio"]] as const) {
    const g = play(withMachines(withKinds(25, { [modality]: 60 }), 24, 24, 24, 24), launch(product));
    const after = apply(g, end);
    assert.ok(after.revenue > 0);
    near(kept(g, after), after.revenue);
    near(runway(apply(after, { type: "retire", product })), after.cash / burn(after));
  }
});

test("efficient serving and high effort change what serving costs first, and machines cover what's left", () => {
  const known = withStrengths(reasoningCompany(), { serving: "breakthrough" });
  known.models = [{ ...known.models[0]!, score: 70 }];
  known.secret.capabilities = [70];
  // High effort on both and no efficient serving, then both together: 35% of revenue, then 20%.
  for (const [projects, share] of [[[], 0.35], [[{ technique: "serving", steps: 3, readings: [], worked: 1 }], 0.2]] as [Game["projects"], number][]) {
    const g = play({ ...known, projects, quarter: 24, cash: 1e4 }, effort("api", "high"), effort("chat", "high"));
    // This old, a cluster gives 250k x 0.95^22, far less than serving costs.
    const helped = withMachines(g, 1);
    const [plain, after] = [apply(g, end), apply(helped, end)];
    near(kept(g, plain), plain.revenue * (1 - share));
    near(after.history.at(-1)!.saved, 80.88338624342725);
    near(kept(helped, after), plain.revenue * (1 - share) + 80.88338624342725);
  }
});

test("runway counts what machines that have arrived cost and save now, and those on their way from next quarter", () => {
  const start = play({ ...withModel(25), quarter: 10, cash: 1e4 }, launch("api"), end);
  const cost = start.revenue * 0.25;
  assert.ok(cost > 10 && start.revenue < 150);
  near(runway(start), start.cash / (150 - start.revenue * 0.75));
  const bought = apply(start, buy);
  // Serving costs nothing from the quarter they arrive, and they need $50k.
  const [first, later] = [150 - start.revenue * 0.75, 200 - start.revenue];
  near(runway(bought), 1 + (bought.cash - first) / later);
  near(runway(bought, first / 2), 0.5);
  const arrived = { ...bought, quarter: 12 };
  near(runway(arrived), arrived.cash / later);
  // It's what happens: the quarter closes that much down, and the machines are here.
  near(runway(arrived, bought.cash - first), runway(bought) - 1);
});

test("the upkeep of machines on their way shortens the runway, and can make a run a bet", () => {
  // The starting team costs $150k a quarter, and $200k once the machines are here.
  const bought = apply({ ...newGame(1), cash: 1600 }, buy);
  near(runway(bought), 3.25);
  const short = { ...bought, cash: 720 };
  near(runway(short, 320), 1.85);
  assert.deepEqual([betsCompany(short, 400), betsCompany({ ...short, clusters: [] }, 400)], [true, false]);
  // One engineer costs $60k, which sales of $80k just cover. The machines save less than they cost, so it can't last.
  const even: Game = { ...bought, cash: 100, researchers: 0, products: [{ id: "api", since: 1, effort: "normal" }], history: [{ quarter: 1, revenue: 80, sales: { api: 80 }, saved: 0, cash: 0 }] };
  assert.equal(runway({ ...even, clusters: [] }), Infinity);
  near(runway(even), 1 + 100 / 30);
});

test("machines busy this quarter and others on their way both change from the next", () => {
  // One cluster is here and busy, and another arrives next quarter. Sales of $400k cost $100k to serve.
  const g: Game = { ...newGame(1), quarter: 5, cash: 1000, researchers: 10, clusters: [{ bought: 1 }, { bought: 5 }], machinesUsed: 5, products: [{ id: "api", since: 1, effort: "normal" }], history: [{ quarter: 4, revenue: 400, sales: { api: 400 }, saved: 0, cash: 0 }] };
  // $560k of costs against $300k now, then $610k against $400k.
  near(runway(g), 1 + (1000 - 260) / 210);
});

/** The same action, on the player's own machines. */
const onMachines = (a: Action) => ({ ...a, machines: true }) as Action;
const probe = (size: number): Action => ({ type: "test", family: "Attention", size });

test("a run or an experiment on your machines uses all their compute first and rents only the rest, at today's price", () => {
  // Two clusters give 250k and 237.5k. Compute rents for 0.98^19 of what it did.
  const g = withShortage({ ...withMachines(newGame(calmSeed()), 19, 18), quarter: 20, cash: 1e4 }, 24);
  for (const use of [atSize, probe]) {
    near(1e4 - apply(g, onMachines(use(1000))).cash, 512.5 * 0.6812326242);
    near(1e4 - apply(g, use(1000)).cash, 1000 * 0.6812326242);
  }
  // No bigger than what they give, it costs nothing.
  assert.deepEqual([apply(g, onMachines(atSize(487))).cash, apply(g, onMachines(probe(30))).cash], [1e4, 1e4]);
  // A shortage doubles the price of the rest and no more.
  const short = withShortage(g, 20);
  near(rentFor(short, 1000, true), 2 * rentFor(g, 1000, true));
});

test("machines worked flat out by a run or an experiment serve nobody that quarter, can't be used again in it, and go back to customers in the next", () => {
  const start = play({ ...withMachines(withModel(40), 18), quarter: 20, cash: 1e4, focus: 9 }, launch("api"));
  const idle = apply(start, end);
  assert.ok(idle.history[0]!.saved > 30);
  for (const use of [atSize(250), probe(250)]) {
    let g = apply(start, onMachines(use));
    if (g.run) g = apply(g, { type: "kill" });
    assert.deepEqual([machinesBusy(start), machinesBusy(g), machineCompute(g), freeCompute(g)], [false, true, 237.5, 0]);
    for (const again of [atSize(1000), probe(1000)]) {
      assert.equal(blocked(g, onMachines(again)), "Your machines are busy until next quarter.");
      assert.equal(blocked({ ...g, focus: 0 }, onMachines(again)), "Your machines are busy until next quarter.");
      assert.equal(blocked(g, again), null, "it can still rent");
    }
    const after = apply(g, end);
    near(kept(g, after), after.revenue * 0.75);
    assert.deepEqual([after.history[0]!.saved, machinesBusy(after), blocked(after, onMachines(probe(30)))], [0, false, null]);
    const later = apply(after, end);
    near(kept(after, later), later.revenue);
  }
  // Whether they're any use on a run or not, renting leaves them serving.
  near(apply(apply(start, probe(1000)), end).history[0]!.saved, idle.history[0]!.saved);
});

test("a run or an experiment takes only the compute it needs from your machines, and the rest serves customers that quarter", () => {
  // One cluster gives 237.5k, and serving costs far more than that.
  const start = play({ ...withMachines(withModel(90), 18), quarter: 20, cash: 1e4, focus: 9, engineers: 2 }, launch("api"), launch("chat"));
  near(apply(start, end).history[0]!.saved, 237.5);
  for (const [use, left] of [[probe(30), 207.5], [atSize(200), 37.5]] as const) {
    let g = apply(start, onMachines(use));
    assert.equal(g.cash, start.cash, "it rents nothing");
    if (g.run) g = apply(g, { type: "kill" });
    assert.equal(freeCompute(g), left, "a killed run gives nothing back");
    const after = apply(g, end);
    near(after.history[0]!.saved, left);
    near(kept(g, after), after.revenue * 0.75 + left);
    assert.equal(freeCompute(after), 237.5 * 0.95, "it's all there again next quarter");
  }
});

test("what one job leaves of your machines' compute can go to another in the same quarter", () => {
  const g = { ...withMachines(newGame(calmSeed()), 4, 4), quarter: 5, cash: 3000, focus: 9 };
  const one = apply(g, onMachines(probe(100)));
  const two = apply(one, onMachines(probe(300)));
  assert.deepEqual([one.cash, two.cash, freeCompute(one), freeCompute(two)], [3000, 3000, 400, 100]);
  // The last 100k goes into this one, and the other 400k is rented at 0.98^4 of the first price.
  const three = apply(two, onMachines(atSize(500)));
  near(3000 - three.cash, 400 * 0.92236816);
  assert.deepEqual([three.run!.byMachines, freeCompute(three)], [100, 0]);
  assert.deepEqual([two, three].map((x) => machinesBusy(x)), [false, true], "not busy while there's some to spare");
  assert.equal(blocked(apply(three, { type: "kill" }), onMachines(probe(30))), "Your machines are busy until next quarter.");
});

test("machines can't be used before there are any, or before they arrive", () => {
  const g = { ...newGame(1), cash: 5000 };
  assert.equal(blocked(g, onMachines(train)), "You have no machines of your own.");
  assert.equal(blocked(apply(g, buy), onMachines(train)), "Your machines arrive next quarter.");
  const arrived = play(g, buy, end, buy);
  assert.equal(blocked(arrived, onMachines(train)), null, "one is here, whatever else is coming");
});

test("killing a run returns half of the unspent rent actually paid, and nothing for the machines' time", () => {
  const kill: Action = { type: "kill" }, go: Action = { type: "continue" };
  const g = { ...withMachines(newGame(calmSeed()), 4), quarter: 5, cash: 3000 };
  // The machines do 250k, and the rest of a run of 1.25M rents for $922k.
  const mixed = apply(g, onMachines(atSize(1250)));
  near(mixed.run!.rent, 922.36816);
  [345.88806, 230.59204, 115.29602].forEach((refund, i) => near(play(mixed, ...Array<Action>(i).fill(go), kill).lastRun!.refund, refund));
  near(apply(mixed, kill).cash, 3000 - 922.36816 + 345.88806);
  const free = play(g, onMachines(atSize(250)), kill);
  assert.deepEqual([free.cash, free.lastRun!.refund, free.evidence[0]!.cost, free.evidence[0]!.size], [3000, 0, 0, 250]);
  assert.ok(machinesBusy(free));
});

test("where the compute came from makes no difference to a run or an experiment, only to the cash", () => {
  const go: Action = { type: "continue" };
  for (const size of [200, 1600]) {
    const g = { ...withMachines(newGame(calmSeed()), 4, 4), quarter: 5, cash: 3000, focus: 9 };
    const rented = play(g, atSize(size), go, go, go), own = play(g, onMachines(atSize(size)), go, go, go);
    assert.deepEqual([own.models, own.secret, own.rng], [rented.models, rented.secret, rented.rng]);
    const shown = ({ byMachines: _, ...e }: Evidence) => ({ ...e, cost: 0 });
    assert.deepEqual(own.evidence.map(shown), rented.evidence.map(shown));
    assert.ok(own.cash > rented.cash);
    assert.deepEqual(apply(g, onMachines(probe(size))).evidence.map(shown), apply(g, probe(size)).evidence.map(shown));
    assert.deepEqual([spikeChance(own, 9000), likelyScore(own, "Attention", 900)], [spikeChance(rented, 9000), likelyScore(rented, "Attention", 900)]);
  }
});

test("what machines would save is the rent avoided on a run and what the rest of them save on customers, or what they'd all save on customers, and the bigger is suggested", () => {
  // Serving cost $100k last quarter, and compute rents for 0.98^4 of what it did. The machines give 250k.
  const g: Game = {
    ...withMachines(newGame(1), 4), quarter: 5, cash: 1000, products: [{ id: "api", since: 1, effort: "normal" }],
    history: [{ quarter: 4, revenue: 400, sales: { api: 400 }, saved: 0, cash: 0 }],
  };
  for (const [size, run, better] of [
    // Up to 150k the job takes only what customers don't need. After that each 1k saves $0.92k of rent and costs $1k of serving.
    [100, 100 + 92.236816, true], [150, 100 + 138.355224, true], [200, 50 + 184.473632, true], [250, 230.59204, true], [900, 230.59204, true],
  ] as const) {
    const saves = machinesWouldSave(g, size);
    near(saves.run, run);
    near(saves.customers, 100);
    assert.equal(betterOnRun(g, size), better, `${size}`);
  }
  // With enough customers to fill them they do better there, unless rents are dear.
  const full = { ...g, history: [{ ...g.history[0]!, sales: { api: 4000 } }] };
  assert.deepEqual([100, 900].map((size) => betterOnRun(full, size)), [false, false]);
  assert.equal(betterOnRun(withShortage(full, 5), 100), true);
  // Too big to rent, so only the machines can make it possible.
  assert.equal(betterOnRun({ ...full, cash: 50 }, 100), true);
  // Once a job has had some of them, only the rest are there to choose for.
  const rest = machinesWouldSave(apply(g, onMachines(probe(200))), 900);
  near(rest.run, 50 * 0.92236816);
  near(rest.customers, 50);
});

test("the biggest size a player can pay for allows for their machines, and so does what's refused", () => {
  const g = { ...withMachines(newGame(1), 4), quarter: 5, cash: 922.36816 };
  near(sizeFor(g, g.cash), 1000);
  near(sizeFor(g, g.cash, true), 1250);
  assert.equal(blocked(g, onMachines(atSize(1249))), null);
  assert.equal(blocked(g, onMachines(atSize(1251))), "Not enough cash.");
  assert.equal(blocked(g, atSize(1249)), "Not enough cash.");
  assert.equal(blocked({ ...g, cash: 0 }, onMachines(atSize(250))), null);
  assert.equal(blocked(g, onMachines(atSize(199))), "The smallest run is a size of 200k.");
});

test("while machines are busy, runway counts serving at full cost for the rest of this quarter and at what they save after it", () => {
  const start = play({ ...withModel(25), quarter: 10, cash: 1e4 }, launch("api"), end);
  // Selling this little, the machines would cover all of what serving costs.
  const g = { ...withMachines(start, 10), cash: 1000 };
  const busy = apply(g, onMachines(probe(250)));
  const [first, later] = [200 - start.revenue * 0.75, 200 - start.revenue];
  near(runway(g), 1000 / later);
  near(runway(busy), 1 + (1000 - first) / later);
  near(runway(busy, first / 2), 0.5);
  // It's what happens: the quarter closes that much down, and the machines are back.
  const next = { ...busy, quarter: 12 };
  near(runway(next, 1000 - first), runway(busy) - 1);
  // Only this quarter makes a loss, so a company that can pay for it is fine.
  const selling: Game = { ...g, products: [{ id: "api", since: 1, effort: "normal" }], history: [{ quarter: 10, revenue: 240, sales: { api: 240 }, saved: 60, cash: 0 }], machinesUsed: 11 };
  assert.deepEqual([runway(selling, 20), runway(selling, 19), runway({ ...selling, machinesUsed: null }, 1)], [Infinity, 0.95, Infinity]);
});

test("runway counts what machines still save this quarter once a job has had what it needs", () => {
  // The team and one cluster cost $1,010k, and serving $800k of sales costs $200k. The cluster gives 250k, so the job leaves 50k.
  const g: Game = { ...withMachines(newGame(1), 4), quarter: 5, cash: 1000, researchers: 20, products: [{ id: "api", since: 1, effort: "normal" }], history: [{ quarter: 4, revenue: 800, sales: { api: 800 }, saved: 0, cash: 0 }] };
  assert.equal(burn(g), 1010);
  // This quarter is $360k short, and every one after it $210k.
  near(runway(apply(g, onMachines(probe(200)))), 1 + (1000 - 360) / 210);
  // A job that needs only what customers don't takes nothing from them.
  near(runway(apply(g, onMachines(probe(50)))), runway(g));
});

test("a run on machines bets the company by the rent paid, with serving at full cost for the quarter", () => {
  // The team and one cluster cost $200k a quarter, and nothing is on sale.
  const g = { ...withMachines(newGame(1), 0), cash: 700 };
  assert.deepEqual([betsCompany(g, 400), betsCompany(g, 400, true)], [true, false], "the rent is $400k, or $150k");
  assert.deepEqual([betsCompany(g, 600), betsCompany(g, 600, true)], [true, true]);
  assert.equal(betsCompany({ ...g, cash: 0 }, 200, true), false, "a run that costs nothing bets nothing");
  // Sales of $400k cover these costs while the machines serve, but fall $80k short with $100k of serving to pay for.
  const selling: Game = { ...g, researchers: 6, cash: 40, products: [{ id: "api", since: 1, effort: "normal" }], history: [{ quarter: 1, revenue: 400, sales: { api: 400 }, saved: 100, cash: 0 }] };
  assert.equal(burn(selling), 380);
  assert.equal(runway(selling), Infinity);
  // $20k of rent leaves $20k, which won't cover that. $100k of the last $200k would, and next quarter pays for itself again.
  assert.equal(betsCompany(selling, 270, true), true);
  assert.equal(betsCompany({ ...selling, cash: 200 }, 350, true), false);
});

test("what another cluster would save goes by last quarter's sales and by the machines already bought", () => {
  // One product sold $1.2M, so serving it costs $300k.
  const g: Game = {
    ...newGame(1), quarter: 5, products: [{ id: "api", since: 1, effort: "normal" }],
    history: [{ quarter: 4, revenue: 1200, sales: { api: 1200 }, saved: 0, cash: 0 }],
  };
  near(anotherWouldSave(g), 250);
  // The first gives 237.5 in the quarter the second arrives, or 250 if they arrive together.
  near(anotherWouldSave(withMachines(g, 4)), 300 - 237.5);
  near(anotherWouldSave(withMachines(g, 5)), 50);
  assert.equal(anotherWouldSave(withMachines(g, 4, 5)), 0);
  assert.equal(anotherWouldSave(newGame(1)), 0);
});

test("a shortage doubles the price of a cluster while it lasts, and prices don't fall otherwise", () => {
  const g = withShortage({ ...newGame(1), cash: 2000 }, 15);
  const paid = (quarter: number) => 2000 - apply({ ...g, quarter }, buy).cash;
  assert.deepEqual([1, 14, 15, 18, 19, 31].map(paid), [1000, 1000, 2000, 2000, 1000, 1000]);
  assert.equal(blocked({ ...g, quarter: 15, cash: 1999 }, buy), "Not enough cash.");
});

test("buying machines is refused, with the reason, without the focus or the cash, during a run, or too late for them to arrive", () => {
  const g = newGame(1);
  assert.equal(blocked(g, buy), null);
  assert.equal(blocked({ ...g, focus: 0 }, buy), "Needs 1 focus.");
  assert.equal(blocked({ ...g, cash: 999 }, buy), "Not enough cash.");
  assert.equal(blocked({ ...runWith(true), cash: 5000 }, buy), "A training run is in progress.");
  assert.equal(blocked({ ...g, quarter: C.quarters - 1 }, buy), null);
  assert.equal(blocked({ ...g, quarter: C.quarters, focus: 0 }, buy), "They'd arrive after the game ends.");
});

test("a cluster sells at once and without focus, for 40% of the normal price in its first quarter and 5% less each quarter after", () => {
  // It costs nothing but the machines, so it works with no focus left, and in the last quarter.
  const fetched = (quarter: number, ...bought: number[]) => {
    const g = { ...withMachines(newGame(1), ...bought), quarter, focus: 0 };
    const after = apply(g, sell);
    assert.deepEqual([after.focus, after.clusters.length, after.evidence], [0, bought.length - 1, g.evidence]);
    return after.cash - g.cash;
  };
  near(fetched(5, 4), 400);
  near(fetched(6, 4), 380);
  near(fetched(7, 4), 361);
  near(fetched(32, 31), 400);
  near(fetched(32, 22), 252.099763889844);
});

test("a shortage, which doubles the price of a new cluster, doesn't raise what one sells for", () => {
  const g = { ...withMachines(newGame(1), 14), quarter: 16 };
  const during = withShortage(g, 15), before = withShortage(g, 20);
  assert.deepEqual([clusterPrice(during), clusterPrice(before)], [2000, 1000]);
  for (const now of [during, before]) near(apply(now, sell).cash - now.cash, 380);
});

test("machines are sold one at a time, the oldest that has arrived first", () => {
  const g = { ...withMachines(newGame(1), 3, 6, 9), quarter: 9 };
  const one = apply(g, sell), two = apply(one, sell);
  assert.deepEqual([one.clusters, two.clusters], [[{ bought: 6 }, { bought: 9 }], [{ bought: 9 }]]);
  // 400 x 0.95^5, then 400 x 0.95^2.
  near(one.cash - g.cash, 309.512375);
  near(two.cash - one.cash, 361);
});

test("a sold cluster needs no upkeep and serves nobody from that quarter, and runway says so", () => {
  const start = play({ ...withMachines(withModel(40), 18, 18), quarter: 20, cash: 1000 }, launch("api"));
  const g = apply(start, sell);
  assert.deepEqual([burn(start), burn(g), machineCompute(start), machineCompute(g)], [250, 200, 475, 237.5]);
  const none = apply(g, sell), after = apply(none, end);
  assert.deepEqual([burn(none), after.history[0]!.saved], [150, 0]);
  near(kept(none, after), after.revenue * 0.75);
  assert.equal(after.revenue, apply(start, end).revenue);
  // Serving $800k of sales costs $200k. One cluster covers it all, and without it that comes back as its upkeep goes.
  const busy: Game = { ...withMachines(newGame(1), 4), quarter: 5, cash: 1000, researchers: 20, products: [{ id: "api", since: 1, effort: "normal" }], history: [{ quarter: 4, revenue: 800, sales: { api: 800 }, saved: 0, cash: 0 }] };
  near(runway(busy), 1000 / (1010 - 800));
  near(runway(apply(busy, sell)), 1400 / (960 - 600));
});

test("selling is refused, with the reason, without machines, before they arrive, once they've worked on a job this quarter, or during a run", () => {
  assert.equal(blocked(newGame(1), sell), "You have no machines to sell.");
  const coming = apply({ ...newGame(1), cash: 3000 }, buy);
  assert.equal(blocked(coming, sell), "Your machines can't be sold until they arrive next quarter.");
  const here = apply(coming, end);
  assert.equal(blocked(here, sell), null);
  for (const [used, why] of [
    [apply(here, onMachines(probe(50))), "Some of your machines' compute has worked on a job this quarter, so none of them can be sold until the next."],
    [play({ ...here, seed: 1 }, onMachines(atSize(250)), { type: "kill" }), "Your machines have worked on a job this quarter, so they can't be sold until the next."],
  ] as const) {
    assert.equal(blocked(used, sell), why);
    assert.equal(blocked(apply(used, end), sell), null);
  }
  // A job that rented everything leaves them free to go.
  assert.equal(blocked(apply(here, probe(50)), sell), null);
  assert.equal(blocked(apply({ ...here, cash: 5000 }, atSize(400)), sell), "A training run is in progress.");
  // Another on its way makes no difference to one that's here, and can't go with it.
  const both = apply({ ...here, cash: 5000 }, buy);
  assert.equal(blocked(both, sell), null);
  assert.equal(blocked(apply(both, sell), sell), "Your machines can't be sold until they arrive next quarter.");
});

test("a company nearly out of money can sell its machines and bet the lot on a last run in the same quarter", () => {
  const g = { ...withMachines(newGame(calmSeed()), 3, 4), quarter: 5, cash: 100, focus: 2 };
  const last = atSize(850);
  assert.equal(blocked(g, last), "Not enough cash.");
  const sold = play(g, sell, sell);
  near(sold.cash, 100 + 380 + 400);
  assert.deepEqual([sold.focus, blocked(sold, last), betsCompany(sold, 850)], [2, null, true]);
  let run = apply(sold, last);
  // Rented at 0.98^4 of the first price.
  near(run.cash, 880 - 784.012936);
  while (run.run) run = apply(run, { type: run.run.spike ? "rollBack" : "continue" });
  assert.equal(run.models.length, 1);
  assert.equal(apply(run, end).outcome, "bankrupt", "it was a bet, after all");
});

test("machines still owned at the end add the player's share of what they'd sell for to the final score, and leave the valuation alone", () => {
  const g = { ...withModel(60), quarter: C.quarters, cash: 1000, stake: 0.5 };
  const over = (...bought: number[]) => apply({ ...withMachines(g, ...bought) }, end);
  const without = over();
  // How many quarters before the last each was bought.
  for (const [ago, worth] of [[[1], 400], [[3, 2], 361 + 380], [[1, 0], 800]] as const) {
    const after = over(...ago.map((n) => C.quarters - n));
    // Upkeep has been paid on those that had arrived, and nothing is on sale for them to save on.
    const upkeep = 50 * ago.filter((n) => n > 0).length;
    near(finalScore(after) - finalScore(without), 0.5 * (worth - upkeep));
    assert.equal(valuation(after), valuation(without));
  }
  assert.equal(finalScore(apply({ ...withMachines(g, C.quarters - 1), cash: 100 }, end)), 0, "they don't save a company that has failed");
});

const build = (size: number): Action => ({ type: "build", size });
const sellCentre: Action = { type: "sellCentre" };
/** A company with nothing on sale, a starting team that costs $150k a quarter, and this much cash. */
const builder = (quarter: number, cash = 1e5): Game => ({ ...newGame(1), quarter, cash });
/** The same game with data centres of these sizes, each arriving in some quarter. */
const withCentres = (g: Game, ...centres: [size: number, arrives: number][]): Game => ({ ...g, centres: centres.map(([size, arrives]) => ({ size, ordered: arrives - 4 })) });

test("a data centre takes 2 focus and half its price when it's ordered, and the other half as it arrives four quarters later", () => {
  // $4.5M for each 1M of compute: $11.25M, $22.5M and $45M.
  for (const [size, half] of [[2500, 5625], [5000, 11250], [10000, 22500]] as const) {
    const ordered = apply(builder(25), build(size));
    assert.deepEqual([ordered.cash, ordered.focus], [1e5 - half, 1]);
    const waiting = play(ordered, end, end, end);
    // Until it arrives it gives nothing and costs nothing to run.
    assert.deepEqual([waiting.quarter, waiting.cash, burn(waiting), machineCompute(waiting)], [28, 1e5 - half - 3 * 150, 150, 0]);
    const arrived = apply(waiting, end);
    assert.equal(quarterName(arrived.quarter), "Q1 2024");
    assert.deepEqual([arrived.cash, machineCompute(arrived)], [1e5 - 2 * half - 4 * 150, size]);
    // $100k a quarter for each 1M, used or not.
    near(burn(arrived), 150 + size / 10);
    near(apply(arrived, end).cash, arrived.cash - 150 - size / 10);
  }
});

/** The same quarter closed with its machines and without them. Renting stands in for whatever they've done on jobs. */
const withAndWithout = (g: Game) => {
  const gave = machinesGave(g);
  const bare: Game = { ...g, clusters: [], centres: [], machinesUsed: null, machinesLeft: 0, rented: g.rented + gave, cash: g.cash - gave * computePrice(g) };
  return [apply(g, end), apply(bare, end)] as const;
};

test("what machines brought in is the cash there'd have been less of without them, before upkeep, on customers and on jobs", () => {
  // Before the limit, with compute for everyone, and once there isn't enough.
  const early = serving(9, 8, 8), roomy = withCentres(serving(27, 26), [2500, 26]), tight = { ...roomy, rented: rentLimit(27) };
  for (const start of [early, roomy, tight]) {
    for (const g of [start, apply({ ...start, focus: 9 }, { type: "test", family: "Attention", size: 300, machines: true })]) {
      const [own, bare] = withAndWithout(g), h = own.history.at(-1)!;
      near(h.brought!, own.cash - bare.cash + burn(g) - burn(bare));
      near(h.keptSales ?? 0, h.revenue - bare.history.at(-1)!.revenue);
      assert.ok(h.brought! > 0);
    }
  }
  assert.equal(apply(roomy, end).history.at(-1)!.keptSales, undefined, "there was compute enough without them");
  assert.ok(apply(tight, end).history.at(-1)!.keptSales! > 0);
  assert.equal(apply(serving(27), end).history.at(-1)!.brought, undefined);
});

test("the fees of a contract that only machines had the compute for count as theirs, but not the penalty for breaking it", () => {
  const start = withCentres(serving(27), [5000, 26]);
  const g: Game = { ...start, products: [], rented: rentLimit(27), contracts: [{ customer: "Anyone", size: 2000, fee: 1500, score: 1, quarters: 3, signed: 27 }] };
  const h = apply(g, end).history.at(-1)!;
  near(h.keptFees!, 1500);
  near(h.brought!, 1500);
  assert.equal(apply({ ...g, rented: 0 }, end).history.at(-1)!.keptFees, undefined, "it could have rented enough");
});

test("the books on machines add up all they've cost and brought in, and go on counting those that were sold", () => {
  assert.equal(apply(serving(27), end).machineBooks, undefined);
  let g = apply(builder(25), build(2500));
  assert.deepEqual(g.machineBooks, { cost: 5625, brought: 0 });
  g = apply(g, buy);
  assert.deepEqual(g.machineBooks, { cost: 6625, brought: 0 });
  g = play(g, end, end, end, end);
  // Three quarters of a cluster's upkeep, and the second payment.
  assert.deepEqual(g.machineBooks, { cost: 6625 + 150 + 5625, brought: 0 }, "with nobody to serve they bring in nothing");
  const fetched = resalePrice(g, g.clusters[0]!);
  g = play(g, sell, { type: "sellCentre" });
  near(g.machineBooks!.brought, fetched + 4500);
  assert.equal(g.machineBooks!.cost, 12400);
});

test("what a data centre would do is judged as if it were here next quarter, and what customers will need by then covers every rate usage may grow at", () => {
  const g: Game = {
    ...newGame(1), quarter: 28, products: [{ id: "api", since: 1, effort: "normal" }],
    history: [{ quarter: 27, revenue: 32000, sales: { api: 32000 }, saved: 0, need: 10000, usage: 1.25, cash: 0 }],
  };
  const { save, serve } = anotherCentreWould(g, 2500);
  near(save, 2500 / 1.25);
  // They need 10M, of which 9.0M can be rented and the rest would be served by this.
  near(serve, 32000 * (1 - rentLimit(29) / 10000));
  const { pool, least, most } = whenBuilt(g);
  near(pool, rentLimit(32));
  near(least, 10000 * 1.06 ** 5);
  near(most, 10000 * 1.14 ** 5);
  // Usage starts at one in Q1 2023, so it has grown four times by the end of Q1 2024.
  const first: Game = { ...g, quarter: 25, history: [{ ...g.history[0]!, quarter: 24, need: 8000, usage: 1 }] };
  near(whenBuilt(first).least, 8000 * 1.06 ** 4);
  assert.equal(anotherCentreWould(newGame(1), 2500).save, 0);
});

test("each data centre gives 5% less each quarter from its own arrival, and joins the pool beside clusters and renting", () => {
  let g = play(builder(25, 2e5), build(5000), end, build(2500), end, buy, end, end);
  const gives: number[] = [];
  for (let i = 0; i < 3; i++, g = apply(g, end)) gives.push(machineCompute(g));
  // The cluster is a quarter old when the first one arrives, and the second follows a quarter later.
  [237.5 + 5000, 225.625 + 4750 + 2500, 214.34375 + 4512.5 + 2375].forEach((expected, i) => near(gives[i]!, expected));
  near(poolLeft({ ...withCentres(withMachines(newGame(1), 24), [5000, 25]), quarter: 25 }), 8000 + 250 + 5000);
});

test("an order is refused, with the reason, before 2023, too late to arrive, at another size, or without the focus or the first payment", () => {
  const why = (g: Game, size = 2500) => blocked(g, build(size));
  assert.equal(why(builder(24)), "Nobody will build you a data centre until Q1 2023.");
  assert.equal(why(builder(C.quarters - 4)), null);
  assert.equal(why({ ...builder(C.quarters - 3), focus: 0 }), "It would arrive after the game ends.");
  assert.equal(why(builder(25), 3000), "Data centres come in three sizes: 2.50M, 5.00M or 10.00M.");
  assert.equal(why({ ...builder(25), focus: 1 }), "Needs 2 focus.");
  assert.equal(why(builder(25, 5624)), "Not enough cash.");
  assert.equal(why(builder(25, 5625)), null, "the second payment is a problem for later");
  assert.equal(why({ ...runWith(true), quarter: 25, cash: 1e5 }), "A training run is in progress.");
});

test("the second payment can't be avoided, and a company that can't cover it goes bankrupt as it arrives", () => {
  // $150k a quarter for four quarters, and then $5.625M.
  const ends = (cash: number) => play({ ...builder(25, cash), focus: 9 }, build(2500), end, end, end, end);
  const [paid, sunk] = [ends(11850), ends(11849)];
  assert.deepEqual([paid.outcome, paid.cash, paid.history.at(-1)!.paidOnArrival], [null, 0, 5625]);
  assert.deepEqual([sunk.outcome, sunk.quarter, sunk.cash, sunk.history.at(-1)!.paidOnArrival, finalScore(sunk)], ["bankrupt", 28, -1, 5625, 0]);
  assert.equal(paid.history[0]!.paidOnArrival, undefined);
});

test("runway counts the second payment in the quarter it's due and the upkeep from the next, from the moment it's ordered", () => {
  // Four quarters at $150k, $5.625M as the last of them ends, and then $400k a quarter with the upkeep.
  near(runway(apply(builder(25, 20000), build(2500))), 4 + (20000 - 5625 - 600 - 5625) / 400);
  near(runway(apply(builder(25, 11000), build(2500))), 3 + (5375 - 450) / 5775);
  // It's what happens as each quarter ends.
  let g = apply(builder(25, 20000), build(2500));
  for (let left = runway(g); g.quarter < 31; left--, g = apply(g, end)) near(runway(g), left);
  // Two on their way, each paid for in its own time: $5.625M in two quarters' time and $11.25M in three.
  const two = withCentres(builder(25, 30000), [2500, 27], [5000, 28]);
  near(runway(two), 3 + (30000 - 150 - 5775 - 11650) / 900);
  // Sales that cover the costs until it arrives don't save a company that can't pay for it.
  const selling: Game = { ...withCentres(builder(25, 4000), [2500, 27]), products: [{ id: "api", since: 1, effort: "normal" }], history: [{ quarter: 24, revenue: 400, sales: { api: 400 }, saved: 0, need: 100, usage: 1, cash: 0 }] };
  // They leave $300k once served, and so $150k a quarter.
  near(runway(selling), 1 + 4150 / 5475);
  // Once it's here the machines serve them all, and $400k just covers what everything costs.
  assert.equal(runway({ ...selling, cash: 5325 }), Infinity);
});

test("an order bets the company when both payments come to half the cash or more and leave less than two quarters once they're made", () => {
  const bets = (cash: number, size = 2500) => orderBetsCompany(builder(25, cash), size);
  // After four quarters at $150k and both payments, it costs $400k a quarter to go on.
  assert.deepEqual([bets(12649), bets(12651)], [true, false]);
  assert.deepEqual([bets(11000), bets(5625)], [true, true], "it couldn't even make the second");
  assert.equal(bets(5624), false, "it can't be ordered at all");
  // A company this big is losing money faster than any data centre could.
  assert.equal(orderBetsCompany({ ...builder(25, 30000), researchers: 150 }, 2500), false);
  // An earlier order still to be paid for counts too: $11.25M now, two quarters at $150k, $5.625M, two at $400k, $11.25M, and then $900k a quarter.
  const owing = (cash: number) => orderBetsCompany(withCentres(builder(25, cash), [2500, 27]), 5000);
  const spent = 11250 + 300 + 5625 + 800 + 11250;
  assert.deepEqual([owing(spent + 1799), owing(spent + 1801)], [true, false]);
});

test("while a data centre is still to be paid for, a run bets the company if it wouldn't leave enough for that and two quarters more", () => {
  // Three quarters at $150k and $5.625M as they end, then two at $400k. In a shortage, so that what can be rented costs enough.
  const g = withShortage(withCentres(builder(26, 13750), [2500, 29]), 24);
  const sized = (rent: number) => rent / computePrice(g);
  assert.deepEqual([betsCompany(g, sized(6876)), betsCompany(g, sized(6874))], [true, false], "from half the cash");
  const richer = { ...g, cash: 14250 };
  assert.deepEqual([betsCompany(richer, sized(7374)), betsCompany(richer, sized(7376))], [false, true]);
  assert.equal(betsCompany({ ...g, centres: [] }, sized(6876)), false);
});

test("a data centre works on runs and serves customers as clusters do, and jobs take from it once the clusters are used up", () => {
  const start = { ...withCentres(serving(25, 24, 24), [2500, 25]), focus: 9 };
  assert.equal(poolLeft(start), 11000);
  const some = apply(start, experiment(400, true));
  assert.deepEqual([some.cash, clustersAtWork(some), centresAtWork(some), freeCompute(some)], [start.cash, 2, 0, 2600]);
  const more = apply(some, experiment(600, true));
  assert.deepEqual([clustersAtWork(more), centresAtWork(more), freeCompute(more)], [2, 1, 2000]);
  // The latest job took 100k from the second cluster and the rest from the data centre.
  assert.deepEqual([clustersAtWork(more, 600), centresAtWork(more, 600)], [1, 1]);
  // It takes over what serving costs, and runs too big to rent need it.
  const h = quiet(start);
  near(h.saved, h.revenue * 0.25);
  const huge = apply(withCentres({ ...rich(newGame(1)), quarter: 25 }, [10000, 25], [10000, 25], [10000, 25]), experiment(38000, true));
  assert.deepEqual([huge.evidence.at(-1)!.byMachines, poolLeft(huge)], [30000, 0], "bigger than anything that could be rented");
  // One still being built is no use to anyone.
  const coming = withCentres(builder(25), [2500, 26]);
  assert.equal(blocked(coming, experiment(100, true)), "Your data centre arrives in Q2 2023.");
  assert.equal(poolLeft(coming), 8000);
});

test("a data centre that has arrived sells at once and without focus, for 40% of its price in its first quarter and 5% less each quarter after", () => {
  const fetched = (quarter: number, ...centres: [number, number][]) => {
    const g = { ...withCentres(builder(quarter), ...centres), focus: 0 };
    const after = apply(g, sellCentre);
    assert.deepEqual([after.focus, after.centres.length, burn(after)], [0, centres.length - 1, burn(g) - centres[0]![0] / 10]);
    return after.cash - g.cash;
  };
  near(fetched(29, [2500, 29]), 4500);
  near(fetched(30, [5000, 29]), 8550);
  near(fetched(C.quarters, [10000, C.quarters]), 18000);
  near(fetched(31, [10000, 29], [2500, 30]), 18000 * 0.9025);
  // The oldest goes first, whatever its size.
  assert.deepEqual(apply(withCentres(builder(31), [2500, 29], [10000, 30]), sellCentre).centres, [{ size: 10000, ordered: 26 }]);
});

test("selling a data centre is refused, with the reason, without one, before it arrives, once machines have worked this quarter, or during a run", () => {
  assert.equal(blocked(builder(25), sellCentre), "You have no data centre to sell.");
  const ordered = apply(builder(25), build(2500));
  assert.equal(blocked(ordered, sellCentre), "An order can't be cancelled or sold. Your data centre arrives in Q1 2024.");
  assert.ok(blocked(ordered, sell), "and it isn't a cluster");
  const here = withCentres(withMachines(builder(29), 27), [2500, 29]);
  assert.equal(blocked(here, sellCentre), null);
  const some = apply(here, experiment(100, true));
  for (const a of [sell, sellCentre]) assert.match(blocked(some, a)!, /^Some of your machines' compute has worked on a job this quarter/);
  assert.equal(blocked(apply(some, end), sellCentre), null);
  assert.equal(blocked(apply({ ...here, seed: 1 }, atSize(400)), sellCentre), "A training run is in progress.");
});

test("data centres owned at the end add the player's share of what they'd sell for to the final score, and leave the valuation alone", () => {
  const g = { ...withModel(60), quarter: C.quarters, cash: 1000, stake: 0.5 };
  const [without, after] = [apply(g, end), apply(withCentres(g, [2500, C.quarters - 1]), end)];
  // 40% of $11.25M, a quarter old, less the $250k it cost to run.
  near(finalScore(after) - finalScore(without), 0.5 * (4275 - 250));
  assert.equal(valuation(after), valuation(without));
});

test("with data centres, the same seed and actions still replay, and no state is changed by an action", () => {
  const script: Action[] = [end, build(2500), end, build(5000), end, end, end, experiment(2000, true), end, sellCentre, experiment(4000, true), end];
  const start = serving(25, 24), saved = structuredClone(start);
  const g = play(start, ...script);
  assert.deepEqual(g, play(serving(25, 24), ...script));
  assert.equal(g.centres.length, 1);
  assert.deepEqual(start, saved);
  let step = start;
  for (const a of script) {
    const before = structuredClone(step), next = apply(step, a);
    assert.deepEqual(step, before, a.type);
    step = next;
  }
});

test("a killed run leaves its last forecast as evidence, sharper the later it ended, and no model", () => {
  const bet = runWith(false);
  const kill: Action = { type: "kill" }, go: Action = { type: "continue" };
  for (const [i, margin] of [8, 5, 3].entries()) {
    const running = play(bet, ...Array<Action>(i).fill(go));
    const killed = apply(running, kill);
    assert.deepEqual(killed.evidence, [{
      kind: "unfinished", modality: "text", family: "Attention", effective: 400, size: 400, cost: 400, reading: running.run!.forecasts[i]!.value, margin, quarter: 1,
    }]);
    assert.deepEqual([killed.models, killed.secret.capabilities, bestModel(killed)], [[], [], null]);
    assert.equal(blocked(killed, { type: "launch", product: "api" }), "Train a model first.");
  }
});

test("an unfinished run counts at the size it came to: after a rollback, with more researchers and for a dear modality", () => {
  const back = apply(runWith(true), { type: "rollBack" });
  const killed = apply(back, { type: "kill" });
  const [e] = killed.evidence;
  near(e!.effective, 200);
  assert.deepEqual([e!.reading, e!.margin, e!.cost, killed.cash], [back.run!.forecasts[0]!.value, 8, 400, 750]);
  // Two more researchers make a run go 20% further, and video takes three times text's compute.
  const film = play({ ...newGame(calmSeed()), quarter: MODALITIES.video.opens, researchers: 4 }, { ...train, modality: "video", size: 300 } as Action, { type: "kill" });
  near(film.evidence[0]!.effective, 120);
  assert.equal(film.evidence[0]!.modality, "video");
});

test("a run bets the company when it takes half the cash or more and leaves less than two quarters of runway", () => {
  // The starting team costs $150k a quarter, so two quarters take $300k.
  const bets = (cash: number, size: number, g = newGame(1)) => betsCompany({ ...g, cash }, size);
  assert.deepEqual([bets(1100, 1000), bets(1000, 1000), bets(1000, 701)], [true, true, true]);
  assert.deepEqual([bets(1000, 700), bets(5000, 4000)], [false, false]);
  // Already short of runway, but only a small part of the cash.
  assert.deepEqual([bets(500, 250), bets(500, 249)], [true, false]);
  // A run nobody can pay for isn't a bet.
  assert.equal(bets(150, 200), false);
  // A company whose sales cover its costs can lose any run and carry on.
  const selling = { ...newGame(1), products: [{ id: "api" as const, since: 1, effort: "normal" as const }], history: [{ quarter: 1, revenue: 200, sales: { api: 200 }, saved: 0, cash: 0 }] };
  assert.equal(bets(1100, 1000, selling), false);
});

test("a player with $1.1M can put $1M into a run", () => {
  const g = { ...newGame(1), cash: 1100 };
  assert.equal(blocked(g, atSize(1000)), null);
  assert.equal(apply(g, atSize(1000)).cash, 100);
});

test("a failed run gives the next one nothing: no discount, no bonus and no better luck", () => {
  const killed = apply(runWith(false), { type: "kill" });
  const lost = ((): Game => {
    for (let seed = 1; ; seed++) {
      const g = apply(newGame(seed), train);
      const next = g.run!.spike && apply(g, { type: "pushOn" });
      if (next && !next.run) return next;
    }
  })();
  for (const failed of [killed, lost]) {
    const after = { ...failed, cash: 1000, focus: 3 };
    // The same company with the same dice, had the run never happened.
    const never = { ...newGame(after.seed), rng: after.rng };
    const again = apply(after, train), first = apply(never, train);
    assert.deepEqual([again.run, again.secret.run, again.cash, again.focus], [first.run, first.secret.run, first.cash, first.focus]);
  }
});

test("a spike must be answered, and rolling back costs half of the run's effect", () => {
  const g = runWith(true);
  assert.ok(blocked(g, { type: "continue" }));
  const back = apply(g, { type: "rollBack" });
  const { slope } = { scaler: { slope: 9 }, steady: { slope: 5 }, plateau: { slope: 3 } }[g.secret.profiles.text.Attention];
  near(back.secret.run!.final - g.secret.run!.final, slope * Math.log2(0.5));
  assert.equal(blocked(back, { type: "continue" }), null);
});

test("a run beyond twice the biggest size so far is likelier to spike, up to half the time at 16 times", () => {
  // Nothing tried yet counts as $200k, the smallest run.
  const expected: [size: number, chance: number][] = [[200, 0.3], [400, 0.3], [800, 11 / 30], [1600, 13 / 30], [3200, 0.5], [32000, 0.5]];
  for (const [size, chance] of expected) {
    near(spikeChance(newGame(1), size), chance);
    let spikes = 0;
    for (let seed = 1; seed <= 4000; seed++) {
      let g = apply(rich(newGame(seed)), atSize(size));
      while (g.run && !g.run.spike) g = apply(g, { type: "continue" });
      if (g.run) spikes++;
    }
    assert.ok(Math.abs(spikes / 4000 - chance) < 0.025, `${size}: ${spikes / 4000}, not ${chance}`);
  }
});

test("the leap is from the biggest experiment or finished run of that modality, with any architecture", () => {
  const start = { ...rich(newGame(calmSeed())), quarter: MODALITIES.image.opens };
  const chances = (g: Game) => [spikeChance(g, 6400), spikeChance(g, 6400, "image")];
  const go: Action = { type: "continue" };
  // A tiny experiment is no worse than having done nothing.
  near(spikeChance(apply(start, { type: "test", family: "Recurrent", size: 30 }), 400), 0.3);
  const tested = play(start, { type: "test", family: "Recurrent", size: 1600 }, { type: "test", family: "Recurrent", size: 50 });
  near(chances(tested)[0]!, 11 / 30);
  near(chances(tested)[1]!, 0.5);
  const finished = play(start, atSize(400), go, go, go);
  near(spikeChance(finished, 800), 0.3);
  near(spikeChance(finished, 1600), 11 / 30);
});

test("a killed or lost run doesn't count towards the biggest size so far", () => {
  for (let seed = 1, lost = 0, killed = 0; !lost || !killed; seed++) {
    const g = apply(rich(newGame(seed)), atSize(3200));
    const over = apply(g, { type: g.run!.spike ? "pushOn" : "kill" });
    if (over.run) continue;
    if (over.lastRun!.kind === "lost") lost++; else killed++;
    near(spikeChance(over, 3200), 0.5);
  }
});

test("the smallest runs keep the usual chance of a spike, however big the team and however dear the modality", () => {
  const g = { ...newGame(1), quarter: MODALITIES.video.opens, researchers: 12 };
  for (const modality of ["text", "video"] as const) {
    near(spikeChance(g, 200, modality), 0.3);
    near(spikeChance(g, 400, modality), 0.3);
    near(spikeChance(g, 800, modality), 11 / 30);
  }
  // What counts is what a size comes to, so a bigger team makes the same compute a bigger leap.
  const tested = play({ ...newGame(1), cash: 1e5 }, { type: "test", family: "Attention", size: 400 });
  near(spikeChance({ ...tested, researchers: 12 }, 800), 11 / 30);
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
      assert.deepEqual([next.lastRun!.kind, next.cash, next.models], ["lost", 600, []]);
      const { value, margin } = g.run!.forecasts.at(-1)!;
      assert.deepEqual(next.evidence.map((e) => [e.kind, e.effective, e.reading, e.margin]), [["unfinished", 400, value, margin]]);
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
  g = apply(g, { ...train, size: 1600 });
  while (g.run) g = apply(g, { type: g.run.spike ? "rollBack" : "continue" });
  assert.equal(g.lastRun!.adopted, true);
  assert.equal(bestModel(g)!.score, g.lastRun!.score);
  assert.ok(quarterRevenue(g) > earned * 2);
});

test("the API sells to Enterprise and Chat to Consumer, and a launch adds to what is on sale", () => {
  assert.deepEqual([PRODUCTS.api.market, PRODUCTS.chat.market], ["Enterprise", "Consumer"]);
  const api = apply({ ...withModel(frontierAt(1)), engineers: 2 }, { type: "launch", product: "api" });
  assert.deepEqual([api.cash, api.focus], [940, 2]);
  assert.equal(blocked(api, { type: "launch", product: "api" }), "API is already on sale.");
  const both = apply(api, { type: "launch", product: "chat" });
  assert.deepEqual([both.cash, both.focus], [880, 1]);
  assert.deepEqual(both.products.map((p) => p.id), ["api", "chat"]);
});

test("a launch needs an engineer who has started and isn't on another product", () => {
  const launch: Action = { type: "launch", product: "chat" };
  const g = apply(withModel(20), { type: "launch", product: "api" });
  assert.equal(blocked(g, launch), "Every product needs an engineer, and yours are all busy. Hire one or retire a product.");
  const hired = apply(g, { type: "hire", role: "engineer" });
  assert.equal(blocked(hired, launch), "Every product needs an engineer, and yours are all busy. Your new one starts next quarter.");
  assert.equal(blocked(apply(hired, end), launch), null);
});

test("retiring a product is free, stops its revenue and releases its engineer", () => {
  const g = play({ ...withModel(frontierAt(1)), engineers: 2 }, { type: "launch", product: "api" }, { type: "launch", product: "chat" });
  const spent = { ...g, focus: 0, cash: 0 };
  const after = apply(spent, { type: "retire", product: "api" });
  assert.deepEqual([after.focus, after.cash], [0, 0]);
  assert.deepEqual(after.products.map((p) => p.id), ["chat"]);
  // One product level with its rival, and the freed engineer's 25%.
  assert.equal(quarterRevenue(after), 87.5 * 1.25);
  assert.equal(blocked(after, { type: "retire", product: "api" }), "API isn't on sale.");
  assert.equal(blocked({ ...after, focus: 1, cash: 60 }, { type: "launch", product: "api" }), null, "it can come back");
  assert.equal(quarterRevenue(apply(after, { type: "retire", product: "chat" })), 0);
});

test("the revenue behind the valuation and the board's target is the total, with a record of what each product sold", () => {
  const start = { ...withModel(frontierAt(1)), engineers: 2, board: { target: 170, due: 1, confidence: 2 } };
  const g = play(start, { type: "launch", product: "api" }, { type: "launch", product: "chat" }, end);
  assert.equal(g.revenue, 175);
  assert.deepEqual(g.history.at(-1)!.sales, { api: 87.5, chat: 87.5 });
  assert.equal(g.board!.confidence, 3, "either product alone would have missed the target");
  near(valuation(g), 3000 + 12 * 175 + 250 * (8 - MODALITIES.text.frontierGrowth));
});

test("each product runs on the model with the best visible quality for it, whatever the models can really do", () => {
  const g = withModel(20);
  g.models.push({ ...g.models[0]!, score: 30 }, { ...g.models[0]!, score: 25 });
  g.secret.capabilities.push(16, 60);
  for (const product of ["api", "chat"] as const) {
    assert.equal(modelFor(g, product), g.models[1]);
    assert.equal(quality(g, product), 30);
    assert.equal(rivalQuality(g, product), 16);
    // Sales follow the truth: that model is only level with the best rival.
    assert.equal(quarterRevenue(apply(g, { type: "launch", product })), 87.5);
  }
  assert.deepEqual([modelFor(newGame(1), "api"), quality(newGame(1), "api")], [null, null]);
});

test("the second market takes off at a random quarter from Q1 2022 to Q4 2023", () => {
  const seen = new Set(Array.from({ length: 300 }, (_, seed) => newGame(seed).secret.secondTakeoff));
  assert.deepEqual([...seen].sort((a, b) => a - b), [21, 22, 23, 24, 25, 26, 27, 28]);
});

test("matching the frontier earns a quarter of the market, and each market triples when it takes off", () => {
  for (const id of ["api", "chat"] as const) {
    near(quarterRevenue(apply(withModel(frontierAt(1)), { type: "launch", product: id })), 350 * 0.25);
  }
  const { takeoff, secondTakeoff } = newGame(1).secret;
  const compare = (quarter: number) => {
    const g = { ...withModel(frontierAt(quarter)), quarter };
    const [hot, cold] = hotAndCold(g).map((product) => quarterRevenue(apply(g, { type: "launch", product })));
    return hot! / cold!;
  };
  for (const [quarter, ratio] of [[takeoff - 1, 1], [takeoff, 3], [secondTakeoff - 1, 3], [secondTakeoff, 1]] as const) near(compare(quarter), ratio);
});

test("a takeoff is announced once any product has sold in that market, and never if none does", () => {
  const start = { ...withModel(60), cash: 1e5, engineers: 2 };
  const { hotMarket, takeoff, secondTakeoff } = start.secret;
  const [hot, cold] = hotAndCold(start);
  const other = PRODUCTS[cold].market;
  const sell = (product: ProductId, quarter: number): Game => apply({ ...start, quarter }, { type: "launch", product });

  const early = apply(sell(hot, takeoff - 1), end);
  assert.deepEqual(early.tookOff, []);
  assert.deepEqual(apply(early, end).tookOff, [hotMarket]);

  let g = sell(cold, takeoff);
  while (g.quarter < secondTakeoff) {
    g = apply(g, end);
    assert.deepEqual(g.tookOff, []);
  }
  g = apply(g, end);
  assert.deepEqual(g.tookOff, [other], "the second is announced the same way, even to someone who missed the first");
  while (!g.outcome) g = apply(g, end);
  assert.deepEqual(g.tookOff, [other], "nobody says a word about the market it never sold in");

  const both = play(sell(cold, takeoff), end, { type: "launch", product: hot });
  assert.deepEqual(both.tookOff, [], "launching alone shouldn't give it away");
  assert.deepEqual(play(both, { type: "retire", product: hot }, end).tookOff, [], "it has to have sold something");
  let seen = apply(both, end);
  assert.deepEqual(seen.tookOff, [hotMarket]);
  assert.deepEqual(play(seen, { type: "retire", product: hot }, end).tookOff, [hotMarket], "it isn't forgotten");
  while (seen.quarter <= secondTakeoff) seen = apply(seen, end);
  assert.deepEqual(seen.tookOff, [hotMarket, other]);
});

test("until the player sells in it, nothing they can see gives away when a market takes off", () => {
  const seen = (takeoff: number, secondTakeoff: number) => {
    const start = { ...withModel(60), cash: 1e5, quarter: 7 };
    start.secret = { ...start.secret, takeoff, secondTakeoff };
    const [hot, cold] = hotAndCold(start);
    const shown = (product: ProductId, quarters: number) => {
      const { secret: _, ...rest } = play(start, { type: "launch", product }, ...wait(quarters));
      return { ...rest, scout: blocked({ ...start, ...rest }, scout) };
    };
    // In the first market until just before the second can take off, and in the second until just before it does.
    return [shown(hot, 1), shown(cold, 14)];
  };
  assert.deepEqual(seen(8, 21), seen(14, 28));
});

const scout: Action = { type: "scout" };

test("a scout says which market takes off first, and is right about three times in four", () => {
  let right = 0;
  for (let seed = 0; seed < 1000; seed++) {
    const g = apply(newGame(seed), scout);
    if (g.scouting[0]!.market === g.secret.hotMarket) right++;
  }
  assert.ok(right > 710 && right < 790, `right ${right} times`);
});

test("scouting folds away once there's nothing left to learn from it, and says why", () => {
  const start = { ...withModel(60), cash: 1e5 };
  const [hot, cold] = hotAndCold(start);
  const { takeoff } = start.secret;
  const useful = (g: Game) => {
    assert.equal(pastItsUse(g, "scout"), blocked(g, scout) !== null);
    return !pastItsUse(g, "scout");
  };
  const from = (product: ProductId, quarter: number) => apply({ ...start, quarter }, { type: "launch", product });

  assert.ok(useful(start));
  const before = from(hot, takeoff - 1);
  assert.ok(useful(apply(before, end)), "it has sold there, but only before the takeoff");
  const saw = play(before, end, end);
  assert.ok(!useful(saw));
  assert.equal(blocked(saw, scout), "You've seen a market take off, and scouts can't say when the other will.");

  const waiting = play(from(cold, 13), end);
  assert.ok(useful(waiting), "Q2 2020 isn't over, so the takeoff could still come where it sells");
  const passed = apply(waiting, end);
  assert.ok(!useful(passed));
  assert.equal(blocked(passed, scout), "One market had taken off by Q2 2020, and your sales since show it wasn't the one you were in.");

  assert.ok(useful({ ...start, quarter: 27 }), "it still says which has already taken off");
  assert.equal(blocked({ ...start, quarter: 28 }, scout), "Both markets have taken off by now.");
});

test("raising dilutes, brings in a board, and is capped at half the valuation", () => {
  const g = newGame(1);
  assert.equal(valuation(g), 3000);
  assert.equal(maxRaise(g), 1500);
  assert.ok(blocked(g, { type: "raise", amount: 1501 }));
  const after = apply(g, { type: "raise", amount: 1500 });
  near(after.stake, 2 / 3);
  assert.equal(after.cash, 2500);
  assert.deepEqual(after.board, { target: 150, due: 5, confidence: 3 });
});

const raise = (amount = 500): Action => ({ type: "raise", amount });
const wait = (quarters: number) => Array<Action>(quarters).fill(end);

/** A company that raised in Q1 2017 and sells enough to keep its board happy, in Q3 2018, when it can raise again. */
const secondRound = () => play(withModel(90), raise(), { type: "launch", product: "api" }, ...wait(6));

test("rounds are at least six quarters apart, and until then you're told when the next can open, even with no focus left", () => {
  const { quarter, focus } = secondRound();
  assert.deepEqual([quarter, focus], [7, 3]);
  let g = play(withModel(90), raise(), { type: "launch", product: "api" });
  assert.equal(g.focus, 0);
  for (; g.quarter < 7; g = apply(g, end)) {
    assert.equal(blocked(g, raise()), "Investors want six quarters between rounds. You can raise again from Q3 2018, if you're meeting the board's target.");
  }
  assert.equal(blocked(g, raise()), null);
  assert.equal(blocked({ ...g, focus: 1 }, raise()), "Needs 2 focus.", "once it's open, focus is what's missing");
});

test("a round too late for another says so instead of naming a quarter after the end", () => {
  const raisedIn = (quarter: number) => blocked(apply({ ...withModel(90), quarter }, raise()), raise());
  for (const [quarters, last] of [[32, "Q4 2024"], [40, "Q4 2026"]] as const) lasting(quarters, () => {
    assert.ok(raisedIn(quarters - 6)!.includes(`raise again from ${last}`));
    assert.equal(raisedIn(quarters - 5), "Investors want six quarters between rounds, and the game ends before then.");
  });
});

test("a later round needs the quarter just ended to have met the board's target", () => {
  const g = secondRound();
  const { target } = g.board!;
  assert.equal(blocked({ ...g, revenue: target }, raise()), null);
  const why = "Investors will only put in more after a quarter that meets the board's target: $150k of revenue.";
  assert.equal(blocked({ ...g, revenue: target - 1 }, raise()), why);
  assert.equal(blocked({ ...g, revenue: target - 1, focus: 0 }, raise()), why);
  const missed = play(g, { type: "retire", product: "api" }, end, { type: "launch", product: "api" });
  assert.equal(blocked(missed, raise()), why, "it's the last quarter that counts, not the ones before");
  assert.equal(blocked(apply(missed, end), raise()), null);
});

test("every round dilutes, sets a target from today's revenue, and restores the board's confidence and grace", () => {
  const raiseAgain = (from: Game, round: number) => {
    const g: Game = { ...from, board: { ...from.board!, confidence: 1 } };
    const after = apply(g, raise(1000));
    near(after.stake, (g.stake * valuation(g)) / (valuation(g) + 1000));
    assert.equal(after.cash, g.cash + 1000);
    assert.deepEqual(after.board, { target: Math.round(g.revenue * 1.5), due: g.quarter + 4, confidence: 3 });
    assert.deepEqual([after.rounds.length, after.rounds.at(-1)], [round, { amount: 1000, quarter: g.quarter }]);
    return after;
  };
  const second = raiseAgain(secondRound(), 2);
  // It never sells half as much again, so the target is lowered to something it can meet.
  const third = raiseAgain(play({ ...second, board: { ...second.board!, target: 150 } }, ...wait(6)), 3);
  assert.equal(blocked(third, raise()), "You've raised all three rounds.");
});

test("the board can oust you over the target of any of the three rounds", () => {
  let g = apply(withModel(90), { type: "launch", product: "api" });
  for (const quarter of [1, 7, 13]) {
    while (g.quarter < quarter) g = apply(g, end);
    // The target it has been set is lowered to one it meets, so that it gets as far as the next round.
    if (g.board) g.board = { ...g.board, target: 150 };
    g = play({ ...g, focus: 3 }, raise());
    let failing = play(g, { type: "retire", product: "api" });
    while (!failing.outcome) failing = apply({ ...failing, cash: 1e5 }, end);
    assert.deepEqual([failing.outcome, failing.quarter], ["ousted", quarter + 6], `after a round in quarter ${quarter}`);
  }
  assert.equal(g.rounds.length, C.rounds);
  // Four quarters' grace and three misses take a round until Q2 2023 to bite.
  assert.ok(13 + 6 <= C.quarters);
});

test("the fourth focus arrives in the quarter after the second round, and stays", () => {
  const g = secondRound();
  const raised = apply(g, raise());
  assert.deepEqual([g.focus, raised.focus, quarterFocus(raised)], [3, 1, 3]);
  const next = apply(raised, end);
  assert.deepEqual([next.focus, quarterFocus(next)], [4, 4]);
  assert.equal(play(next, { type: "consult" }, end).focus, 4);
  assert.equal(play(g, ...wait(2)).focus, 3, "without a second round it never comes");
});

test("experiments are past their use after a launch but stay allowed; raising is after the last round", () => {
  const past = (g: Game) => (Object.keys(FOCUS_COST) as (keyof typeof FOCUS_COST)[]).filter((a) => pastItsUse(g, a));
  const g = withModel(30);
  assert.deepEqual(past(g), [], "holding a model isn't enough");
  const launched = apply(g, { type: "launch", product: "chat" });
  assert.deepEqual(past(launched), ["test"]);
  assert.equal(blocked(launched, { type: "test", family: "Recurrent", size: 30 }), null);
  const raised = (quarters: number[]): Game => ({ ...g, rounds: quarters.map((quarter) => ({ amount: 500, quarter })) });
  assert.deepEqual([[1], [1, 7], [1, 7, 13]].map((quarters) => past(raised(quarters))), [[], [], ["raise"]]);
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

test("the game plays on past 2024, ends after Q4 2026 and scores true capability, not the benchmark", () => {
  const g = withModel(70);
  g.models[0]!.score = 90;
  assert.equal(apply({ ...g, quarter: 32 }, end).quarter, 33);
  const over = apply({ ...g, quarter: 40 }, end);
  assert.deepEqual([over.outcome, over.quarter, quarterName(over.quarter)], ["finished", 40, "Q4 2026"]);
  // The best rival is at 74.5 by then.
  near(finalScore(over), 3000 + 250 * (70 - 74.5 + 8) + 850);
});

test("strengths are one breakthrough, one dead end and four solid, and any technique can be either extreme", () => {
  const extremes = { breakthrough: new Set<string>(), deadEnd: new Set<string>() };
  for (let seed = 0; seed < 200; seed++) {
    const { strengths } = newGame(seed).secret;
    assert.deepEqual(EARLY_TECHNIQUE_IDS.map((t) => strengths[t]).sort(), ["breakthrough", "deadEnd", "solid", "solid", "solid", "solid"]);
    for (const kind of ["breakthrough", "deadEnd"] as const) extremes[kind].add(EARLY_TECHNIQUE_IDS.find((t) => strengths[t] === kind)!);
  }
  assert.deepEqual([extremes.breakthrough.size, extremes.deadEnd.size], [6, 6]);
});

test("old seeds keep the text architectures, hot market, takeoff and dice they had before techniques and modalities", () => {
  // Recorded before techniques were added.
  const before = [
    [1, -1263671339, ["plateau", "scaler", "steady"], "Consumer", 14],
    [2, -1263671338, ["steady", "scaler", "plateau"], "Enterprise", 11],
    [7, -1263671333, ["steady", "plateau", "scaler"], "Consumer", 12],
    [42, -1263671298, ["plateau", "scaler", "steady"], "Consumer", 12],
    [123456, -1263547884, ["scaler", "plateau", "steady"], "Consumer", 9],
  ] as const;
  for (const [seed, dice, profiles, market, takeoff] of before) {
    const { rng, secret } = newGame(seed);
    assert.deepEqual([rng, FAMILIES.map((f) => secret.profiles.text[f]), secret.hotMarket, secret.takeoff], [dice, [...profiles], market, takeoff]);
  }
});

test("a project takes three steps at 1 focus and $50k each, with readings after the first two", () => {
  let g = apply(newGame(3), research("feedback"));
  assert.deepEqual([g.focus, g.cash], [2, 950]);
  assert.deepEqual(projectOf(g, "feedback")!.readings.map((r) => r.margin), [1.5]);
  g = play(g, end, research("feedback"));
  assert.deepEqual(projectOf(g, "feedback")!.readings.map((r) => r.margin), [1.5, 1]);
  assert.deepEqual(finishedTechniques(g), []);
  g = play(g, end, research("feedback"));
  assert.equal(projectOf(g, "feedback")!.readings.length, 2);
  assert.deepEqual(finishedTechniques(g), ["feedback"]);
  assert.equal(blocked(apply(g, end), research("feedback")), "You've already finished learning from feedback.");
  assert.equal(blocked({ ...newGame(3), cash: 49 }, research("feedback")), "Not enough cash.");
});

test("readings centre on the true strength, with typical errors of 1.5 and then 1", () => {
  for (const [strength, points] of [["breakthrough", 10], ["solid", 5], ["deadEnd", 1]] as const) {
    const errors: [number[], number[]] = [[], []];
    for (let seed = 0; seed < 1500; seed++) {
      const g = play(withStrengths(newGame(seed), { context: strength }), research("context"), end, research("context"));
      projectOf(g, "context")!.readings.forEach((r, i) => errors[i]!.push(r.value - points));
    }
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    for (const [i, margin] of [1.5, 1].entries()) {
      assert.ok(Math.abs(mean(errors[i]!)) < margin * 0.1, `${strength} is off by ${mean(errors[i]!)}`);
      const spread = Math.sqrt(mean(errors[i]!.map((e) => e * e)));
      assert.ok(Math.abs(spread - margin) < margin * 0.1, `spread ${spread}`);
    }
  }
});

test("a project moves one step a quarter, and every two researchers allow one more project", () => {
  const busy = "Each project keeps two researchers busy for the quarter, and nobody is free.";
  const two = apply(newGame(1), research("feedback"));
  assert.equal(blocked(two, research("feedback")), "One step a quarter. Learning from feedback has had this quarter's.");
  assert.equal(blocked(two, research("context")), busy);
  assert.equal(blocked(apply(two, end), research("context")), null);
  const with_ = (researchers: number) => apply({ ...newGame(1), researchers }, research("feedback"));
  assert.equal(blocked(with_(3), research("context")), busy);
  assert.equal(blocked(with_(4), research("context")), null);
});

test("the next research project is a known number of researchers away, counting any still to join, until there's nothing for it to do", () => {
  const start = newGame(1);
  assert.deepEqual(nextProject(start), { hires: 2, projects: 2 });
  const joining = apply(start, { type: "hire", role: "researcher" });
  assert.deepEqual(nextProject(joining), { hires: 1, projects: 2 });
  assert.deepEqual(nextProject(apply(joining, end)), { hires: 1, projects: 2 });
  assert.deepEqual(nextProject({ ...start, researchers: 4 }), { hires: 2, projects: 3 });
  assert.deepEqual(nextProject(knowing(start, "feedback", "context", "tools")), { hires: 2, projects: 2 }, "two are left to research");
  assert.equal(nextProject(knowing(start, "feedback", "context", "tools", "serving", "training")), null, "one is left, and there are people for it");
});

test("a paused project keeps its progress", () => {
  const g = play(newGame(1), research("feedback"), end, research("context"), end, end, research("feedback"));
  assert.deepEqual([projectOf(g, "feedback")!.steps, projectOf(g, "context")!.steps], [2, 1]);
});

test("models trained after a technique is finished include it, but not a run already under way", () => {
  const rich = { ...newGame(1), cash: 1e5 };
  assert.deepEqual(bestModel(trainOut(play(rich, research("feedback"))))!.techniques, [], "an unfinished one adds nothing");
  const done = apply(finish(rich, "feedback"), end);
  assert.deepEqual(bestModel(trainOut(done))!.techniques, ["feedback"]);

  // A run plays out within a quarter, so this can only be staged.
  let g = apply(rich, train);
  g.projects = done.projects;
  while (g.run) g = apply(g, { type: g.run.spike ? "rollBack" : "continue" });
  assert.deepEqual(bestModel(g)!.techniques, []);
});

test("a product gains its share of a technique's true points in sales, and of the latest reading on screen", () => {
  const sells = (id: ProductId, capability: number) => quarterRevenue(apply(withModel(capability), { type: "launch", product: id }));
  const shares = { feedback: { api: 0.5, chat: 1 }, context: { api: 0.5, chat: 0 } } as const;
  for (const technique of ["feedback", "context"] as const) {
    for (const id of ["api", "chat"] as const) {
      for (const [strength, points] of [["breakthrough", 10], ["solid", 5], ["deadEnd", 1]] as const) {
        const g = withStrengths(withModel(20), { [technique]: strength });
        g.models = [{ ...g.models[0]!, techniques: [technique] }];
        near(quarterRevenue(apply(g, { type: "launch", product: id })), sells(id, 20 + points * shares[technique][id]));
        assert.equal(quality(g, id), 20 + 5 * shares[technique][id], "without a reading it counts as solid");
        g.projects = [{ technique, steps: 3, worked: 1, readings: [{ value: 2, margin: 4, quarter: 1 }, { value: 7, margin: 2, quarter: 2 }] }];
        assert.equal(quality(g, id), 20 + 7 * shares[technique][id]);
      }
    }
  }
});

test("what the player is shown for a technique says when it's a guess, and stays between a dead end and a breakthrough", () => {
  const g = newGame(1);
  assert.deepEqual(estimate(g, "context"), { points: 5, margin: null });
  const read = (value: number) => estimate({ ...g, projects: [{ technique: "context", steps: 1, worked: 1, readings: [{ value, margin: 4, quarter: 1 }] }] }, "context");
  assert.deepEqual(read(6.5), { points: 6.5, margin: 4 });
  assert.deepEqual([read(-3).points, read(15).points], [1, 10]);
});

test("a product can run on an older or lower-scoring model if its techniques make it better there", () => {
  const g = withModel(30);
  g.models.push({ ...g.models[0]!, score: 27, techniques: ["feedback"] });
  g.secret.capabilities.push(27);
  assert.equal(modelFor(g, "chat"), g.models[1], "27 + 5 beats 30");
  assert.equal(modelFor(g, "api"), g.models[0], "27 + 2.5 doesn't");
});

test("a finished model that some product will run on counts as adopted, even if it scores lower", () => {
  let ready = apply(finish({ ...newGame(1), cash: 1e5 }, "feedback"), end);
  const score = bestModel(trainOut(ready))!.score;
  const rival = (above: number): Game => {
    const g = withModel(score + above);
    return { ...ready, models: g.models, secret: { ...ready.secret, capabilities: g.secret.capabilities } };
  };
  const worth = estimate(ready, "feedback").points;
  assert.equal(trainOut(rival(worth * 0.9)).lastRun!.adopted, true);
  assert.equal(trainOut(rival(worth * 1.1)).lastRun!.adopted, false);
});

test("until the end, a hidden strength changes nothing a player can see except readings, sales and cash", () => {
  const play_ = (strengths: Partial<Record<TechniqueId, Strength>>) => {
    let g: Game = withStrengths({ ...newGame(5), cash: 1e5, researchers: 4 }, strengths);
    for (let q = 0; q < 3; q++) g = play(g, research("feedback"), research("context"), end);
    g = play(trainOut(g), { type: "launch", product: "chat" }, end);
    const { secret: _, cash: __, revenue: ___, history: ____, projects, ...seen } = g;
    return { ...seen, projects: projects.map((p) => ({ ...p, readings: p.readings.map((r) => ({ ...r, value: 0 })) })) };
  };
  assert.deepEqual(play_({ feedback: "breakthrough", context: "deadEnd" }), play_({ feedback: "deadEnd", context: "solid" }));
});

test("research is past its use once every technique is finished", () => {
  let g: Game = { ...newGame(1), cash: 1e5 };
  for (const technique of EARLY_TECHNIQUE_IDS) {
    assert.equal(pastItsUse(g, "research"), false);
    g = apply(finish(g, technique), end);
  }
  assert.equal(pastItsUse(g, "research"), true);
});

/** A company with an engineer to spare for every product, holding one model with each of these scores and techniques. */
function withModels(...models: [score: number, ...techniques: TechniqueId[]][]): Game {
  const g = { ...newGame(1), cash: 1e4, engineers: 6, focus: 9 };
  g.models = models.map(([score, ...techniques]) => ({ modality: "text", family: "Attention", score, margin: 2, quarter: 1, techniques }));
  g.secret.capabilities = models.map(([score]) => score);
  return g;
}

test("tool use is researched and built into models like any other technique", () => {
  const g = apply(finish({ ...newGame(1), cash: 1e5 }, "tools"), end);
  assert.deepEqual(finishedTechniques(g), ["tools"]);
  assert.deepEqual(bestModel(trainOut(g))!.techniques, ["tools"]);
});

const launch = (product: ProductId): Action => ({ type: "launch", product });

test("the coding products need one model with tool use and a benchmark score of 25 or 30, whatever it can really do", () => {
  const open = (g: Game) => (["cli", "gui"] as const).filter((id) => !blocked(g, launch(id)));
  assert.deepEqual(open(withModels([24.9, "tools"])), []);
  assert.deepEqual(open(withModels([25, "tools"])), ["cli"]);
  assert.deepEqual(open(withModels([29.9, "tools"])), ["cli"]);
  assert.deepEqual(open(withModels([30, "tools"])), ["cli", "gui"]);
  assert.deepEqual(open(withModels([60, "feedback"])), []);
  assert.deepEqual(open(withModels([60], [20, "tools"])), [], "two models can't share the work");
  const flattered = withModels([30, "tools"]);
  flattered.secret.capabilities = [3];
  assert.deepEqual(open(flattered), ["cli", "gui"]);
  const unlucky = withModels([24, "tools"]);
  unlucky.secret.capabilities = [60];
  assert.deepEqual(open(unlucky), [], "a reason here would give the truth away");
});

test("a model of another modality can't run a text product or count as the best text model", () => {
  const other: Modality = "image";
  // Ahead of its rivals an image model would lift some of these products, so this one is behind.
  const g = { ...withModels([20, "tools"], [90, "tools"]), quarter: 60 };
  g.models[1] = { ...g.models[1]!, modality: other };
  const textOnly = { ...withModels([20, "tools"]), quarter: 60 };
  assert.equal(bestModel(g), g.models[0]);
  assert.equal(bestModel(g, other), g.models[1]);
  for (const id of MODALITIES.text.products) {
    assert.equal(modelFor(g, id), modelFor(textOnly, id) && g.models[0]);
    assert.equal(blocked(g, launch(id)), blocked(textOnly, launch(id)));
  }
  assert.equal(valuation(g), valuation(textOnly));
  const over = (h: Game) => finalScore(apply({ ...h, quarter: C.quarters }, end));
  assert.equal(over(g), over(textOnly));

  const updated = apply({ ...g, projects: [{ technique: "feedback", steps: 3, readings: [], worked: 0 }] }, update);
  assert.deepEqual(updated.models.map((m) => m.techniques), [["feedback"], ["tools"]]);
  const without = { ...g, models: [g.models[1]!] };
  for (const a of [launch("api"), update]) {
    assert.equal(blocked(without, a), "Train a text model first.", "it has a model, but not one that will do");
    assert.equal(blocked({ ...without, models: [] }, a), "Train a model first.");
  }
});

test("a locked product says what it's missing", () => {
  const why = (id: ProductId, ...models: Parameters<typeof withModels>) => blocked(withModels(...models), launch(id));
  assert.equal(why("cli"), "Needs a model that has tool use and scores at least 25.");
  assert.equal(why("gui", [12]), "Needs a model that has tool use and scores at least 30.");
  assert.equal(why("cli", [40]), "Needs a model that has tool use. Your score is high enough.");
  assert.equal(why("gui", [27, "tools"]), "Needs a score of at least 30 from a model that has tool use.");
  assert.equal(why("cli", [40], [20, "tools"]), "Needs one model that has tool use and scores at least 25. Yours do one each.");
  assert.equal(why("api"), "Train a model first.");
});

test("each coding product runs only on a model that meets its needs, even when another is better", () => {
  const g = withModels([60], [26, "tools"], [31, "tools"]);
  assert.deepEqual([modelFor(g, "api"), modelFor(g, "cli"), modelFor(g, "gui")], [g.models[0], g.models[2], g.models[2]]);
  assert.equal(modelFor(withModels([60], [26, "tools"]), "gui"), null);
});

test("an update that adds tool use opens the coding products", () => {
  const g = { ...withModels([40]), projects: [{ technique: "tools" as const, steps: 3, readings: [], worked: 0 }] };
  assert.ok(blocked(g, launch("cli")));
  assert.equal(blocked(apply(g, { type: "update" }), launch("cli")), null);
});

test("a coding product costs the same to launch as any other and needs its own engineer", () => {
  const g = { ...withModels([40, "tools"]), engineers: 1 };
  const one = apply(g, launch("cli"));
  assert.deepEqual([one.cash - g.cash, one.focus - g.focus], [-60, -1]);
  assert.equal(blocked(one, launch("gui")), "Every product needs an engineer, and yours are all busy. Hire one or retire a product.");
});

test("a product on sale always has a model to run on, whatever is trained later", () => {
  let g = play(withModels([31, "tools", "reasoning"]), launch("cli"), launch("gui"), { type: "setEffort", product: "gui", effort: "high" }, end);
  const first = g.models[0];
  // Each new model lacks tool use, and they come out both better and worse than the first.
  for (const size of [200, 3000, 400]) {
    g = trainOut({ ...g, cash: 1e4 }, size);
    for (const { id } of g.products) assert.equal(modelFor(g, id), first);
    g = apply(g, end);
    assert.ok(g.history.at(-1)!.sales.cli! > 0 && g.history.at(-1)!.sales.gui! > 0);
  }
  assert.ok(g.models.some((m) => m.score > 31), "one of them should have been better");

  // An update that brings tool use to the better model moves both products onto it.
  g.projects = [{ technique: "tools", steps: 3, readings: [], worked: 1 }];
  g = apply(g, { type: "update" });
  for (const { id } of g.products) assert.equal(modelFor(g, id), bestModel(g));
});

test("a new model that opens a coding product counts as adopted, even if it scores lower than the best", () => {
  const ready = apply(finish({ ...newGame(1), cash: 1e5 }, "tools"), end);
  const with_ = (score: number): Game => {
    const g = withModels([score]);
    return { ...ready, models: g.models, secret: { ...ready.secret, capabilities: g.secret.capabilities } };
  };
  const g = trainOut(with_(90), 3000);
  assert.ok(bestModel(g)!.score === 90 && modelFor(g, "cli"));
  assert.equal(g.lastRun!.adopted, true);
});

test("the coding products sell to Enterprise and Consumer, with 0.4 of the API's demand", () => {
  assert.deepEqual([PRODUCTS.cli.market, PRODUCTS.gui.market], ["Enterprise", "Consumer"]);
  const sells = (id: ProductId, points: number) => {
    const g = withStrengths({ ...withModels([30 - points, "tools"]), engineers: 1 }, { tools: "breakthrough" });
    g.quarter = 1;
    g.models[0]!.score = 30;
    return quarterRevenue(apply(g, launch(id)));
  };
  // Tool use brings half its 10 points to one and all of them to the other, so both end up equally good.
  const api = quarterRevenue(apply({ ...withModels([30]), engineers: 1 }, launch("api")));
  near(sells("cli", 5), api * 0.4);
  near(sells("gui", 10), api * 0.4);
});

test("each coding product gets its share of every technique in the game", () => {
  const shares = { feedback: [0, 0.5], context: [1, 0.5], reasoning: [1, 0.5], tools: [0.5, 1], serving: [0, 0], training: [0, 0], shared: [0, 0] } as const;
  const sells = (id: ProductId, points: number, ...techniques: TechniqueId[]) => {
    const g = withStrengths(withModels([30, "tools", ...techniques]), { tools: "deadEnd", ...Object.fromEntries(techniques.map((t) => [t, "breakthrough"])) });
    g.secret.capabilities = [20 + points];
    const selling = apply(g, launch(id));
    return quarterRevenue(techniques.includes("reasoning") ? apply(selling, { type: "setEffort", product: id, effort: "high" }) : selling);
  };
  for (const technique of TECHNIQUE_IDS) {
    (["cli", "gui"] as const).forEach((id, i) => {
      if (technique === "tools") assert.equal(quality(withModels([30, "tools"]), id), 30 + 5 * shares.tools[i]!);
      else if (TECHNIQUES[technique].inModels) near(sells(id, 0, technique), sells(id, 10 * shares[technique][i]!));
    });
  }
});

test("both products in a market rise when it takes off, and neither in the other does", () => {
  const { hotMarket, takeoff, secondTakeoff } = newGame(1).secret;
  for (const [quarter, first] of [[takeoff, true], [secondTakeoff, false]] as const) {
    const all = play({ ...withModels([60, "tools"]), quarter: quarter - 1 }, launch("api"), launch("chat"), launch("cli"), launch("gui"));
    const sold = (g: Game): Partial<Record<ProductId, number>> => g.history.at(-1)!.sales;
    const before = sold(play(all, end));
    const after = sold(play(all, end, end));
    for (const id of ["api", "chat", "cli", "gui"] as const) {
      const rose = after[id]! / before[id]!;
      if ((PRODUCTS[id].market === hotMarket) === first) assert.ok(rose > 2.7, `${id} rose ${rose}`);
      else assert.ok(rose < 1.1, `${id} rose ${rose}`);
    }
  }
});

test("rivals adopt every technique at its own random quarter from Q2 2018 to Q4 2020", () => {
  const seen = Object.fromEntries(EARLY_TECHNIQUE_IDS.map((t) => [t, new Set<number>()])) as Record<EarlyTechniqueId, Set<number>>;
  for (let seed = 0; seed < 300; seed++) {
    const { adoptions } = newGame(seed).secret;
    for (const t of EARLY_TECHNIQUE_IDS) seen[t].add(adoptions[t]);
  }
  for (const t of EARLY_TECHNIQUE_IDS) assert.deepEqual([...seen[t]].sort((a, b) => a - b), [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], t);
});

/** The same game with rivals adopting only the given techniques, at the given quarters. */
const withAdoptions = (g: Game, adoptions: Partial<Record<EarlyTechniqueId, number>>): Game => {
  const never = Object.fromEntries(EARLY_TECHNIQUE_IDS.map((t) => [t, 99])) as Record<EarlyTechniqueId, number>;
  return { ...g, secret: { ...g.secret, adoptions: { ...never, ...adoptions } } };
};

test("a headline names each technique the quarter rivals adopt it", () => {
  const dates = { feedback: 6, context: 8, reasoning: 7, tools: 9, serving: 8, training: 10 };
  let g: Game = withAdoptions({ ...newGame(1), cash: 1e5 }, dates);
  while (g.quarter < 16) g = apply(g, end);
  for (const t of EARLY_TECHNIQUE_IDS) {
    const naming = g.headlines.filter((h) => h.text.toLowerCase().includes(TECHNIQUES[t].name.toLowerCase()));
    assert.deepEqual(naming.map((h) => h.quarter), [dates[t]], t);
  }
});

test("adoption leaves the game's own dice and its other headlines as they were", () => {
  // The dice were recorded before rivals adopted anything, and the headlines when more were written.
  for (const [seed, dice, last] of [
    [1, 2143695499, "Mirrorlake ships a better model. The version number goes up by 0.01."],
    [7, 2143695505, "Tessellate improves its best score while its own status page is down."],
    [42, 2143695540, "Tessellate beats the old best score, which it had called unbeatable in spring."],
  ] as const) {
    let g: Game = { ...newGame(seed), cash: 1e5 };
    while (g.quarter < 16) g = apply(g, end);
    assert.equal(g.rng, dice);
    const announced = [...EARLY_TECHNIQUE_IDS.map(adoptionHeadline), SHORTAGE_STARTS, SHORTAGE_ENDS];
    assert.equal(g.headlines.find((h) => h.quarter === 16 && !announced.includes(h.text))!.text, last);
  }
});

test("no headline is told twice in a game, whichever lab it's about and however long it lasts", () => {
  for (const quarters of [32, 40]) for (let seed = 0; seed < 50; seed++) lasting(quarters, () => {
    let g: Game = { ...newGame(seed), cash: 1e5 };
    while (!g.outcome) g = apply(g, end);
    const told = g.headlines.map((h) => RIVALS.reduce((text, r) => text.replace(r, "A lab"), h.text));
    const openings = Object.values(MODALITIES).filter((m) => m.opens > 1).length;
    // The last four are the start and the end of the shortage, the limit on renting and the arrival of agents.
    assert.equal(told.length, C.quarters + EARLY_TECHNIQUE_IDS.length + openings + 5);
    assert.equal(new Set(told).size, told.length, `seed ${seed}, ${quarters} quarters`);
  });
});

test("once rivals have a technique, each product's best rival gains half of what that product would get from it", () => {
  // The points each product's rivals gain from a solid technique, a breakthrough and a dead end.
  const gains = {
    feedback: { api: [1.25, 2.5, 0.25], chat: [2.5, 5, 0.5] },
    context: { api: [1.25, 2.5, 0.25], chat: [0, 0, 0] },
  } as const;
  const strengths = ["solid", "breakthrough", "deadEnd"] as const;
  for (const technique of ["feedback", "context"] as const) {
    for (const id of ["api", "chat"] as const) {
      for (const [i, strength] of strengths.entries()) {
        const sells = (capability: number, adoptions: Partial<Record<EarlyTechniqueId, number>>) => {
          const g = withStrengths(withAdoptions({ ...withModel(capability), quarter: 5 }, adoptions), { [technique]: strength });
          return quarterRevenue(play(g, end, { type: "launch", product: id }));
        };
        // Falling behind by the gain is the same as the rival getting ahead by it.
        near(sells(30, { [technique]: 6 }), sells(30 - gains[technique][id][i]!, {}));
      }
    }
  }
});

test("what the player has finished makes no difference to what rivals gain", () => {
  const adopted = apply(withAdoptions({ ...withModel(30), quarter: 5 }, { feedback: 6 }), end);
  const both = { ...adopted, models: [{ ...adopted.models[0]!, techniques: ["feedback" as const] }], projects: [{ technique: "feedback" as const, steps: 3, readings: [], worked: 3 }] };
  assert.equal(rivalQuality(both, "chat"), rivalQuality(adopted, "chat"));
  // Worth 5 points to you and 2.5 to them, so you end up 2.5 better off than if nobody had it.
  const neither = apply(withAdoptions({ ...withModel(32.5), quarter: 5 }, {}), end);
  const solid = (g: Game) => quarterRevenue(apply(withStrengths(g, { feedback: "solid" }), { type: "launch", product: "chat" }));
  near(solid(both), solid(neither));
});

test("steps left on a technique cost half once rivals have it", () => {
  let g = withAdoptions({ ...newGame(1), cash: 1000, quarter: 4 }, { feedback: 6 });
  const costs: number[] = [];
  for (let step = 0; step < 3; step++) {
    const next = apply(g, research("feedback"));
    costs.push(g.cash - next.cash);
    g = apply(next, end);
  }
  assert.deepEqual(costs, [50, 50, 25]);
  const poor = { ...g, cash: 25 };
  assert.equal(blocked({ ...poor, projects: [] }, research("feedback")), null);
  assert.equal(blocked(poor, research("context")), "Not enough cash.");
});

test("on screen, a rival's technique counts at the player's latest reading, or as solid without one, whatever its strength", () => {
  for (const strength of ["breakthrough", "deadEnd"] as const) {
    const start = withStrengths(withAdoptions({ ...withModel(20), quarter: 5 }, { feedback: 6 }), { feedback: strength });
    const g = apply(start, end);
    const gain = (h: Game, id: ProductId) => rivalQuality(h, id) - frontierAt(6);
    near(gain(g, "chat"), 2.5);
    near(gain(g, "api"), 1.25);
    const read: Game = { ...g, projects: [{ technique: "feedback", steps: 2, worked: 2, readings: [{ value: 2, margin: 4, quarter: 1 }, { value: 7, margin: 2, quarter: 2 }] }] };
    near(gain(read, "chat"), 3.5);
    near(gain(read, "api"), 1.75);
  }
});

test("nothing a player can see gives away which techniques rivals will adopt next, or when", () => {
  const seen = (adoptions: Partial<Record<EarlyTechniqueId, number>>) => {
    const g = play(withAdoptions({ ...withModel(30), quarter: 5, cash: 1e5 }, adoptions), { type: "launch", product: "chat" }, end, end);
    const { secret: _, ...shown } = g;
    return { ...shown, rivals: rivalQuality(g, "chat"), next: blocked(g, research("context")) };
  };
  assert.deepEqual(seen({ feedback: 6, context: 8 }), seen({ feedback: 6, context: 16 }));
});

const update: Action = { type: "update" };

/** The same game with some techniques already finished, without any readings. */
const knowing = (g: Game, ...techniques: TechniqueId[]): Game =>
  ({ ...g, projects: techniques.map((technique) => ({ technique, steps: 3, readings: [], worked: 0 })) });

test("an update costs 1 focus and $100k and gives the best-scoring model every finished technique, leaving its score and true capability alone", () => {
  const g = knowing(withModel(30), "feedback", "context");
  g.models = [{ ...g.models[0]!, score: 24, quarter: 0 }, { ...g.models[0]!, techniques: ["context"] }, { ...g.models[0]!, score: 28 }];
  g.secret.capabilities = [40, 27, 26];
  const after = apply(g, update);
  assert.deepEqual([after.focus, after.cash], [2, 900]);
  assert.deepEqual(after.models, [g.models[0], { ...g.models[1]!, techniques: ["feedback", "context"] }, g.models[2]]);
  assert.deepEqual(after.secret, g.secret);
  assert.deepEqual([after.evidence, after.rng], [g.evidence, g.rng]);
});

test("an update is refused, with a reason, when there's no model, nothing to add or no money", () => {
  assert.equal(blocked(knowing(newGame(1), "feedback"), update), "Train a model first.");
  assert.equal(blocked(withModel(30), update), "You haven't finished a technique to add.");
  const ready = knowing(withModel(30), "feedback");
  assert.equal(blocked(ready, update), null);
  assert.equal(blocked({ ...ready, cash: 99 }, update), "Not enough cash.");
  assert.equal(blocked({ ...ready, focus: 0 }, update), "Needs 1 focus.");
  assert.equal(blocked(apply(ready, update), update), "Your best model already has everything you can add.");
});

test("live products gain from an update in the same quarter", () => {
  const selling = apply(withStrengths(knowing(withModel(20), "feedback"), { feedback: "breakthrough" }), { type: "launch", product: "chat" });
  const updated = apply(selling, update);
  assert.equal(quality(updated, "chat"), 25, "an unread technique counts as solid on screen");
  const level = apply(withModel(30), { type: "launch", product: "chat" });
  near(apply(updated, end).revenue, apply(level, end).revenue);
  assert.ok(apply(updated, end).revenue > apply(selling, end).revenue);
});

test("updating is past its use once there is nothing left to learn or add", () => {
  const all = knowing(withModel(30), ...TECHNIQUE_IDS);
  assert.equal(pastItsUse(all, "update"), false);
  const updated = apply(all, update);
  assert.equal(pastItsUse(updated, "update"), true);
  assert.equal(pastItsUse(apply(knowing(withModel(30), "feedback"), update), "update"), false, "there's more to research");
});

test("finishing efficient serving cuts what every product pays to serve customers, from that quarter", () => {
  for (const [strength, cost] of [["breakthrough", 0.1], ["solid", 0.15], ["deadEnd", 0.23]] as const) {
    let g: Game = withStrengths({ ...withModel(frontierAt(1)), cash: 1e4, engineers: 2 }, { serving: strength });
    g = play(g, { type: "launch", product: "api" });
    const closing = (before: Game) => {
      const after = apply(before, end);
      return { after, keeps: (after.cash - before.cash + burn(before)) / after.revenue };
    };
    for (let step = 1; step <= 3; step++) {
      g = apply(g, research("serving"));
      if (step === 3) break;
      const { after, keeps } = closing(g);
      near(keeps, 0.75);
      g = after;
    }
    const { after, keeps } = closing(g);
    near(keeps, 1 - cost);
    // A product launched later pays the same.
    near(closing(apply(after, { type: "launch", product: "chat" })).keeps, 1 - cost);
  }
});

test("runway uses the new serving cost as soon as efficient serving is finished", () => {
  const start = withStrengths({ ...withModel(frontierAt(1)), cash: 1e4 }, { serving: "breakthrough" });
  const g = play(start, { type: "launch", product: "api" }, research("serving"), end, research("serving"), end);
  // The starting team burns $150k.
  near(runway(g), g.cash / (150 - g.revenue * 0.75));
  const done = apply(g, research("serving"));
  near(runway(done), done.cash / (150 - g.revenue * 0.9));
});

test("runway stops counting what a retired product sold last quarter", () => {
  const selling = play({ ...withModel(30), engineers: 2 }, { type: "launch", product: "api" }, { type: "launch", product: "chat" }, end);
  const { api } = selling.history.at(-1)!.sales;
  const one = apply(selling, { type: "retire", product: "chat" });
  near(runway(one), one.cash / (190 - api! * 0.75));
  const none = apply(one, { type: "retire", product: "api" });
  near(runway(none), none.cash / 190);
});

test("efficient serving adds nothing to quality or to revenue, for you or your rivals", () => {
  const g = withStrengths({ ...withModel(20), cash: 1e4, engineers: 2 }, { serving: "breakthrough" });
  const plain = play(g, end, end);
  const done = finish(g, "serving");
  for (const id of ["api", "chat"] as const) {
    assert.deepEqual([quality(done, id), rivalQuality(done, id)], [quality(plain, id), rivalQuality(plain, id)]);
    const sells = (from: Game) => quarterRevenue(apply({ ...from, focus: 3 }, { type: "launch", product: id }));
    assert.equal(sells(done), sells(plain));
  }
  assert.deepEqual(bestModel(trainOut({ ...done, focus: 3 }))!.techniques, [], "it isn't part of a model");
});

test("a reading of efficient serving stands for a serving cost, matching the design at each possible strength", () => {
  assert.deepEqual([1, 5, 10].map(servingCostAt), [0.23, 0.15, 0.1]);
  near(servingCostAt(3), 0.19);
  near(servingCostAt(7.5), 0.125);
  assert.deepEqual([servingCostAt(-4), servingCostAt(16)], [0.23, 0.1], "never outside what is possible");
});

test("what serving will cost stays hidden until efficient serving is finished", () => {
  const seen = (strength: Strength) => {
    const g = withStrengths({ ...withModel(20), cash: 1e4 }, { serving: strength });
    const { secret: _, projects: __, ...rest } = play(g, { type: "launch", product: "api" }, research("serving"), end, research("serving"), end);
    return { ...rest, runway: runway({ ...g, ...rest }) };
  };
  assert.deepEqual(seen("breakthrough"), seen("deadEnd"));
});

/** What an experiment and a run of this size count as, and what a run would, for a company as it stands. */
const countsAs = (g: Game, size: number, modality: Modality = "text") => {
  const ready = { ...rich(g), run: null };
  const [tested, trained] = [apply(ready, testOf(modality, "Attention", size)), apply(ready, atSize(size, modality))];
  return [tested.evidence.at(-1)!.effective, apply(trained, { type: "kill" }).evidence.at(-1)!.effective, effectiveSize(g, size, modality)];
};

test("efficient training makes every experiment and run go further from the quarter it's finished, in every modality", () => {
  for (const [strength, further] of [["breakthrough", 1.75], ["solid", 1.35], ["deadEnd", 1.05]] as const) {
    let g: Game = withStrengths({ ...newGame(calmSeed()), cash: 1e5, quarter: MODALITIES.video.opens }, { training: strength });
    for (let step = 1; step <= 3; step++) {
      for (const counts of countsAs(g, 400)) near(counts, 400);
      g = apply({ ...g, focus: 3 }, research("training"));
      if (step < 3) g = apply(g, end);
    }
    for (const modality of ["text", "image", "audio"] as const) for (const counts of countsAs(g, 400, modality)) near(counts, 400 * further);
    for (const counts of countsAs(g, 1200, "video")) near(counts, 400 * further);
    // Each two researchers past the first two add 20% to what's there already.
    for (const counts of countsAs({ ...g, researchers: 4 }, 400)) near(counts, 400 * 1.2 * further);
    // What comes out follows, and what it costs doesn't.
    const [before, after] = [{ ...g, projects: [] }, g].map((from) => apply(rich(from), atSize(400))) as [Game, Game];
    near(after.secret.run!.final - before.secret.run!.final, PROFILES[g.secret.profiles.text.Attention].slope * Math.log2(further));
    assert.deepEqual([after.run!.rent, after.cash], [before.run!.rent, before.cash]);
  }
});

test("a run already under way gains nothing from efficient training, however it ends", () => {
  const known = withStrengths({ ...newGame(1), cash: 1e5 }, { training: "breakthrough" });
  const done = finish(known, "training").projects;
  // A run plays out within a quarter, so this can only be staged.
  const ends = (seed: number, first: Action["type"], projects: Game["projects"]) => {
    let g = apply({ ...newGame(seed), cash: 1e5, secret: { ...newGame(seed).secret, strengths: known.secret.strengths } }, train);
    g = apply({ ...g, projects }, { type: first } as Action);
    while (g.run) g = apply(g, { type: g.run.spike ? "rollBack" : "continue" });
    return [g.evidence, g.models, g.secret.capabilities];
  };
  for (const [seed, first] of [[calmSeed(), "continue"], [calmSeed(), "kill"], [runWith(true).seed, "rollBack"]] as const) {
    assert.deepEqual(ends(seed, first, done), ends(seed, first, []), first);
  }
});

test("once efficient training is finished, the likely score and the chance of a spike go by the bigger size, and evidence already gathered stays where it was", () => {
  const start = play(withStrengths({ ...newGame(1), cash: 1e5 }, { training: "breakthrough" }), testOf("text", "Attention", 400), end);
  const done = finish(start, "training");
  assert.deepEqual(done.evidence, start.evidence);
  assert.deepEqual(likely(done, effectiveSize(done, 400)), likely(start, 700));
  // Next to what was tried before, the same compute is now a bigger leap: 1,400 is 3.5 times 400.
  near(spikeChance(start, 800), 0.3);
  near(spikeChance(done, 800), 0.3 + (0.2 * Math.log2(3.5 / 2)) / 3);
  // With nothing tried yet there's still a run anyone can start with.
  near(spikeChance(finish(withStrengths({ ...newGame(1), cash: 1e5 }, { training: "breakthrough" }), "training"), 400), 0.3);
});

test("a reading of efficient training stands for how much further a run would go, matching the design at each possible strength", () => {
  assert.deepEqual([1, 5, 10].map(runsFurtherAt), [0.05, 0.35, 0.75]);
  near(runsFurtherAt(3), 0.2);
  near(runsFurtherAt(7.5), 0.55);
  assert.deepEqual([runsFurtherAt(-4), runsFurtherAt(16)], [0.05, 0.75], "never outside what is possible");
});

test("efficient training adds nothing to quality, isn't part of a model, and does nothing for rivals but halve what's left to pay", () => {
  const g = withStrengths({ ...withModel(20), cash: 1e4, engineers: 2 }, { training: "breakthrough" });
  const [plain, done] = [play(g, end, end), finish(g, "training")];
  const adopted: Game = { ...plain, rivalTechniques: [...plain.rivalTechniques, "training"] };
  for (const id of Object.keys(PRODUCTS) as ProductId[]) {
    assert.deepEqual([quality(done, id), rivalQuality(done, id), rivalQuality(adopted, id)], [quality(plain, id), rivalQuality(plain, id), rivalQuality(plain, id)]);
  }
  const sells = (from: Game) => quarterRevenue(apply({ ...from, focus: 3 }, { type: "launch", product: "api" }));
  assert.deepEqual([sells(done), sells(adopted)], [sells(plain), sells(plain)]);
  assert.deepEqual(bestModel(trainOut({ ...done, focus: 3 }))!.techniques, []);
  assert.equal(blocked({ ...done, focus: 3 }, update), "You haven't finished a technique to add.");
  near(plain.cash - apply(plain, research("training")).cash, 50);
  near(adopted.cash - apply(adopted, research("training")).cash, 25);
});

test("until efficient training is finished, nothing a run or an experiment shows depends on how strong it is", () => {
  for (const modality of ["text", "video"] as const) {
    const seen = (strength: Strength, steps: number) => {
      let g: Game = withStrengths({ ...newGame(calmSeed()), cash: 1e5, researchers: 4, quarter: MODALITIES.video.opens }, { training: strength });
      for (let step = 0; step < steps; step++) g = play(g, research("training"), end);
      const tried = apply({ ...g, focus: 9 }, testOf(modality, "Attention", 300));
      const [score, spikes] = [likelyScore(tried, "Attention", effectiveSize(tried, 2400, modality), modality), spikeChance(tried, 2400, modality)];
      const { secret: _, projects: __, ...rest } = play(tried, atSize(2400, modality), { type: "continue" });
      return { rest, score, spikes };
    };
    for (const steps of [0, 1, 2]) assert.deepEqual(seen("breakthrough", steps), seen("deadEnd", steps), `${modality}, ${steps} steps`);
    assert.notDeepEqual(seen("breakthrough", 3), seen("deadEnd", 3), "the test would notice");
  }
});

const effort = (product: ProductId, to: "normal" | "high"): Action => ({ type: "setEffort", product, effort: to });

/** A company level with its rivals, selling the API and Chat on a model that has reasoning effort. */
function reasoningCompany(strength: Strength = "solid"): Game {
  const g = withStrengths({ ...withModel(frontierAt(1)), engineers: 2 }, { reasoning: strength });
  g.models = [{ ...g.models[0]!, techniques: ["reasoning"] }];
  return play(g, { type: "launch", product: "api" }, { type: "launch", product: "chat" });
}

test("reasoning effort can be researched and goes into new models like any other technique", () => {
  const done = apply(finish({ ...newGame(1), cash: 1e5 }, "reasoning"), end);
  assert.deepEqual(bestModel(trainOut(done))!.techniques, ["reasoning"]);
});

test("a product with reasoning effort switches between normal and high for free, as often as you like", () => {
  const broke = { ...reasoningCompany(), focus: 0, cash: 0 };
  const settings = (g: Game) => g.products.map((p) => p.effort);
  assert.deepEqual(settings(broke), ["normal", "normal"], "products launch at normal effort");
  const up = apply(broke, effort("chat", "high"));
  assert.deepEqual([up.focus, up.cash, settings(up)], [0, 0, ["normal", "high"]]);
  assert.equal(blocked(up, effort("chat", "high")), "Chat is already at high effort.");
  assert.deepEqual(apply(up, effort("chat", "normal")), broke, "switching back leaves no trace");
  assert.equal(blocked(play(up, { type: "retire", product: "chat" }), effort("chat", "normal")), "Chat isn't on sale.");
});

test("high effort needs reasoning effort in the model the product would run on", () => {
  const without = apply(withModel(20), { type: "launch", product: "api" });
  assert.equal(blocked(without, effort("api", "high")), "API's model doesn't have reasoning effort yet.");

  // Newer models can score lower. At normal effort the API stays on the old one; at high effort the new one is better.
  const g = apply(withModel(30), { type: "launch", product: "api" });
  g.models.push({ ...g.models[0]!, score: 29, techniques: ["reasoning"] });
  g.secret.capabilities.push(29);
  assert.equal(modelFor(g, "api"), g.models[0]);
  assert.equal(modelFor(apply(g, effort("api", "high")), "api"), g.models[1]);
  g.models[1] = { ...g.models[1]!, score: 27 };
  assert.equal(blocked(g, effort("api", "high")), "API's model doesn't have reasoning effort yet.", "27 + 2.5 doesn't beat 30");
});

test("high effort gives a product half of a reasoning technique's points, and normal effort none", () => {
  const level = 87.5;
  for (const [strength, points] of [["breakthrough", 10], ["solid", 5], ["deadEnd", 1]] as const) {
    const g = reasoningCompany(strength);
    assert.deepEqual([quality(g, "api"), quarterRevenue(g)], [16, level * 2], "having it in the model isn't enough");
    const up = apply(g, effort("api", "high"));
    near(quarterRevenue(up), level + quarterRevenue(apply(withModel(16 + points / 2), { type: "launch", product: "api" })));
    assert.equal(rivalQuality(up, "api"), rivalQuality(g, "api"), "rivals don't follow your setting");
    assert.deepEqual([quality(up, "api"), quality(up, "chat")], [18.5, 16], "without a reading it counts as solid");
    up.projects = [{ technique: "reasoning", steps: 3, worked: 1, readings: [{ value: 2, margin: 4, quarter: 1 }, { value: 8, margin: 2, quarter: 2 }] }];
    assert.equal(quality(up, "api"), 20);
  }
});

test("high effort adds 10 points to one product's serving cost, which cash and runway both use", () => {
  const base = servingCost(newGame(1), "api");
  const g = reasoningCompany();
  const up = apply(g, effort("chat", "high"));
  near(servingCost(up, "chat"), base + 0.1);
  assert.equal(servingCost(up, "api"), base);
  assert.deepEqual([servingCost(g, "api"), servingCost(g, "chat")], [base, base]);

  const closed = apply(up, end);
  const { api, chat } = closed.history.at(-1)!.sales;
  const income = api! * (1 - base) + chat! * (1 - base - 0.1);
  near(closed.cash - up.cash, income - burn(up));
  near(runway(closed), closed.cash / (burn(closed) - income));
  near(runway(apply(closed, effort("chat", "normal"))), closed.cash / (burn(closed) - income - chat! * 0.1));
  near(runway(apply(closed, { type: "retire", product: "chat" })), closed.cash / (burn(closed) - api! * (1 - base)));
});

test("whether high effort pays depends on how strong the technique turned out", () => {
  const gains = (strength: Strength) => {
    const g = reasoningCompany(strength);
    return apply(apply(g, effort("api", "high")), end).cash - apply(g, end).cash;
  };
  assert.ok(gains("breakthrough") > 0, "worth it at half effect only if it's strong");
  assert.ok(gains("solid") < 0);
  assert.ok(gains("deadEnd") < 0);
});

test("switching effort replays, leaves the state it was given alone, and shows nothing of the hidden strength", () => {
  const g = reasoningCompany();
  const saved = structuredClone(g);
  const script = [effort("api", "high"), end, effort("api", "normal"), effort("chat", "high"), end];
  assert.deepEqual(play(g, ...script), play(g, ...script));
  assert.deepEqual(g, saved);

  const shown = (strength: Strength) => {
    const up = apply(reasoningCompany(strength), effort("api", "high"));
    return [quality(up, "api"), rivalQuality(up, "api"), servingCost(up, "api"), modelFor(up, "api"), runway(up)];
  };
  assert.deepEqual(shown("breakthrough"), shown("deadEnd"));
});

test("high effort adds the same 10 points once serving is cheaper", () => {
  const g = withStrengths(reasoningCompany(), { serving: "breakthrough" });
  g.projects = [{ technique: "serving", steps: 3, readings: [], worked: 1 }];
  const up = apply(g, effort("api", "high"));
  near(servingCost(up, "api"), 0.2);
  near(servingCost(up, "chat"), 0.1);
});

test("rivals gain from reasoning effort whatever effort the player's own product runs at", () => {
  const start = withAdoptions({ ...withModel(30), quarter: 5 }, { reasoning: 6 });
  start.models = [{ ...start.models[0]!, techniques: ["reasoning"] }];
  const g = withStrengths(play(start, { type: "launch", product: "chat" }, end), { reasoning: "solid" });
  const high = apply(g, { type: "setEffort", product: "chat", effort: "high" });
  near(rivalQuality(g, "chat"), frontierAt(6) + 1.25);
  assert.equal(rivalQuality(high, "chat"), rivalQuality(g, "chat"));
  // They gain 1.25 either way, against your 2.5 at high effort and nothing at normal.
  const sells = (capability: number) => quarterRevenue(play(withAdoptions({ ...withModel(capability), quarter: 5 }, {}), { type: "launch", product: "chat" }, end));
  near(quarterRevenue(g), sells(30 - 1.25));
  near(quarterRevenue(high), sells(30 + 1.25));
});

test("an update with reasoning effort lets a live product be turned up, and adds nothing until it is", () => {
  const selling = apply({ ...withModel(30), projects: [{ technique: "reasoning", steps: 3, readings: [], worked: 0 }] }, { type: "launch", product: "chat" });
  const high: Action = { type: "setEffort", product: "chat", effort: "high" };
  assert.ok(blocked(selling, high));
  const updated = apply(selling, update);
  assert.equal(quality(updated, "chat"), 30);
  assert.equal(quality(apply(updated, high), "chat"), 32.5);
});

test("rivals with tool use have better coding products, by half of what you could get", () => {
  const g: Game = { ...withModels([40, "tools"]), rivalTechniques: ["tools"] };
  assert.deepEqual((["api", "chat", "cli", "gui"] as const).map((id) => rivalQuality(g, id)), [16, 16, 16 + 1.25, 16 + 2.5]);
});

// --- Images ---------------------------------------------------------------------------

const OPENS = MODALITIES.image.opens;
const imageTest: Action = { type: "test", modality: "image", family: "Recurrent", size: 60 };
const imageTrain: Action = { type: "train", modality: "image", family: "Recurrent", size: 400 };

/** A company in some quarter with a text model that can run every text product, and an image model if it's given a score. */
function withImages(score: number | null, quarter: number = OPENS, capability = score ?? 0): Game {
  const g = { ...withModels([60, "tools"]), quarter, engineers: 8 };
  if (score === null) return g;
  g.models = [...g.models, { modality: "image", family: "Recurrent", score, margin: 2, quarter: OPENS, techniques: [] }];
  g.secret = { ...g.secret, capabilities: [...g.secret.capabilities, capability] };
  return g;
}

test("nobody can work on images before Q1 2021, whatever focus they have, and then anyone can", () => {
  assert.equal(quarterName(OPENS), "Q1 2021");
  const work: Action[] = [imageTest, imageTrain, launch("image")];
  for (const focus of [0, 9]) for (const a of work) {
    const g: Game = { ...newGame(1), cash: 1e5, quarter: OPENS - 1, focus };
    assert.equal(blocked(g, a), a.type === "launch" && !focus ? "Needs 1 focus." : "Nobody can make image models yet.");
  }
  const open = { ...newGame(1), cash: 1e5, quarter: OPENS, focus: 9 };
  assert.deepEqual([imageTest, imageTrain].map((a) => blocked(open, a)), [null, null]);
  assert.equal(blocked(open, launch("image")), "Train an image model first.");
  assert.equal(apply(open, imageTest).evidence[0]!.modality, "image");
});

test("before images open, an image generator isn't among the things left to launch, so it needs no engineer", () => {
  const selling = play({ ...withImages(null, OPENS - 1), focus: 9, cash: 1e5 }, launch("api"), launch("chat"), launch("cli"), launch("gui"));
  assert.deepEqual(unsold(selling), []);
  assert.equal(moreToLaunch(selling), false);
  assert.deepEqual(unsold(apply(selling, end)), ["image"]);
});

test("a headline says that images have opened, once, and names no architecture or market", () => {
  let g: Game = { ...newGame(3), cash: 1e6 };
  while (!g.outcome) g = apply(g, end);
  const said = g.headlines.filter((h) => h.text === openingHeadline("image"));
  assert.deepEqual(said.map((h) => h.quarter), [OPENS]);
  assert.doesNotMatch(said[0]!.text, new RegExp([...FAMILIES, "Enterprise", "Consumer"].join("|"), "i"));
});

test("experiments are useful again when images open, until you sell an image generator", () => {
  const selling = play({ ...withImages(null, OPENS - 1), focus: 9 }, launch("chat"));
  assert.equal(pastItsUse(selling, "test"), true);
  const open = apply(selling, end);
  assert.equal(pastItsUse(open, "test"), false);
  const drawing = { ...withImages(30), products: [...open.products, { id: "image" as const, since: OPENS, effort: "normal" as const }] };
  assert.equal(pastItsUse(drawing, "test"), true);
  assert.equal(pastItsUse(apply(drawing, { type: "retire", product: "image" }), "test"), false);
});

test("image profiles are dealt afresh: each family gets one, and the best at text is the best at images in about one game in three", () => {
  let same = 0;
  const scalers = new Map<string, number>();
  const games = 3000;
  for (let seed = 0; seed < games; seed++) {
    const { text, image } = newGame(seed).secret.profiles;
    assert.equal(new Set(Object.values(image)).size, FAMILIES.length);
    const best = FAMILIES.find((f) => image[f] === "scaler")!;
    scalers.set(best, (scalers.get(best) ?? 0) + 1);
    if (text[best] === "scaler") same++;
  }
  assert.ok(Math.abs(same / games - 1 / 3) < 0.04, `${same} of ${games}`);
  for (const [family, n] of scalers) assert.ok(Math.abs(n / games - 1 / 3) < 0.04, `${family}: ${n}`);
});

test("image work goes by the image profiles, and image rivals start at 10 and gain 3 a quarter", () => {
  const g: Game = { ...newGame(1), cash: 1e5, quarter: OPENS, focus: 9 };
  g.secret = { ...g.secret, profiles: { text: { Recurrent: "plateau", Convolutional: "steady", Attention: "scaler" }, image: { Recurrent: "scaler", Convolutional: "steady", Attention: "plateau" }, audio: { Recurrent: "plateau", Convolutional: "scaler", Attention: "steady" }, video: { Recurrent: "steady", Convolutional: "plateau", Attention: "scaler" } } };
  const big = { ...imageTest, size: 6400 } as Action;
  const readings = Array.from({ length: 200 }, (_, i) => apply({ ...g, rng: i * 7919 }, big).evidence[0]!.reading);
  assert.ok(Math.abs(readings.reduce((a, b) => a + b, 0) / readings.length - 68) < 0.6, "a scaler reaches 5 + 9 x 7 at $6.4M");
  assert.deepEqual([OPENS, OPENS + 1, OPENS + 15].map((q) => frontierAt(q, "image")), [10, 13, 55]);
});

test("the image generator needs an image model and an engineer, and sells to Consumer with 0.7 of the API's demand", () => {
  assert.equal(blocked(withImages(null), launch("image")), "Train an image model first.");
  assert.equal(blocked({ ...withImages(30), engineers: 0 }, launch("image"))!.startsWith("Every product needs an engineer"), true);
  const selling = apply({ ...withImages(frontierAt(OPENS, "image")), engineers: 1 }, launch("image"));
  assert.equal(PRODUCTS.image.market, "Consumer");
  for (const [takeoff, times] of [[OPENS + 1, 1], [OPENS, 3]] as const) {
    const g = { ...selling, secret: { ...selling.secret, hotMarket: "Consumer" as const, takeoff } };
    near(quarterRevenue(g), 350 * 1.05 ** (OPENS - 1) * times * 0.7 * 0.25);
  }
});

test("an image model adds 3 points to Chat and GUI coding while it's level with the best image rival or better, and only then", () => {
  const rival = frontierAt(OPENS, "image");
  const gain = (g: Game) => MODALITIES.text.products.map((id) => quality(g, id)! - quality(withImages(null, g.quarter), id)!);
  assert.deepEqual(gain(withImages(rival - 0.1)), [0, 0, 0, 0, 0]);
  assert.deepEqual(gain(withImages(rival)), [0, 3, 0, 3, 0], "Chat and GUI coding");
  assert.deepEqual(gain(withImages(rival, OPENS + 1)), [0, 0, 0, 0, 0], "gone once rivals pull ahead");
  assert.deepEqual(gain(withImages(rival + 3, OPENS + 1)), [0, 3, 0, 3, 0], "and back with a better model");
  assert.equal(quality(withImages(rival), "image"), rival, "it does nothing for its own product");
});

test("on screen the lift goes by the image model's benchmark score, while sales go by what it can really do", () => {
  const rival = frontierAt(OPENS, "image");
  const chat = (score: number | null, capability?: number) => {
    const g = apply(withImages(score, OPENS, capability), launch("chat"));
    return { shown: quality(g, "chat")!, sold: quarterRevenue(g) };
  };
  const none = chat(null), lifted = chat(rival, rival), flattered = chat(rival, rival - 1), unlucky = chat(rival - 1, rival);
  assert.deepEqual([lifted, flattered, unlucky].map((c) => c.shown - none.shown), [3, 3, 0]);
  assert.ok(lifted.sold > none.sold);
  near(flattered.sold, none.sold);
  near(unlucky.sold, lifted.sold);
});

/** A company with an image model and a text model that has these techniques, all of them solid, and shared foundations of some strength finished or not. */
function sharing(strength: Strength | null, ...techniques: TechniqueId[]): Game {
  const g = withImages(40);
  const text = { modality: "text", family: "Attention", score: 90, margin: 2, quarter: 1, techniques } satisfies Model;
  return {
    ...g, cash: 1e5, models: [...g.models, text], projects: strength ? [{ technique: "shared", steps: 3, readings: [], worked: 0 }] : [],
    secret: {
      ...g.secret, capabilities: [...g.secret.capabilities, 90],
      strengths: { feedback: "solid", context: "solid", tools: "solid", reasoning: "solid", serving: "solid", training: "solid", shared: strength ?? "solid" },
    },
  };
}

test("shared foundations gives products beyond text a share of what the techniques in the best text model are worth", () => {
  const image = (g: Game) => quality(g, "image")!;
  const without = image(sharing(null, "feedback", "context"));
  for (const [strength, share] of [["breakthrough", 0.8], ["solid", 0.4], ["deadEnd", 0.05]] as const) near(image(sharing(strength, "feedback", "context")), without + share * 10);
  near(image(sharing("solid", "feedback", "context", "tools")), without + 0.4 * 15);
  near(image(sharing("solid", "feedback", "reasoning")), without + 0.4 * 5);
  near(image(sharing("solid")), without);
  assert.equal(quality(sharing("breakthrough", "feedback"), "chat"), quality(sharing(null, "feedback"), "chat"), "text's own products gain nothing from it");
  const started: Game = { ...sharing("breakthrough", "feedback"), projects: [{ technique: "shared", steps: 2, readings: [], worked: 0 }] };
  near(image(started), without);
});

test("what shared foundations adds to sales goes by what text's techniques are really worth, and what's shown by their readings", () => {
  const sells = (g: Game) => quarterRevenue(apply(g, launch("image")));
  const solid = sharing("breakthrough", "feedback"), strong = withStrengths(solid, { feedback: "breakthrough" });
  assert.ok(sells(solid) > sells(sharing(null, "feedback")));
  assert.ok(sells(strong) > sells(solid));
  assert.equal(quality(strong, "image"), quality(solid, "image"), "no reading says so");
});

test("shared foundations opens in Q1 2022 at $2M a step, and rivals never have it", () => {
  const early = { ...newGame(1), cash: 1e5, quarter: C.sharedFrom - 1 };
  assert.ok(!openTechniques(early).includes("shared"));
  assert.equal(blocked(early, research("shared")), "Nobody can research shared foundations yet.");
  const opened = apply(early, end);
  assert.equal(quarterName(opened.quarter), "Q1 2022");
  assert.equal(opened.headlines.filter((h) => h.text === SHARED_OPENS).length, 1);
  near(opened.cash - apply(opened, research("shared")).cash, 2000);
  let g = opened;
  while (!g.outcome) g = apply({ ...g, cash: 1e5 }, end);
  assert.ok(!g.rivalTechniques.includes("shared"));
});

test("someone who has finished everything else has research to do again once shared foundations opens", () => {
  const all = { ...knowing(newGame(1), ...EARLY_TECHNIQUE_IDS), cash: 1e5 };
  assert.ok(pastItsUse({ ...all, quarter: C.sharedFrom - 1 }, "research"));
  assert.ok(!pastItsUse({ ...all, quarter: C.sharedFrom }, "research"));
});

test("shared foundations is as likely to be any strength, whatever the others are", () => {
  const count = { breakthrough: 0, solid: 0, deadEnd: 0 };
  for (let seed = 0; seed < 3000; seed++) count[newGame(seed).secret.strengths.shared]++;
  for (const n of Object.values(count)) assert.ok(Math.abs(n / 3000 - 1 / 3) < 0.04, `${n} of 3,000`);
});

test("of the techniques there are from the start, only efficient serving and efficient training do anything for the image generator", () => {
  const known: Game = { ...withStrengths(withImages(null), { serving: "breakthrough" }), cash: 1e5, focus: 20, projects: EARLY_TECHNIQUE_IDS.map((technique) => ({ technique, steps: 3, readings: [], worked: 0 })) };
  let g = apply(known, imageTrain);
  assert.deepEqual(g.run!.techniques, []);
  while (g.run) g = apply(g, { type: g.run.spike ? "rollBack" : "continue" });
  g = apply(g, launch("image"));
  assert.equal(quality(g, "image"), bestModel(g, "image")!.score);
  assert.equal(rivalQuality({ ...g, rivalTechniques: [...TECHNIQUE_IDS] }, "image"), frontierAt(OPENS, "image"));
  assert.equal(servingCost(g, "image"), 0.1);
  assert.equal(blocked(g, effort("image", "high")), "Image generator gains nothing from reasoning effort.");
  const updated = apply({ ...g, models: g.models.map((m) => ({ ...m, techniques: [] })) }, update);
  assert.deepEqual(updated.models.map((m) => m.techniques.length), [4, 0], "an update goes to the text model");
});

test("until the end, how architectures scale at images changes nothing a player can see but image readings", () => {
  const seen = (image: Game["secret"]["profiles"]["image"]) => {
    let g: Game = { ...withImages(null, OPENS - 1), cash: 1e5, focus: 9 };
    g.secret = { ...g.secret, profiles: { ...g.secret.profiles, image } };
    g = play(g, launch("chat"), end, imageTest, end);
    const { secret: _, evidence, ...shown } = g;
    return { ...shown, evidence: evidence.map((e) => ({ ...e, reading: 0 })) };
  };
  assert.deepEqual(seen({ Recurrent: "scaler", Convolutional: "steady", Attention: "plateau" }), seen({ Recurrent: "plateau", Convolutional: "scaler", Attention: "steady" }));
});

// --- Audio and video ------------------------------------------------------------------------

const [AUDIO, VIDEO] = [MODALITIES.audio.opens, MODALITIES.video.opens];
const testOf = (modality: Modality, family: Family = "Recurrent", size = 600): Action => ({ type: "test", modality, family, size });
const trainOf = (modality: Modality): Action => ({ type: "train", modality, family: "Recurrent", size: 1200 });

/** A company in some quarter with a text model that can run every text product, and models of other modalities with the scores given. */
function withKinds(quarter: number, scores: Partial<Record<Modality, number>>): Game {
  const g: Game = { ...withModels([60, "tools"]), quarter, engineers: 12, focus: 20, cash: 1e5 };
  for (const [modality, score] of Object.entries(scores) as [Modality, number][]) {
    g.models = [...g.models, { modality, family: "Recurrent", score, margin: 2, quarter, techniques: [] }];
    g.secret = { ...g.secret, capabilities: [...g.secret.capabilities, score] };
  }
  return g;
}

test("audio opens in Q1 2022 and video in Q1 2023, each with a headline that names no architecture or market", () => {
  assert.deepEqual([AUDIO, VIDEO].map(quarterName), ["Q1 2022", "Q1 2023"]);
  let g: Game = { ...newGame(3), cash: 1e6 };
  while (!g.outcome) g = apply(g, end);
  for (const [modality, opens, product] of [["audio", AUDIO, "voice"], ["video", VIDEO, "studio"]] as const) {
    for (const a of [testOf(modality), trainOf(modality), launch(product)]) {
      assert.equal(blocked(withKinds(opens - 1, {}), a), `Nobody can make ${modality} models yet.`);
      assert.equal(blocked(withKinds(opens, {}), a), a.type === "launch" ? `Train ${modality === "audio" ? "an" : "a"} ${modality} model first.` : null);
    }
    const said = g.headlines.filter((h) => h.text === openingHeadline(modality));
    assert.deepEqual(said.map((h) => h.quarter), [opens]);
    assert.doesNotMatch(said[0]!.text, new RegExp([...FAMILIES, "Enterprise", "Consumer"].join("|"), "i"));
    assert.deepEqual([opens, opens + 1].map((q) => frontierAt(q, modality)), [10, 13]);
  }
});

test("audio and video each deal the profiles again, apart from each other and from text and images", () => {
  const kinds = ["text", "image", "audio", "video"] as const;
  const games = 3000;
  const same = new Map<string, number>();
  for (let seed = 0; seed < games; seed++) {
    const { profiles } = newGame(seed).secret;
    const best = kinds.map((m) => {
      assert.equal(new Set(Object.values(profiles[m])).size, FAMILIES.length);
      return FAMILIES.find((f) => profiles[m][f] === "scaler")!;
    });
    kinds.forEach((a, i) => kinds.slice(i + 1).forEach((b, j) => {
      if (best[i] === best[i + 1 + j]) same.set(`${a} and ${b}`, (same.get(`${a} and ${b}`) ?? 0) + 1);
    }));
  }
  assert.equal(same.size, 6);
  for (const [pair, n] of same) assert.ok(Math.abs(n / games - 1 / 3) < 0.04, `${pair} agree in ${n} of ${games}`);
});

test("old seeds keep the image architectures and second takeoff they had before audio and video", () => {
  // Recorded before audio and video were added.
  const before = [
    [1, ["scaler", "plateau", "steady"], 24],
    [2, ["scaler", "plateau", "steady"], 23],
    [7, ["scaler", "plateau", "steady"], 28],
    [42, ["plateau", "scaler", "steady"], 23],
    [123456, ["steady", "plateau", "scaler"], 23],
  ] as const;
  for (const [seed, image, second] of before) {
    const { secret } = newGame(seed);
    assert.deepEqual([FAMILIES.map((f) => secret.profiles.image[f]), secret.secondTakeoff], [[...image], second]);
  }
});

test("old seeds keep every date and architecture they had before efficient training, though strengths are dealt again", () => {
  // Recorded before efficient training was added: both takeoffs, the shortage, and when rivals adopt each of the first five techniques.
  const five = ["feedback", "context", "reasoning", "tools", "serving"] as const;
  const before: [seed: number, ...dates: number[]][] = [
    [1, 14, 24, 15, 13, 8, 14, 11, 14],
    [2, 11, 23, 19, 13, 8, 10, 10, 11],
    [7, 12, 28, 15, 14, 15, 6, 7, 16],
    [42, 12, 23, 23, 14, 14, 6, 15, 13],
    [123456, 9, 23, 22, 9, 14, 10, 10, 16],
  ];
  for (const [seed, ...dates] of before) {
    const { secret } = newGame(seed);
    assert.deepEqual([secret.takeoff, secret.secondTakeoff, secret.shortage, ...five.map((t) => secret.adoptions[t])], dates, `seed ${seed}`);
  }
  // The same for 2,000 seeds, with the main dice, the architectures and the first market to take off, as one checksum.
  const truths = Array.from({ length: 2000 }, (_, seed) => {
    const { rng, secret: s } = newGame(seed);
    return [rng, MODALITY_IDS.map((m) => FAMILIES.map((f) => s.profiles[m][f])), s.hotMarket, s.takeoff, s.secondTakeoff, s.shortage, five.map((t) => s.adoptions[t])];
  });
  assert.equal(createHash("sha256").update(JSON.stringify(truths)).digest("hex"), "b74b0343b3969488bc514376503b9a0b5334547fc54a5d863d70e54ff1358aee");
});

test("video needs three times text's compute to get as far, in experiments and in training, and audio needs no more", () => {
  const capability = (modality: Modality, size: number) => {
    const g = withKinds(VIDEO, {});
    const profile = { Recurrent: "scaler", Convolutional: "steady", Attention: "plateau" } as const;
    g.secret = { ...g.secret, profiles: { text: profile, image: profile, audio: profile, video: profile } };
    const tested = apply(g, testOf(modality, "Recurrent", size));
    const trained = apply(g, { type: "train", modality, family: "Recurrent", size });
    near(tested.cash, g.cash - rentFor(g, size));
    return [tested.evidence[0]!.effective, tested.evidence[0]!.reading, trained.secret.run!.final];
  };
  assert.deepEqual(capability("video", 1200), capability("text", 400));
  assert.deepEqual(capability("audio", 400), capability("text", 400));
});

test("the voice assistant and the video studio need a model of their own and an engineer, and have 0.5 and 1.5 of the API's demand", () => {
  for (const [modality, product, market, demand] of [["audio", "voice", "Consumer", 0.5], ["video", "studio", "Enterprise", 1.5]] as const) {
    const { opens } = MODALITIES[modality];
    const ready = withKinds(opens, { [modality]: frontierAt(opens, modality) });
    assert.match(blocked({ ...ready, engineers: 0 }, launch(product))!, /^Every product needs an engineer/);
    assert.equal(PRODUCTS[product].market, market);
    const g = apply({ ...ready, engineers: 1 }, launch(product));
    g.secret = { ...g.secret, hotMarket: market, takeoff: opens + 1 };
    near(quarterRevenue(g), 350 * 1.05 ** (opens - 1) * demand * 0.25);
  }
});

test("an audio model that keeps up with its rivals adds 3 points to Chat on top of what images add, and video adds nothing", () => {
  const gain = (scores: Partial<Record<Modality, number>>) =>
    MODALITIES.text.products.map((id) => quality(withKinds(VIDEO, scores), id)! - quality(withKinds(VIDEO, {}), id)!);
  const level = (m: Modality) => frontierAt(VIDEO, m);
  assert.deepEqual(gain({ audio: level("audio") }), [0, 3, 0, 0, 0]);
  assert.deepEqual(gain({ audio: level("audio") - 0.1 }), [0, 0, 0, 0, 0]);
  assert.deepEqual(gain({ audio: level("audio"), image: level("image") }), [0, 6, 0, 3, 0]);
  assert.deepEqual(gain({ video: 90 }), [0, 0, 0, 0, 0]);
});

test("selling in two modalities is easy, and each one past that takes 6 points off everything, on screen and in what sells", () => {
  const ready = withKinds(C.quarters, { image: 40, audio: 40, video: 40 });
  const selling = (...products: ProductId[]) => play(ready, ...products.map(launch));
  const cost = (g: Game) => quality(ready, "api")! - quality(g, "api")!;
  assert.deepEqual([
    selling("api"), selling("api", "chat", "cli", "gui"), selling("api", "image"), selling("api", "image", "voice"), selling("api", "image", "voice", "studio"),
  ].map(cost), [0, 0, 0, 6, 12]);
  const three = selling("api", "image", "voice");
  assert.equal(cost(apply(three, { type: "retire", product: "voice" })), 0, "it goes by what's on sale, so retiring one undoes it");
  assert.equal(spreadThin(three), 6);
  const [two, spread] = [selling("api", "image"), three].map((g) => productRevenue(g, g.products[0]!) / (1 + engineerBoost(spareEngineers(g))));
  assert.ok(spread! < two! * 0.95, `the API sells ${spread} against ${two}`);
  assert.equal(rivalQuality(three, "api"), rivalQuality(ready, "api"), "it's nothing to rivals");
  assert.equal(valuation({ ...three, revenue: 0 }), valuation({ ...ready, revenue: 0 }), "and investors go by the benchmark");
});

// --- The likely score -----------------------------------------------------------------------

/** A reading of Attention at text, unless told otherwise. */
const readingOf = (effective: number, reading: number, more: Partial<Evidence> = {}): Evidence =>
  ({ kind: "test", modality: "text", family: "Attention", effective, size: effective, cost: effective, reading, margin: 2, quarter: 1, ...more });
const having = (...evidence: Evidence[]): Game => ({ ...newGame(1), evidence });
const likely = (g: Game, effective: number) => likelyScore(g, "Attention", effective)!;

test("there's no likely score without evidence for that architecture in that modality", () => {
  const g = having(readingOf(100, 20));
  assert.equal(likelyScore(newGame(1), "Attention", 400), null);
  assert.equal(likelyScore(g, "Recurrent", 400), null);
  assert.equal(likelyScore(g, "Attention", 400, "image"), null);
  assert.ok(likelyScore(g, "Attention", 400));
});

test("with evidence at one size, the likely score rises by a middling 6 a doubling, and its range is narrowest at that size and widens either side", () => {
  const g = having(readingOf(400, 30));
  near(likely(g, 400).score, 30);
  near(likely(g, 1600).score, 42);
  near(likely(g, 200).score, 24);
  const margins = [400, 800, 1600, 3200, 6400].map((size) => likely(g, size).margin);
  for (const [i, m] of margins.entries()) if (i) assert.ok(m > margins[i - 1]! + 0.9, margins.join());
  near(likely(g, 100).margin, likely(g, 1600).margin);
  // Two readings of one size say more about that size, but hardly more about any other.
  assert.ok(likely(having(readingOf(400, 30), readingOf(400, 30)), 6400).margin > 0.95 * margins[4]!);
});

test("evidence at a second size narrows the range, more so the further apart the two are, and shows how steeply it climbs", () => {
  const one = having(readingOf(50, 10));
  const close = having(readingOf(50, 10), readingOf(100, 19));
  const apart = having(readingOf(50, 10), readingOf(800, 46));
  for (const size of [1600, 6400]) {
    const [a, b, c] = [one, close, apart].map((g) => likely(g, size).margin) as [number, number, number];
    assert.ok(a > b && b > c, `${size}: ${[a, b, c].join()}`);
  }
  // It gained 9 a doubling, which one size alone couldn't have shown.
  assert.ok(likely(apart, 1600).score > 53 && likely(apart, 1600).score < 55.1);
  assert.ok(likely(having(readingOf(800, 46)), 1600).score < 53);
});

test("each piece of evidence counts by its margin, a run is less telling than an experiment as sharp, and the range is never narrower than a run's own luck", () => {
  const at400 = (...more: Evidence[]) => likely(having(readingOf(400, 30), ...more), 400);
  const [sharp, vague] = [2, 8].map((margin) => at400(readingOf(400, 40, { margin }))) as [{ score: number; margin: number }, { score: number; margin: number }];
  near(sharp.score, 35);
  assert.ok(vague.score > 30 && vague.score < 31);
  assert.ok(sharp.margin < vague.margin && vague.margin < at400().margin);
  const run = at400(readingOf(400, 40, { kind: "run" }));
  assert.ok(run.score > vague.score && run.score < sharp.score);
  // An unfinished run is weighed as a run, by the margin of its last forecast.
  const [late, early] = [3, 8].map((margin) => at400(readingOf(400, 40, { kind: "unfinished", margin })).score) as [number, number];
  assert.ok(run.score > late && late > early && early > 30, [run.score, late, early].join());
  // The luck of a run is ±3 and its score is read to ±2, however much is known.
  const certain = at400(...Array<Evidence>(5000).fill(readingOf(400, 30)));
  assert.ok(certain.margin > Math.hypot(3, 2) && certain.margin < Math.hypot(3, 2) + 0.01);
});

test("about two finished runs in three score inside the likely range when no spike hits, for the evidence a real player has", () => {
  // What a player tends to know of an architecture before a run. All of it is played for real, then scaled up from.
  const tried = (size: number) => (g: Game) => apply(g, { type: "test", family: "Attention", size });
  const ran = (size: number) => (g: Game) => trainOut(g, size);
  const killed = (size: number) => (g: Game) => play(g, { ...train, size } as Action, { type: "kill" });
  const histories = {
    "one cheap experiment": [tried(50)], "one bigger experiment": [tried(200)],
    "two sizes": [tried(30), tried(120)], "three sizes": [tried(30), tried(100), tried(300)],
    "an experiment and a run": [tried(50), ran(400)], "an experiment and a run killed early": [tried(50), killed(400)],
    "two runs": [ran(400), ran(1000)],
  };
  const all = { inside: 0, runs: 0 };
  // Every game has a seed of its own, so that no one lucky seed counts many times over.
  let seed = 0;
  for (const [name, history] of Object.entries(histories)) {
    const here = { inside: 0, runs: 0 };
    for (const size of [400, 1000, 4000]) {
      for (let i = 0; i < 600; i++) {
        let g: Game = { ...newGame(++seed), cash: 1e6, focus: 99 };
        for (const learn of history) g = learn(g);
        const { score, margin } = likely(g, effectiveSize(g, size));
        g = apply(g, { ...train, size } as Action);
        if (g.secret.run!.spikeAt !== null) continue;
        while (g.run) g = apply(g, { type: "continue" });
        here.runs++;
        if (Math.abs(g.lastRun!.score! - score) <= margin) here.inside++;
      }
    }
    const share = here.inside / here.runs;
    assert.ok(share > 0.58 && share < 0.78, `${name}: ${share}`);
    all.inside += here.inside;
    all.runs += here.runs;
  }
  const share = all.inside / all.runs;
  assert.ok(share > 0.63 && share < 0.71, `${share} of ${all.runs}`);
});

test("the climb is a guess of 6 a doubling until evidence at sizes far enough apart counts for more, and is what the likely score goes by", () => {
  const climbs = (...evidence: Evidence[]) => climb(having(...evidence), "Attention")!;
  assert.equal(climb(newGame(1), "Attention"), null);
  assert.equal(climb(having(readingOf(100, 20)), "Recurrent"), null);
  assert.equal(climb(having(readingOf(100, 20)), "Attention", "image"), null);
  assert.deepEqual(climbs(readingOf(50, 22)), { gain: 6, margin: 3, measured: false });
  assert.equal(climbs(readingOf(50, 22), readingOf(50, 24)).measured, false, "twice at one size shows nothing");
  assert.equal(climbs(readingOf(50, 22), readingOf(60, 23)).measured, false, "nor do sizes this close");
  assert.equal(climbs(readingOf(50, 22), readingOf(100, 25)).measured, true);

  // The one that looks best small gains 3 a doubling, which a run at a second size is enough to show.
  const flat = climbs(readingOf(50, 22), readingOf(400, 31, { kind: "run" }));
  assert.ok(flat.measured && flat.gain > 3 && flat.gain < 4 && flat.margin < 1.5, JSON.stringify(flat));
  const steep = climbs(readingOf(50, 5), readingOf(200, 23));
  assert.ok(steep.gain - steep.margin > flat.gain + flat.margin, "and it can be told from one that gains 9");
  const g = having(readingOf(50, 5), readingOf(200, 23));
  near(likely(g, 1600).score - likely(g, 800).score, steep.gain);
});

test("about two climbs in three are really within the margin they're shown with, whichever profile an architecture has", () => {
  let [inside, all] = [0, 0];
  for (let seed = 1; seed <= 1500; seed++) {
    let g: Game = { ...newGame(seed), cash: 1e6, focus: 99 };
    for (const size of [50, 200]) g = apply(g, { type: "test", family: "Attention", size });
    const { gain, margin } = climb(g, "Attention")!;
    const really = trueCapability(g.secret.profiles.text.Attention, 100) - trueCapability(g.secret.profiles.text.Attention, 50);
    all++;
    if (Math.abs(gain - really) <= margin) inside++;
  }
  assert.ok(inside / all > 0.62 && inside / all < 0.78, `${inside / all}`);
});

test("the likely score is the same whatever the hidden truth is, given the same evidence", () => {
  const g = having(readingOf(50, 10), readingOf(400, 25, { kind: "run" }));
  const seen = (seed: number) => likely({ ...g, secret: newGame(seed).secret }, 1000);
  assert.ok(new Set([1, 2, 3, 4, 5, 6].map((seed) => newGame(seed).secret.profiles.text.Attention)).size > 1, "they differ");
  for (const seed of [2, 3, 4, 5, 6]) assert.deepEqual(seen(seed), seen(1));
});

// --- Agents ------------------------------------------------------------------------------

const AGENTS: number = PRODUCTS.agents.opens;

/** A company in Q1 2024 with a model that scores this much and has these techniques. */
const withAgents = (score = 60, techniques: TechniqueId[] = ["tools", "reasoning"], quarter = AGENTS): Game =>
  ({ ...withModels([score, ...techniques]), quarter, engineers: 12, focus: 20, cash: 1e5 });

test("agents need one model with tool use, reasoning effort and a score of 55, and say which of those is missing", () => {
  const why = (...models: Parameters<typeof withModels>) => blocked({ ...withModels(...models), quarter: AGENTS }, launch("agents"));
  assert.equal(why([55, "tools", "reasoning"]), null);
  assert.equal(why([54.9, "tools", "reasoning"]), "Needs a score of at least 55 from a model that has tool use and reasoning effort.");
  assert.equal(why([60, "tools"]), "Needs a model that has reasoning effort as well as tool use. Your score is high enough.");
  assert.equal(why([60, "reasoning"]), "Needs a model that has tool use as well as reasoning effort. Your score is high enough.");
  assert.equal(why([60, "feedback"]), "Needs a model that has tool use and reasoning effort. Your score is high enough.");
  assert.equal(why([40, "tools"]), "Needs a model that has reasoning effort as well as tool use, and scores at least 55.");
  assert.equal(why([40]), "Needs a model that has tool use and reasoning effort, and scores at least 55.");
  assert.equal(why(), "Needs a model that has tool use and reasoning effort, and scores at least 55.");
  assert.equal(why([60], [40, "tools", "reasoning"]), "Needs one model that has tool use and reasoning effort, and scores at least 55. Yours each do only part of that.");
  assert.equal(why([60, "tools"], [40, "reasoning"]), "Needs one model that has tool use and reasoning effort, and scores at least 55. Yours each do only part of that.");
  assert.equal(why([40, "tools"], [40, "reasoning"]), "Needs one model that has tool use and reasoning effort, and scores at least 55. Yours each do only part of that.");
});

test("nobody can sell agents before Q1 2024, and until then they aren't among the things left to launch", () => {
  assert.equal(quarterName(AGENTS), "Q1 2024");
  const early = withAgents(60, ["tools", "reasoning"], AGENTS - 1);
  assert.equal(blocked(early, launch("agents")), "Nobody can make agents yet.");
  assert.equal(unsold(early).includes("agents"), false);
  assert.deepEqual([unsold(apply(early, end)).includes("agents"), blocked(apply(early, end), launch("agents"))], [true, null]);
  // A new model that's no use for anything but agents isn't put to use until then.
  const trained = (quarter: number) => {
    const g = withAgents(99, ["tools", "feedback", "context"], quarter);
    g.projects = (["tools", "reasoning"] as const).map((technique) => ({ technique, steps: 3, readings: [], worked: 1 }));
    g.secret = { ...g.secret, profiles: { ...g.secret.profiles, text: { Recurrent: "plateau", Convolutional: "steady", Attention: "scaler" } } };
    return trainOut(g, 8000).lastRun!;
  };
  assert.ok(trained(AGENTS).score! >= 55);
  assert.deepEqual([AGENTS - 1, AGENTS].map((quarter) => trained(quarter).adopted), [false, true]);
});

test("a headline in Q1 2024 says that agents have arrived, once, and uses none of the game's dice", () => {
  let g: Game = { ...newGame(3), cash: 1e6 };
  while (!g.outcome) g = apply(g, end);
  const said = g.headlines.filter((h) => h.text === AGENTS_ARRIVE);
  assert.deepEqual(said.map((h) => h.quarter), [AGENTS]);
  assert.doesNotMatch(AGENTS_ARRIVE, new RegExp([...FAMILIES, "Enterprise", "Consumer"].join("|"), "i"));
  // Recorded before there were agents.
  assert.equal(g.rng, -135458691);
});

test("agents take three times the compute of anything else for the same sales, and no more money", () => {
  const g = withUsage(apply(withAgents(), launch("agents")), 0.1);
  const sold = apply(g, end), { revenue, need } = sold.history.at(-1)!;
  assert.ok(revenue > 0);
  near(need!, revenue * 0.25 * 3 * 1.1 ** 4);
  near(sold.cash - g.cash, revenue * 0.75 - burn(g));
  // Beside the API, they take three times as much for each dollar.
  const both = apply(apply(g, launch("api")), end).history.at(-1)!;
  near(both.need!, (both.sales.api! + both.sales.agents! * 3) * 0.25 * 1.1 ** 4);
});

test("agents lose the same share of their sales as everything else when there isn't enough compute, and dropping them brings the rest back", () => {
  const g = withUsage(play(withAgents(), launch("api"), launch("chat"), launch("agents")), 0.1);
  const wanted = apply(g, end).history.at(-1)!;
  const short = apply(apply(g, experiment(poolLeft(g) - wanted.need! / 2)), end).history.at(-1)!;
  near(short.turnedAway!, 0.5);
  for (const id of ["api", "chat", "agents"] as const) near(short.sales[id]!, wanted.sales[id]! / 2);
  // What the player is told before that goes by the same rule.
  const seen = { ...apply(g, end), focus: 9 };
  near(shortfall(seen, poolLeft(seen) - needFor(seen) / 2).share, 0.5);
  const without = apply(seen, { type: "retire", product: "agents" });
  near(needFor(seen) - needFor(without), seen.history.at(-1)!.sales.agents! * 0.25 * 3 * 1.1 ** 4);
});

test("your own machines cover the share of agents' bill that they cover of the compute agents take", () => {
  const g = withUsage(apply(withMachines(withAgents(), AGENTS - 1), launch("agents")), 0.1);
  const { need, saved, revenue } = apply(g, end).history.at(-1)!;
  assert.ok(need! > 250, "more than the machines can serve");
  near(saved, revenue * 0.25 * (250 / need!));
  const plenty = withMachines(g, ...Array<number>(29).fill(AGENTS - 1));
  near(apply(plenty, end).history.at(-1)!.saved, revenue * 0.25);
});

test("agents sell to Enterprise with 1.2 of the API's demand, and take a takeoff and spare engineers as any product does", () => {
  assert.equal(PRODUCTS.agents.market, "Enterprise");
  // Tool use is all they get by themselves, so with a dead end this is level with a rival that has nothing.
  const level = withStrengths(withAgents(frontierAt(AGENTS)), { tools: "deadEnd" });
  level.secret = { ...level.secret, capabilities: [frontierAt(AGENTS) - 1] };
  for (const [takeoff, times] of [[AGENTS + 1, 1], [AGENTS, 3]] as const) for (const [engineers, boost] of [[1, 1], [2, 1.25], [3, 1.5], [9, 1.5]] as const) {
    const g = apply({ ...level, engineers }, launch("agents"));
    near(quarterRevenue({ ...g, secret: { ...g.secret, hotMarket: "Enterprise", takeoff } }), 350 * 1.05 ** (AGENTS - 1) * times * 1.2 * 0.25 * boost);
  }
  assert.ok(blocked({ ...level, engineers: 0 }, launch("agents"))!.startsWith("Every product needs an engineer"));
});

test("agents get all of tool use, and half of longer context and of reasoning effort at high effort, and rivals half of each", () => {
  const g = apply(withAgents(60, ["tools", "reasoning"]), launch("agents"));
  // Without a reading each counts as solid, which is 5 points.
  assert.equal(quality(g, "agents"), 65);
  assert.equal(quality(apply(g, effort("agents", "high")), "agents"), 67.5);
  assert.equal(quality(apply(withAgents(60, ["tools", "reasoning", "context", "feedback"]), launch("agents")), "agents"), 67.5);
  const rivals = (...rivalTechniques: TechniqueId[]) => rivalQuality({ ...g, rivalTechniques }, "agents") - frontierAt(AGENTS);
  assert.deepEqual([rivals("tools"), rivals("context"), rivals("reasoning"), rivals("feedback"), rivals("serving")], [2.5, 1.25, 1.25, 0, 0]);
  const sells = (strength: Strength, change: (g: Game) => Game = (g) => g) => quarterRevenue(change(withStrengths(g, { tools: strength, reasoning: strength })));
  assert.ok(sells("breakthrough") > sells("deadEnd"));
  assert.ok(sells("solid", (g) => apply(g, effort("agents", "high"))) > sells("solid"));
  assert.ok(sells("solid", (g) => ({ ...g, rivalTechniques: ["tools"] })) < sells("solid"));
});

test("agents belong to text, so selling them beside one other modality spreads nobody thin", () => {
  const g = play({ ...withKinds(AGENTS, { image: 90, audio: 90, video: 90 }), models: withKinds(AGENTS, { image: 90, audio: 90, video: 90 }).models.map((m, i) => (i ? m : { ...m, techniques: ["tools", "reasoning"] })) }, launch("agents"));
  assert.equal(spreadThin(apply(play(g, launch("api")), launch("image"))), 0);
  // Every other kind of model is well ahead here, and none of them does anything for agents.
  assert.equal(quality(g, "agents"), 65);
});

test("the same seed and actions still replay with agents on sale, and no action changes the state it was given", () => {
  const script: Action[] = [launch("agents"), launch("api"), effort("agents", "high"), end, experiment(9000), end, { type: "retire", product: "agents" }, end];
  const start = withAgents(), saved = structuredClone(start);
  let g = start;
  for (const a of script) {
    const before = structuredClone(g), next = apply(g, a);
    assert.deepEqual(g, before, a.type);
    g = next;
  }
  assert.deepEqual(start, saved);
  assert.deepEqual(g, play(withAgents(), ...script));
});

test("until a quarter ends, nothing a player can see depends on how much compute agents will use", () => {
  const start = play({ ...withMachines(withAgents(), AGENTS - 2), focus: 9 }, launch("agents"));
  for (const g of [start, { ...apply({ ...start, secret: { ...start.secret } }, end), focus: 9 }]) {
    const [slow, fast] = [0.06, 0.14].map((rate) => shownOfServing(withUsage(g, rate)));
    assert.deepEqual(slow, fast, quarterName(g.quarter));
  }
});

// --- The headquarters ---------------------------------------------------------------------

const hq: Action = { type: "headquarters" };
const loaded = (quarter: number, change: Partial<Game> = {}): Game => ({ ...newGame(1), quarter, cash: 1e5, focus: 9, ...change });

test("a headquarters goes up one stage at a time, each opening the quarter after it's paid for", () => {
  const start = loaded(C.headquartersFrom);
  assert.match(blocked(loaded(C.headquartersFrom - 1), hq)!, /until Q1 2024/);
  const lobby = apply(start, hq);
  assert.deepEqual([start.cash - lobby.cash, start.focus - lobby.focus, stagesOpen(lobby)], [6000, 1, 0]);
  assert.equal(burn(lobby), burn(start), "it costs nothing to run until it opens");
  assert.match(blocked(lobby, hq)!, /busy with the lobby/);
  const opened = apply(lobby, end);
  assert.deepEqual([stagesOpen(opened), burn(opened) - burn(start)], [1, C.headquartersUpkeep]);
  const all = play({ ...opened, focus: 9 }, hq, end, hq, end);
  assert.deepEqual([stagesOpen(all), headquartersCost(all)], [3, 27000]);
  assert.match(blocked(all, hq)!, /nowhere left/);
  assert.equal(blocked({ ...start, cash: 5999 }, hq), "Not enough cash.");
  assert.match(blocked(loaded(C.quarters), hq)!, /after the game ends/);
});

test("each stage makes every experiment and run go 30% further once it's open, and not before", () => {
  const goes = (g: Game) => (["text", "video"] as const).map((m) => effectiveSize(g, 1000, m) / effectiveSize(loaded(30), 1000, m));
  assert.deepEqual(goes(loaded(30, { headquarters: [30] })), [1, 1]);
  [[29], [28, 29], [27, 28, 29]].forEach((headquarters, i) => goes(loaded(30, { headquarters })).forEach((x) => near(x, 1.3 + i * 0.3)));
});

test("half of what a headquarters cost counts in the final score, and none of it in a lost game or the valuation", () => {
  const g = loaded(C.quarters, { headquarters: [30, 31] });
  const without = apply({ ...g, headquarters: [] }, end), after = apply({ ...g, cash: g.cash + 2 * C.headquartersUpkeep }, end);
  near(finalScore(after) - finalScore(without), 0.5 * 15000);
  assert.equal(valuation(after), valuation(without));
  assert.equal(finalScore(apply({ ...g, cash: 0 }, end)), 0);
});

test("with a headquarters, the same seed and actions still replay, and no state is changed by an action", () => {
  const start = loaded(29), saved = structuredClone(start), script: Action[] = [hq, end, hq, { type: "test", family: "Attention", size: 400 }, end, hq, end];
  assert.deepEqual(play(start, ...script), play(loaded(29), ...script));
  let step = start;
  for (const a of script) {
    const before = structuredClone(step), next = apply(step, a);
    assert.deepEqual(step, before, a.type);
    step = next;
  }
  assert.deepEqual(start, saved);
  assert.equal(newGame(1).headquarters, undefined, "older games have none");
});

// --- The rival that comes up for sale -----------------------------------------------------

const look: Action = { type: "inspect" }, acquire: Action = { type: "acquire" };
/** A company selling something in the quarter the rival goes on sale, which then turns out as given. */
function selling(adds = 0.5, change: Partial<Game> = {}): Game {
  const g = loaded(33, { products: [{ id: "api", since: 20, effort: "normal" }], models: [{ modality: "text", family: "Attention", score: 90, margin: 2, quarter: 30, techniques: [] }], ...change });
  g.secret = { ...g.secret, capabilities: [90], seller: { quarter: 34, adds, books: adds + 0.05 } };
  return apply(g, end);
}

test("one rival comes up for sale in every game, between Q3 2024 and Q4 2025, for two quarters", () => {
  const dealt = Array.from({ length: 400 }, (_, seed) => newGame(seed).secret.seller);
  assert.deepEqual([Math.min(...dealt.map((d) => d.quarter)), Math.max(...dealt.map((d) => d.quarter))], [31, 36]);
  assert.ok(dealt.every(({ adds, books }) => adds >= 0 && adds <= 0.6 && books >= 0));
  assert.ok(Math.abs(dealt.reduce((sum, d) => sum + d.adds, 0) / 400 - 0.3) < 0.03);
  const off = dealt.map((d) => Math.abs(d.books - d.adds));
  assert.ok(off.some((x) => x > C.booksMargin) && off.filter((x) => x < 2 * C.booksMargin).length > 360);
  const g = selling();
  assert.deepEqual([33, 34, 35, 36].map((quarter) => sellerWaiting({ ...g, quarter })), [false, true, true, false]);
  assert.equal(blocked({ ...g, quarter: 33 }, acquire), "Nobody is for sale.", "nothing says that one will be");
});

test("looking at its books costs money and focus, happens once, and changes nothing else", () => {
  const g = selling(), seen = apply(g, look);
  assert.deepEqual([g.cash - seen.cash, g.focus - seen.focus], [C.booksCost, 1]);
  assert.deepEqual(seen.books, { adds: 0.55, margin: C.booksMargin, quarter: 34 });
  assert.match(blocked({ ...seen, focus: 9 }, look)!, /already seen/);
  assert.equal(seen.rng, g.rng);
});

test("a rival's customers and its data centre come over once the quarter it's bought in ends, and then the customers leave", () => {
  const g = selling(0.5), bought = apply(g, acquire);
  assert.deepEqual([g.cash - bought.cash, g.focus - bought.focus, bought.centres.length, boughtCustomers(bought)], [C.sellerPrice, 2, 0, 0]);
  assert.equal(bought.buyout!.adds, undefined, "nobody has met them yet");
  const [without, came] = [apply(g, end), apply(bought, end)];
  near(came.revenue, without.revenue);
  assert.deepEqual([boughtCustomers(came), came.centres.length, burn(came) - burn(without)], [0.5, 1, came.centres[0]!.size * C.centreUpkeep]);
  assert.equal(came.machineBooks!.cost, 11250);
  near(quarterRevenue(came) / quarterRevenue(without), 1.5);
  const later = apply(came, end);
  near(boughtCustomers(later), 0.45);
  near(later.history.at(-1)!.revenue / apply(without, end).history.at(-1)!.revenue, 1.5);
  assert.match(blocked({ ...came, focus: 9 }, acquire)!, /already bought/);
});

test("forecasts count a rival's customers from the quarter they come over, as what it would do said they would", () => {
  const g = selling(0.5), would = ifBought(g, 0.5), came = apply(apply(g, acquire), end);
  assert.ok(would.sales > 0 && would.need > 0);
  near(needFor(came) / needFor(apply(g, end)), 1.5);
  near(would.need, needFor(g) * 0.5);
  // With nothing to sell, all it brings is a data centre to run.
  const idle = { ...apply(g, acquire), products: [], cash: 2000 };
  near(runway(idle), 1 + (2000 - burn(idle)) / (burn(idle) + C.sellerCentre * C.centreUpkeep));
});

test("its data centre takes its place by age among those you've ordered, and leaves theirs to pay for", () => {
  const g = selling(0.5, { centres: [{ size: 5000, ordered: 32 }] }), came = apply(apply(g, acquire), end);
  assert.deepEqual(came.centres, [{ size: C.sellerCentre, ordered: 35 - C.centreDelay, theirs: true }, { size: 5000, ordered: 32 }]);
  assert.equal(came.history.at(-1)!.paidOnArrival, undefined);
  assert.equal(apply(came, end).history.at(-1)!.paidOnArrival, 11250);
});

test("with a rival to buy, the same seed and actions still replay, and no state is changed by an action", () => {
  const script: Action[] = [look, acquire, end, end, sellCentre, end];
  const start = selling(), saved = structuredClone(start);
  assert.deepEqual(play(start, ...script), play(selling(), ...script));
  let step = start;
  for (const a of script) {
    const before = structuredClone(step), next = apply(step, a);
    assert.deepEqual(step, before, a.type);
    step = next;
  }
  assert.deepEqual(start, saved);
});

// --- Chips of your own --------------------------------------------------------------------

const design = (d: "safe" | "bold"): Action => ({ type: "chips", design: d });
const { safe, bold } = C.chipDesigns;
/** A company with a cluster and a data centre, whose designs will turn out as given, luckiest first at 0. */
const chipping = (luck = 0, change: Partial<Game> = {}): Game => {
  const g = selling(0.5, { quarter: 28, clusters: [{ bought: 27 }], centres: [{ size: 2500, ordered: 25 }], ...change });
  g.secret = { ...g.secret, chips: [luck, 1 - luck, 0] };
  return g;
};

test("a design costs money and focus at once, and nothing more happens until it's ready a year later", () => {
  const g = chipping(), paid = apply(g, design("safe"));
  assert.deepEqual([g.cash - paid.cash, g.focus - paid.focus, paid.rng], [C.chipsPrice, 2, g.rng]);
  let [with_, without] = [paid, g];
  for (let q = 29; q < 33; q++) {
    near(machineCompute(with_), machineCompute(without));
    assert.equal(chipsIn(with_), undefined);
    [with_, without] = [apply(with_, end), apply(without, end)];
  }
  assert.deepEqual([with_.quarter, chipsIn(with_)?.design, chipsComing(with_)], [33, "safe", undefined]);
  near(machineCompute(with_), machineCompute(without) * (1 + safe.boost));
});

test("a safe design always works, and a bold one half the time, which nobody knows until it's ready", () => {
  const works = (seed: number, d: "safe" | "bold") => {
    const g = newGame(seed);
    let step: Game = apply({ ...g, quarter: 29, cash: 1e6, focus: 9 }, design(d));
    const early = step.chips![0]!.works;
    for (let i = 0; i < 4; i++) step = apply(step, end);
    return [early, step.chips![0]!.works];
  };
  const seeds = Array.from({ length: 200 }, (_, i) => i);
  assert.ok(seeds.every((s) => works(s, "safe").every((w) => w === true)));
  const bolds = seeds.map((s) => works(s, "bold"));
  assert.ok(bolds.every(([early]) => early === undefined));
  assert.ok(Math.abs(bolds.filter(([, w]) => w).length / 200 - bold.chance) < 0.1);
});

test("a design that fails changes nothing, and another can be paid for, but none once one works", () => {
  let g = apply(chipping(0.9), design("bold"));
  assert.match(blocked({ ...g, focus: 9 }, design("safe"))!, /still being designed, until Q1 2025/);
  for (let i = 0; i < 4; i++) g = apply(g, end);
  assert.equal(g.chips![0]!.works, false);
  near(newClusterGives(g), C.clusterCompute);
  assert.equal(blocked(g, design("bold")), null);
  g = apply(g, design("bold"));
  for (let i = 0; i < 4; i++) g = apply(g, end);
  assert.deepEqual(g.chips!.map((c) => c.works), [false, true]);
  near(newClusterGives(g), C.clusterCompute * (1 + bold.boost));
  assert.match(blocked(g, design("safe"))!, /already have chips/);
});

test("chips can be designed from Q1 2024 until there's no longer time for them to be ready", () => {
  const at = (quarter: number) => blocked({ ...chipping(), quarter }, design("safe"));
  assert.match(at(28)!, /until Q1 2024/);
  assert.deepEqual([at(29), at(36)], [null, null]);
  assert.match(at(37)!, /after the game ends/);
  assert.ok(newGame(1).secret.chips.length > (C.quarters - C.chipsFrom) / C.chipsDelay, "luck is dealt for every design there's time for");
  assert.equal(blocked({ ...chipping(), cash: C.chipsPrice - 1 }, design("safe")), "Not enough cash.");
});

test("chips count in the machines' books, and change neither what machines sell for nor what they cost to run", () => {
  const g = chipping(), paid = apply(g, design("safe"));
  assert.equal(paid.machineBooks!.cost - (g.machineBooks?.cost ?? 0), C.chipsPrice);
  const fitted: Game = { ...g, chips: [{ design: "safe", ordered: 25, works: true }] };
  near(machineCompute(fitted), machineCompute(g) * (1 + safe.boost));
  assert.deepEqual([resalePrice(fitted, fitted.clusters[0]!), burn(fitted)], [resalePrice(g, g.clusters[0]!), burn(g)]);
});

test("forecasts count on a safe design from the day it's ready, and never on a bold one", () => {
  const g = chipping(), coming = { size: 2500, ordered: 29 };
  near(centreWillGive(apply(g, design("safe")), coming), 2500 * (1 + safe.boost));
  near(centreWillGive(apply(g, design("bold")), coming), 2500);
  // As far as anything shown goes, a bold one that will work is the same as one that won't.
  const [lucky, not] = [0, 0.9].map((luck) => apply(chipping(luck), design("bold"))) as [Game, Game];
  assert.deepEqual([runway(lucky), whenBuilt(lucky)], [runway(not), whenBuilt(not)]);
  assert.ok(whenBuilt(apply(g, design("safe"))).pool > whenBuilt(lucky).pool);
});

test("what a design would do counts machines on order, and is what it turns out to do", () => {
  const g = chipping(0, { centres: [{ size: 2500, ordered: 25 }, { size: 5000, ordered: 28 }] });
  const { gives, without, save, serve } = chipsWould(g, "bold");
  near(gives, without * (1 + bold.boost));
  assert.ok(without > 7000 && save >= 0 && serve >= 0);
});

test("with chips, the same seed and actions still replay, and no state is changed by an action", () => {
  const script: Action[] = [design("bold"), end, end, end, end, design("safe"), end];
  const start = chipping(0.9), saved = structuredClone(start);
  assert.deepEqual(play(start, ...script), play(chipping(0.9), ...script));
  let step = start;
  for (const a of script) {
    const before = structuredClone(step), next = apply(step, a);
    assert.deepEqual(step, before, a.type);
    step = next;
  }
  assert.deepEqual(start, saved);
});
