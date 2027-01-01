import assert from "node:assert/strict";
import { test } from "node:test";
import { CONFIG, MODALITIES, PRODUCT_IDS, PRODUCTS, TECHNIQUE_IDS } from "../src/sim/config.ts";
import type { Market, ProductId, Strength, TechniqueId } from "../src/sim/config.ts";
import { apply, blocked, effectiveSize, machinesUnusable, newGame, offerNow, poolLeft, quality, rentFor, wouldBreak } from "../src/sim/game.ts";
import type { Action, Evidence, Game, Job, Model } from "../src/sim/game.ts";
import { dealOver, dealView, offerLine, signedNews } from "../src/ui/deal.ts";
import { acquireBlurb, acquiredNews, acquireLine, booksNews, buyoutInClosing, canAcquire, canInspect, inspectLine, sellerNews, sellerTruth, theirsNews } from "../src/ui/buyout.ts";
import { canChips, chipsBlurb, chipsButton, chipsFailedNews, chipsInClosing, chipsLabel, chipsLine, chipsTruth, chipsWorkNews, designingNews } from "../src/ui/chips.ts";
import { arrivedNews, buildLabel, buildLine, canBuild, centreInClosing, centreLabel, orderedNews, paidLine, soldCentreNews, whatOrderingLeaves } from "../src/ui/centres.ts";
import { brokenNews, canSign, contractLine, contractNews, contractsTruth, feesInScore, feesLeft, feesLines, investorsIgnore, offerBlurb, offerTerms, promiseInClosing, servedNews } from "../src/ui/contracts.ts";
import { evidenceBoard, evidenceTable, legend, revenueChart } from "../src/ui/charts.ts";
import { compute } from "../src/ui/format.ts";
import { canHeadquarters, headquartersBlurb, headquartersInClosing, headquartersInScore, headquartersLabel, headquartersLine, headquartersNews, openedNews, whatHeadquartersLeaves } from "../src/ui/headquarters.ts";
import { climbLine, likelyFigures, likelyWords } from "../src/ui/likely.ts";
import { boughtNews, buyLine, keptNews, machinesInScore, machinesTruth, machinesView, noNeed, onRun, savingOn, soldNews, whatBuyingLeaves, whatSellingLeaves, whyBusy } from "../src/ui/machines.ts";
import { appetiteLine, computeView, signingTurnsAway, turnedAwayNews, turnedAwayTruth, turnsAway, turnsAwayWords, usageTruth } from "../src/ui/usage.ts";
import { againstRivals, boardViews, choices, countsAsLine, experimentAdvice, liftLine, modelWord, openingNews, profileTruths, rivalGains, spreadLine, spreadWarning } from "../src/ui/modalities.ts";
import { cuesFor } from "../src/ui/milestones.ts";
import { describeOffice, describeRoom, officeFor, remarkFor, roomFor } from "../src/ui/office.ts";
import { biggestRaise, optionsAfterRun, sizeNear, sizesFor } from "../src/ui/options.ts";
import { comparedWithLast, killChoice, rentLine, spikeLine, trainLabel, unfinishedNews, whatItLeaves } from "../src/ui/runs.ts";
import { clusterPriceNote, priceNote, shortageRule, shortageTruth } from "../src/ui/shortage.ts";
import { takeoffBrief, takeoffNews, takeoffNote } from "../src/ui/takeoffs.ts";
import { companyNote, dealLine, effectLine, readingMeans, rivalIsGuess, techniqueBoard, techniqueChoice, techniqueTruths } from "../src/ui/techniques.ts";

/** Plays actions in order and returns every state along the way. */
function play(start: Game, actions: Action[]) {
  const states = [start];
  for (const a of actions) states.push(apply(states.at(-1)!, a));
  return states;
}

/** A rich company whose first training run goes smoothly. */
function smooth(): Game {
  for (let seed = 1; ; seed++) {
    const g = { ...newGame(seed), cash: 1e5, focus: 20 };
    if (apply(g, { type: "train", family: "Attention", size: 800 }).secret.run!.spikeAt === null) return g;
  }
}

const story: Action[] = [
  { type: "test", family: "Recurrent", size: 50 },
  { type: "train", family: "Attention", size: 800 }, { type: "continue" }, { type: "continue" }, { type: "continue" },
  { type: "launch", product: "chat" }, { type: "scout" }, { type: "consult" }, { type: "raise", amount: 500 },
  { type: "hire", role: "engineer" }, { type: "endQuarter" },
  { type: "launch", product: "api" }, { type: "endQuarter" }, { type: "retire", product: "chat" }, { type: "endQuarter" },
  { type: "buy" }, { type: "endQuarter" },
];

test("the office starts as a bare garage and fills up as the company grows", () => {
  const states = play(smooth(), story);
  const views = states.map(officeFor);
  assert.deepEqual([views[0]!.moved, views[0]!.racks, views[0]!.staff, views[0]!.confidence, views[0]!.revenue], [false, 0, 3, null, null]);
  assert.equal(views[1]!.racks, 1);
  assert.equal(views[2]!.racks, 3);
  assert.deepEqual([views[5]!.hasModel, views[5]!.moved], [true, false]);
  assert.equal(views[6]!.moved, true);
  assert.equal(views[9]!.confidence, 3);
  assert.equal(views[10]!.joining, 1);
  assert.deepEqual([views[11]!.staff, views[11]!.joining, views[11]!.revenue], [4, 0, [1]]);
});

test("investors are as pleased with a later round as with the first, and either gets you out of the garage", () => {
  const start = smooth();
  const [before, first] = play(start, [{ type: "raise", amount: 500 }]);
  const ready: Game = { ...first!, quarter: 7, revenue: 500 };
  const second = apply(ready, { type: "raise", amount: 500 });
  assert.deepEqual([officeFor(before!).moved, officeFor(first!).moved, officeFor(second).moved], [false, true, true]);
  assert.deepEqual([remarkFor(before!, first!)!.text, remarkFor(ready, second)!.text], ["Love it.", "Love it."]);
});

test("retiring everything doesn't undo the company's past", () => {
  const states = play(smooth(), [
    ...story.slice(1, 6), { type: "endQuarter" }, { type: "retire", product: "chat" }, { type: "endQuarter" },
    { type: "launch", product: "chat" }, { type: "endQuarter" },
  ]);
  const [selling, retired, idle, , again] = states.slice(6);
  const view = officeFor(idle!);
  assert.deepEqual([view.moved, view.revenue], [true, [1, 0]]);
  assert.equal(remarkFor(selling!, retired!)!.text, "Take the page down.");
  assert.equal(remarkFor(states[5]!, selling!)!.text, "Our first sales!");
  assert.equal(remarkFor(states[9]!, again!), null, "they're only first once");
});

test("the lights dim as the money runs out", () => {
  const at = (cash: number) => officeFor({ ...newGame(1), cash }).mood;
  assert.deepEqual([at(1000), at(300), at(100)], ["fine", "low", "critical"]);
});

/** Three quarters of work on one technique, one reading of another, and a model trained with the first. */
const study: Action[] = [
  { type: "research", technique: "feedback" }, { type: "research", technique: "context" }, { type: "endQuarter" },
  { type: "research", technique: "feedback" }, { type: "endQuarter" },
  { type: "research", technique: "feedback" }, { type: "endQuarter" },
  { type: "train", family: "Attention", size: 800 }, { type: "continue" }, { type: "continue" }, { type: "continue" },
];

/** A company whose run at the end of `study` goes smoothly. */
function studied(): Game[] {
  for (let seed = 1; ; seed++) {
    const start = { ...newGame(seed), cash: 1e5, researchers: 4 };
    const ready = play(start, study.slice(0, 8)).at(-1)!;
    if (ready.secret.run!.spikeAt === null) return play(start, study);
  }
}

test("the board of techniques shows every reading, says when there is none, and tracks what a model has", () => {
  const states = studied();
  const board = (i: number) => techniqueBoard(states[i]!);
  const marks = (html: string) => html.match(/class="reading/g)?.length ?? 0;
  assert.deepEqual([0, 1, 2, 4, 6].map((i) => marks(board(i))), [0, 1, 2, 3, 3], "the last step gives no reading");
  assert.match(board(1), /Longer context: no reading yet, so it counts as solid/);
  assert.match(board(2), /1 of 3 steps done/);
  assert.match(board(6), /Not in a model yet/);
  assert.match(board(11), /In use/);
});

test("a step of research gets a remark, and the last one doesn't say how strong it is", () => {
  const states = studied();
  assert.match(remarkFor(states[0]!, states[1]!)!.text, /^It reads /);
  assert.equal(remarkFor(states[5]!, states[6]!)!.text, "We wrote it all down.");
});

test("the office, the board of techniques and what people say are the same whatever the hidden truth is", () => {
  const twist = (g: Game): Game => ({
    ...g,
    secret: { ...g.secret, profiles: { text: { Recurrent: "plateau", Convolutional: "scaler", Attention: "steady" }, image: { Recurrent: "scaler", Convolutional: "steady", Attention: "plateau" }, audio: { Recurrent: "steady", Convolutional: "plateau", Attention: "scaler" }, video: { Recurrent: "plateau", Convolutional: "scaler", Attention: "steady" } }, hotMarket: "Consumer", takeoff: 1, secondTakeoff: 21, strengths: { feedback: "deadEnd", context: "breakthrough", reasoning: "solid", tools: "solid", serving: "solid", training: g.secret.strengths.training === "breakthrough" ? "deadEnd" : "breakthrough", shared: g.secret.strengths.shared === "breakthrough" ? "deadEnd" : "breakthrough" }, adoptions: { feedback: 16, context: 6, reasoning: 9, tools: 12, serving: 7, training: 10 }, shortage: 24, capabilities: [-99], run: null },
  });
  for (const states of [play(smooth(), story), studied()]) states.forEach((g, i) => {
    assert.equal(techniqueBoard(g), techniqueBoard(twist(g)));
    assert.deepEqual(officeFor(g), officeFor(twist(g)));
    assert.equal(describeOffice(officeFor(g)), describeOffice(officeFor(twist(g))));
    if (i) assert.deepEqual(remarkFor(states[i - 1]!, g), remarkFor(twist(states[i - 1]!), twist(g)));
  });
});

test("the board's target is drawn even when revenue is nowhere near it", () => {
  const g: Game = { ...newGame(1), board: { target: 900, due: 5, confidence: 3 }, history: [{ quarter: 1, revenue: 100, sales: { api: 100 }, saved: 0, cash: 0 }] };
  const y = Number(/class="frontier"[^>]* y1="([\d.]+)"/.exec(revenueChart(g))![1]);
  assert.ok(y >= 0 && y < 70, `target line at ${y}`);
});

test("repeated tests at one size are drawn side by side", () => {
  const e = { kind: "test", modality: "text", family: "Recurrent", effective: 50, size: 50, cost: 50, reading: 15, margin: 2, quarter: 1 } as const;
  const svg = evidenceBoard({ ...newGame(1), evidence: [e, e, e] }, { width: 500, height: 400 });
  const xs = [...svg.matchAll(/class="hit" cx="([\d.]+)"/g)].map((m) => Number(m[1]));
  assert.equal(new Set(xs).size, 3);
});

test("the evidence board shows one modality at a time", () => {
  const e = { kind: "test", modality: "text", family: "Recurrent", effective: 50, size: 50, cost: 50, reading: 15, margin: 2, quarter: 1 } as const;
  const other = { ...e, modality: "image", reading: 90 } as const;
  const g = { ...newGame(1), evidence: [e] };
  const both = { ...g, evidence: [other, e] };
  assert.equal(evidenceBoard(both, { width: 500, height: 400 }), evidenceBoard(g, { width: 500, height: 400 }));
  assert.equal(evidenceTable(both), evidenceTable(g));
  assert.equal(evidenceTable(both, "image").match(/<td>90/g)!.length, 1);
  assert.doesNotMatch(evidenceTable(both, "image"), /15\.0/);
});

/** One finished run and one that wasn't, both of the same architecture and size. */
const runs = (): Game => {
  const run = { kind: "run", modality: "text", family: "Attention", effective: 400, size: 400, cost: 400, reading: 32, margin: 2, quarter: 2 } as const;
  return { ...newGame(1), evidence: [run, { ...run, kind: "unfinished", effective: 240, reading: 20, margin: 8 }] };
};

test("an unfinished run is told apart from a finished one on the board, in the table and to a screen reader", () => {
  const board = evidenceBoard(runs(), { width: 500, height: 400 });
  const [finished, unfinished] = board.split('<g class="mark').slice(1);
  assert.match(finished!, /aria-label="Attention, full run at a size of 400k: 32\.0 ±2 \(Q2 2017\)"/);
  assert.match(unfinished!, /aria-label="Attention, unfinished run, last forecast at a size of 400k, which counts as 240k: 20\.0 ±8 \(Q2 2017\)"/);
  assert.match(finished!, /class="run-ring"/);
  assert.match(unfinished!, /class="run-ring unfinished"/);
  const kinds = [...evidenceTable(runs()).matchAll(/<tr><td>Attention<\/td><td>([^<]*)/g)].map((m) => m[1]);
  assert.deepEqual(kinds, ["Unfinished run", "Full run"]);
});

test("after an unfinished run, the message says what came back and what the evidence board gained", () => {
  const ended = (kind: "killed" | "lost", refund: number, evidence: Partial<Evidence> = {}): Game => {
    const e = { ...runs().evidence[1]!, ...evidence };
    const run = { modality: e.modality, family: e.family, size: e.size, rent: e.cost, effective: e.size, techniques: [], stage: 1, forecasts: [], spike: false, rolledBackAt: null, pushedOnAt: null };
    return { ...newGame(1), evidence: [e], lastRun: { kind, run, refund, score: null, adopted: false } };
  };
  assert.equal(unfinishedNews(ended("killed", 150, { effective: 400 })),
    "You killed the run and recovered $150k, half of what was unspent. The evidence board keeps its last forecast: Attention, 20.0 ±8 at 400k.");
  // Rolling back or a dear modality makes a size count as less.
  assert.equal(unfinishedNews(ended("lost", 0)),
    "The run was lost, and none of its $400k came back. The evidence board keeps its last forecast: Attention, 20.0 ±8 at what counts as 240k.");
  assert.match(unfinishedNews(ended("lost", 0, { modality: "image" })), /: Attention on images, 20\.0/);
});

/** A company whose last run came to nothing, in Q1 2018 unless told otherwise. */
const afterBadRun = (more: Partial<Game> = {}, result: Partial<NonNullable<Game["lastRun"]>> = {}): Game => {
  const run = { modality: "text" as const, family: "Attention" as const, size: 400, rent: 400, effective: 400, techniques: [], stage: 1, forecasts: [], spike: false, rolledBackAt: null, pushedOnAt: null };
  return { ...newGame(1), quarter: 5, cash: 475, focus: 1, lastRun: { kind: "killed", run, refund: 0, score: null, adopted: false, ...result }, ...more };
};

test("after a run that came to nothing, the player is told what's open to them now, and what takes more focus than they have", () => {
  // Compute rents for 92% of what it did, so $475k would rent 515k. The slider's next size down is 500k.
  assert.equal(plain(optionsAfterRun(afterBadRun())), "Open now: an experiment or a $90k gig. With 2 focus: a run of up to 500k or raising up to $1.50M.");
  assert.equal(plain(optionsAfterRun(afterBadRun({ focus: 0 }))), "You have no focus left this quarter. With 2 focus: a run of up to 500k or raising up to $1.50M.");
  // The managers' extra focus leaves enough for another run.
  assert.equal(plain(optionsAfterRun(afterBadRun({ focus: 2 }))), "Open now: a run of up to 500k, raising up to $1.50M, an experiment or a $90k gig.");
  for (const kind of ["lost", "finished"] as const) assert.equal(optionsAfterRun(afterBadRun({}, { kind })), optionsAfterRun(afterBadRun()));
  assert.equal(optionsAfterRun(afterBadRun({}, { kind: "finished", score: 30, adopted: true })), "", "a better model speaks for itself");
});

test("what's open after a bad run counts machines only if they're here and free", () => {
  const owning = (more: Partial<Game>) => plain(optionsAfterRun(afterBadRun(more)));
  assert.equal(owning({ focus: 2, clusters: [{ bought: 4 }] }),
    "Open now: a run of up to 600k using your machines, raising up to $1.50M, an experiment, a $90k gig or selling your cluster for $400k.");
  assert.match(owning({ focus: 0, clusters: [{ bought: 3 }, { bought: 4 }, { bought: 5 }] }), /^Open now: selling your 2 clusters for \$780k\. With 2 focus:/);
  assert.equal(owning({ clusters: [{ bought: 4 }], machinesUsed: 5 }), owning({}), "they've just done the run");
  assert.equal(owning({ clusters: [{ bought: 5 }] }), owning({}), "they arrive next quarter");
});

test("what a bad run leaves out of reach is said too, and nothing is offered that would be refused", () => {
  const raised = { rounds: [{ amount: 500, quarter: 3 }], board: { target: 150, due: 7, confidence: 3 } };
  assert.match(plain(optionsAfterRun(afterBadRun({ cash: 100 }))), /With 2 focus: raising up to \$1\.50M\. You can't afford even the smallest run\.$/);
  assert.match(plain(optionsAfterRun(afterBadRun(raised))), /With 2 focus: a run of up to 500k\. You can't raise at the moment\.$/);
  assert.equal(plain(optionsAfterRun(afterBadRun({ ...raised, cash: 10 }))), "Open now: a $90k gig. You can't afford even the smallest run, or raise at the moment.");
  // By next quarter the game will be over.
  assert.equal(plain(optionsAfterRun(afterBadRun({ quarter: CONFIG.quarters }))), "Open now: an experiment or a $90k gig.");
  for (const cash of [10, 100, 475, 5000]) for (const focus of [2, 4]) for (const clusters of [[], [{ bought: 4 }]]) {
    const g = afterBadRun({ cash, focus, clusters });
    const said = plain(optionsAfterRun(g));
    const size = sizesFor(g, "train", clusters.length > 0).at(-1);
    const run = size !== undefined && { type: "train", family: "Attention", size, machines: clusters.length > 0 } as const;
    assert.equal(/a run/.test(said), !!run && !blocked(g, run), said);
    if (run) assert.ok(said.includes(`a run of up to ${compute(size)}`), said);
    assert.equal(blocked(g, { type: "raise", amount: biggestRaise(g) }), null);
    assert.equal(/an experiment/.test(said), !blocked(g, { type: "test", family: "Attention", size: 30, machines: clusters.length > 0 }), said);
  }
});

test("what's open after a bad run is the same whatever the hidden truth is", () => {
  const g = afterBadRun({ models: [{ modality: "text", family: "Attention", score: 30, margin: 2, quarter: 3, techniques: [] }] });
  const said = [1, 2, 3].map((seed) => optionsAfterRun({ ...g, secret: { ...newGame(seed).secret, capabilities: [seed * 10] } }));
  assert.equal(new Set(said).size, 1);
});

test("a size reads as compute, never as money", () => {
  assert.deepEqual([30, 400, 1200, 32000].map(compute), ["30k", "400k", "1.20M", "32.00M"]);
});

test("the rent of a size is shown at today's price", () => {
  assert.equal(rentLine(at(1), 400), "Rent today: <b>$400k</b>.");
  assert.equal(rentLine(at(5), 1000), "Rent today: <b>$922k</b>, at 92% of the Q1 2017 price.");
  assert.equal(rentLine(at(32), 1000), "Rent today: <b>$535k</b>, at 53% of the Q1 2017 price.");
});

/** A quarter of a game in which compute runs short from a chosen one. */
const shortFrom = (shortage: number, quarter: number): Game => {
  const g = at(quarter);
  return { ...g, secret: { ...g.secret, shortage } };
};

test("the rent is right before, during and after a shortage", () => {
  for (const [quarter, says] of [[14, "$769k</b>, at 77%"], [15, "$1.51M</b>, at 151%"], [18, "$1.42M</b>, at 142%"], [19, "$695k</b>, at 70%"]] as const) {
    assert.equal(rentLine(shortFrom(15, quarter), 1000), `Rent today: <b>${says} of the Q1 2017 price.`);
  }
});

test("the player is told which way the price is going, that a shortage is coming and between which dates, then when it ends, then that it's over", () => {
  assert.equal(shortageRule(), "a shortage will double the price for four quarters, starting between Q1 2020 and Q4 2022");
  const falls = "It falls 2% a quarter";
  for (const [quarter, says] of [
    [1, `The price falls 2% a quarter, but a shortage will double it for four quarters, starting between Q1 2020 and Q4 2022.`],
    [12, `${falls}, but a shortage will double it for four quarters, starting between Q1 2020 and Q4 2022.`],
    // Some of its dates have passed by now, so only the last still means anything.
    [13, `${falls}, but a shortage will double it for four quarters, starting by Q4 2022.`],
    [18, `${falls}, but a shortage will double it for four quarters, starting by Q4 2022.`],
    [19, "A shortage has doubled the price. It halves in Q3 2022."],
    [22, "A shortage has doubled the price. It halves in Q3 2022."],
    [23, `${falls}. The shortage ended in Q3 2022.`],
    // There's no later quarter for it to fall in.
    [CONFIG.quarters, "The shortage ended in Q3 2022."],
  ] as const) assert.equal(priceNote(shortFrom(19, quarter)), says, `quarter ${quarter}`);
});

test("until the shortage starts, everything said about compute is the same whenever it will", () => {
  for (let quarter = 1; quarter < CONFIG.shortageLatest; quarter++) {
    const said = (shortage: number) => {
      const g = shortFrom(shortage, quarter);
      return [rentLine(g, 1000), priceNote(g), trainLabel(g, "text", "Attention", 400), savingOn(owning(quarter, 400, quarter - 1), 400, true), whatItLeaves(g, 400), whatItLeaves(g, 900), buyLine(g), clusterPriceNote(g), machinesView(owning(quarter, 400, quarter - 1), true)];
    };
    assert.deepEqual(said(quarter + 1), said(CONFIG.shortageLatest), `quarter ${quarter}`);
  }
});

/** A company selling the API in some quarter, which sold this much last quarter, with clusters bought in these ones. */
const owning = (quarter: number, sold: number, ...bought: number[]): Game => ({
  ...newGame(1), quarter, clusters: bought.map((b) => ({ bought: b })), products: [{ id: "api", since: 1, effort: "normal" }],
  history: [{ quarter: quarter - 1, revenue: sold, sales: { api: sold }, saved: 200, cash: 0 }],
});
const plain = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

test("Buy says what a cluster costs to buy and run, when it arrives, what it covers and what it would save at today's sales", () => {
  const rule = "It gives 250k of compute a quarter, and 5% less each quarter after the first. That can go into a run or an experiment, or save up to $250k of what serving customers costs.";
  assert.equal(buyLine(owning(5, 1200)), `A cluster costs $1.00M, arrives in Q2 2018 and then takes $50k a quarter to run. ${rule} At last quarter's sales it would save $250k a quarter.`);
  assert.match(buyLine(owning(5, 1200, 4)), /it would save another \$63k a quarter\.$/);
  assert.match(buyLine(owning(5, 400, 4)), /it would save nothing more, as the machines you've bought cover it all\.$/);
  assert.match(buyLine(newGame(1)), /Nothing you sell earned anything last quarter, so it would save nothing yet\.$/);
  assert.match(buyLine(shortFrom(15, 15)), /^A cluster costs \$2\.00M,/);
  assert.equal(buyLine(at(CONFIG.quarters)), "Machines arrive the quarter after you buy them.");
});

test("Buy says what it leaves, plainly if that won't last the quarter, and nothing if you can't buy", () => {
  assert.equal(whatBuyingLeaves({ ...newGame(1), cash: 1300 }), "Leaves $300k: 1.8 quarters of runway.", "the upkeep starts next quarter");
  assert.equal(whatBuyingLeaves({ ...newGame(1), cash: 1600 }), "Leaves $600k: 3.3 quarters of runway.");
  assert.equal(whatBuyingLeaves(newGame(1)), `<b class="bad">Leaves $0k, which won't cover this quarter's costs.</b>`);
  assert.deepEqual([{ ...newGame(1), cash: 900 }, at(CONFIG.quarters)].map(whatBuyingLeaves), ["", ""]);
});

test("the price of machines comes with what's known of the shortage, and never when it will start", () => {
  for (const [quarter, says] of [
    [1, "A shortage will double the price for four quarters, starting between Q1 2020 and Q4 2022."],
    [18, "A shortage will double the price for four quarters, starting by Q4 2022."],
    [19, "A shortage has doubled the price. It halves in Q3 2022."],
    [23, ""],
  ] as const) assert.equal(clusterPriceNote(shortFrom(19, quarter)), says, `quarter ${quarter}`);
});

test("the view of your machines is empty until you buy some, then shows a picture of each, what they give, cost and brought in, and any on their way", () => {
  assert.equal(machinesView(owning(9, 400)), "");
  const view = (g: Game) => plain(machinesView(g));
  assert.equal(view(owning(9, 400, 8)), "Your machines 1 cluster 250k New this quarter. Upkeep $50k . Sell for $400k");
  assert.equal(view(owning(9, 400, 9)), "Your machines 1 cluster in Q2 2019 Sell for $400k");
  assert.equal(view(earned(owning(9, 400, 7))), "Your machines 1 cluster 238k Brought in $200k last quarter, and $350k of their $1.10M cost so far. Upkeep $50k . Sell for $380k");
  assert.equal(view(earned(owning(9, 400, 6, 7, 9, 9))), "Your machines 2 clusters 463k 2 more in Q2 2019 Brought in $200k last quarter, and $350k of their $1.10M cost so far. Upkeep $100k . Sell the oldest for $361k");
  assert.match(view(owning(9, 400, 7, 7, 9)), /1 more in Q2 2019 .*Sell one for \$380k$/, "they're all as old as each other");
});

/** The same company once its machines have brought something in. */
const earned = (g: Game): Game => ({ ...g, machineBooks: { cost: 1100, brought: 350 }, history: g.history.map((h) => ({ ...h, brought: 200 })) });

test("there's a picture for every machine: a cabinet for each cluster up to six, a wider hall for a bigger data centre, and only as much of one as has been built", () => {
  const pictures = (g: Game) => computeView(g).match(/<svg.*?<\/svg>/g) ?? [];
  const spaces = (g: Game) => pictures(g).filter((p) => p.includes("space")).length;
  assert.equal(pictures(owning(29, 400)).length, 0);
  assert.deepEqual([pictures(owning(29, 400, 26, 27, 29)).length, spaces(owning(29, 400, 26, 27, 29))], [3, 1], "one is still on its way");
  assert.equal(pictures(owning(29, 400, ...Array<number>(9).fill(20))).length, 6);
  const width = (size: number) => Number(/width="(\d+)"/.exec(pictures(building(owning(29, 400), [size, 28]))[0]!)![1]);
  assert.ok(width(2500) < width(5000) && width(5000) < width(10000));
  const height = (arrives: number) => Number(/class="shell".*?height="([\d.]+)"/.exec(pictures(building(owning(29, 400), [5000, arrives]))[0]!)![1]);
  assert.deepEqual([33, 32, 31, 30].map(height), [0, 3.25, 6.5, 9.75]);
  assert.doesNotMatch(pictures(building(owning(29, 400), [5000, 29]))[0]!, /shell|crane/);
});

test("the bar of compute shows how much is the player's own, how far customers reach into it, and what there isn't enough for", () => {
  const says = (g: Game) => /class="pool"[^>]*aria-label="([^"]*)"/.exec(computeView(g))?.[1];
  const widths = (g: Game) => Object.fromEntries([...computeView(g).matchAll(/<i class="(\w+)" style="width:([\d.]+)%"/g)].map((m) => [m[1], Number(m[2])]));
  assert.equal(says(owning(CONFIG.usageFrom - 1, 400, 20)), undefined, "there's no limit yet");
  // $400k of sales cost $100k to serve, and renting stops at 8M.
  const g = needing(owning(25, 400, 24), 1, 2000);
  assert.equal(says(g), "250k from your own machines and 8.00M to rent. Customers need 2.00M of it by last quarter's figures.");
  assert.deepEqual(widths(g), { own: 3.03, rent: 96.97 });
  const short = needing(owning(25, 400), 1, 10000);
  assert.equal(says(short), "8.00M to rent. Customers need 10.00M of it by last quarter's figures, which is 2.00M too much.");
  assert.deepEqual(widths(short), { rent: 80, short: 20 });
  assert.match(says(owning(25, 0))!, /Customers need none of it/);
});

test("closing a quarter says what sales and fees only the player's machines had compute for, and the end says what they came to", () => {
  const closed = (change: object): Game => { const g = owning(33, 400, 20); return { ...g, history: [{ ...g.history[0]!, ...change }] }; };
  assert.equal(keptNews(closed({})), "");
  assert.equal(plain(keptNews(closed({ keptSales: 2100 }))), "Your own machines kept $2.10M of sales that you'd have had no compute for.");
  assert.equal(plain(keptNews(closed({ keptSales: 2100, keptFees: 900 }))), "Your own machines kept $2.10M of sales and $900k of contract fees that you'd have had no compute for.");
  const over = (outcome: Game["outcome"], change = {}): Game => ({ ...closed(change), outcome, machineBooks: { cost: 11250, brought: 8400 } });
  assert.equal(machinesTruth({ ...over("finished"), machineBooks: undefined }), "");
  assert.equal(machinesTruth(over(null)), "");
  assert.equal(plain(machinesTruth(over("finished"))), "Machines Cost $11.25M, brought in $8.40M");
  assert.equal(plain(machinesTruth(over("finished", { keptSales: 1000 }))), "Machines Cost $11.25M, brought in $8.40M and added $12.00M to what the company is worth");
  assert.equal(plain(machinesTruth(over("bankrupt", { keptSales: 1000 }))), "Machines Cost $11.25M, brought in $8.40M", "it's worth nothing");
});

/** The same company with what its customers needed in the last quarters, oldest first, and how much compute a dollar of that took. */
const needing = (g: Game, usage: number, ...needs: (number | undefined)[]): Game => ({
  ...g,
  history: needs.map((need, i) => ({
    ...g.history[0]!, quarter: g.quarter - needs.length + i, sales: { api: need === undefined ? 0 : (need / usage) * 4 }, ...(need !== undefined && { need, usage }),
  })),
});

test("until 2022 there's only the view of your machines, then the rule about compute too, and from 2023 what there is", () => {
  const old = owning(CONFIG.limitNotice - 1, 400, 18);
  assert.equal(computeView(old), machinesView(old));
  assert.equal(computeView(owning(CONFIG.limitNotice - 1, 400)), "");
  const view = (g: Game) => plain(computeView(g));
  const warning = "Compute From Q1 2023 you can rent at most 8.00M a quarter, for runs and customers together. That grows 3% a quarter. What the same sales need grows faster.";
  for (const quarter of [CONFIG.limitNotice, CONFIG.usageFrom - 1]) assert.equal(view(owning(quarter, 400)), warning);
  assert.equal(view(owning(CONFIG.limitNotice, 400, 20)), `${warning} 1 cluster 250k New this quarter. Upkeep $50k . Sell for $400k`);
  const rule = "You can rent 8.74M this quarter, and 3% more each quarter. The same sales need 6%, 10% or 14% more. Nobody says which.";
  assert.equal(view(needing(owning(28, 400), 1.21, 1060, 1210)), `Compute Pool 8.74M Customers needed 1.21M , up 14% To spare 7.53M ${rule}`);
  // Machines are part of the pool.
  assert.equal(view(needing(owning(28, 400, 26), 1.21, 1210, 605)),
    `Compute Pool 8.98M Customers needed 605k , down 50% To spare 8.37M ${rule} 1 cluster 238k New this quarter. Upkeep $50k . Sell for $380k`);
  assert.match(view(needing(owning(28, 400), 1, 500, 501)), /needed 501k , much as before To spare/);
  assert.match(view(needing(owning(28, 400), 1, undefined, 500)), /needed 500k To spare/, "nothing to compare it with");
  assert.match(view(needing(owning(28, 0), 1, 500, undefined)), /needed none To spare 8\.74M/);
  assert.match(view(at(CONFIG.usageFrom)), /Pool 8\.00M Customers needed none To spare 8\.00M/, "before anything has been sold");
  // The second step of a sale is still part of it.
  assert.match(computeView(needing(owning(28, 400, 26), 1.21, 1210), true), /id="confirm-sell"/);
});

/** Selling the API in Q4 2023, with this much compute left after a run and customers who needed 2M last quarter. */
const strained = (left: number): Game => {
  const g = needing(owning(28, 400), 1.25, 1900, 2000);
  return { ...g, rented: 8000 * 1.03 ** 3 - left };
};

test("the view of compute adds up as runs take their share and as products need less, and says how many are being turned away", () => {
  const view = (g: Game) => plain(computeView(g));
  assert.match(view(strained(5000)), /^Compute Pool left 5\.00M Customers needed 2\.00M , up 5% To spare 3\.00M You can/);
  assert.match(view(strained(1500)), /^Compute Pool left 1\.50M Customers needed 2\.00M , up 5% Turning away 25% You can/);
  assert.match(computeView(strained(1500)), /<dd class="bad"><b>25%<\/b>/);
  assert.match(view(strained(0)), /Pool left 0k .* Turning away 100%/);
  // What the last quarter needed no longer says how much it has grown once something has come off sale.
  assert.match(view(apply(strained(1500), { type: "retire", product: "api" })), /Customers needed none To spare 1\.50M/);
});

test("Train and Experiment say what a size would turn away and what that costs, by last quarter's figures", () => {
  const says = (g: Game, size: number) => plain(turnsAway(g, size));
  const g = strained(5000);
  assert.equal(says(g, 3000), "Leaves enough for every customer, by last quarter's figures.");
  // Customers wanted $6.4M of sales.
  assert.equal(says(g, 3500), "Turns away 25% of customers and about $1.60M of sales, by last quarter's figures.");
  assert.equal(says(g, 5000), "Turns away all your customers and about $6.40M of sales, by last quarter's figures.");
  assert.equal(says(g, 3001), "Turns away under 1% of customers and about $3k of sales, by last quarter's figures.");
  assert.deepEqual([turnsAwayWords(g, 3000), turnsAwayWords(g, 3500)], ["", ", turns away 25% of customers"]);
  // Nothing to say before there's a limit, or for a company with nobody to serve.
  assert.deepEqual([owning(24, 400), at(28)].map((g) => [says(g, 5000), turnsAwayWords(g, 5000)]), [["", ""], ["", ""]]);
  assert.equal(says(needing(owning(28, 0), 1, undefined), 5000), "Nothing sold last quarter, so there's no telling if that leaves enough for customers.");
});

test("a size that would starve customers into trouble says so plainly before it's chosen", () => {
  const board = (confidence: number, quarter = 28): Game => ({ ...strained(5000), quarter, board: { target: 5000, due: 20, confidence } });
  const says = (g: Game, size: number) => plain(turnsAway(g, size));
  assert.doesNotMatch(says(board(3), 3400), /board/);
  assert.match(says(board(3), 3500), /figures\. That would miss the board's \$5\.00M target\.$/);
  assert.match(says(board(1), 3500), /figures\. That would miss the board's \$5\.00M target, and they'd replace you\.$/);
  const last: Game = { ...strained(5000), quarter: CONFIG.quarters, rented: 0 };
  const size = 8000 * 1.03 ** (CONFIG.quarters - 25) - 1500;
  assert.match(says(last, size), /figures\. It's the last quarter, so the company would end up worth about \$19\.20M less\.$/);
  assert.doesNotMatch(says({ ...last, quarter: CONFIG.quarters - 1 }, size), /last quarter, so/);
});

test("the quarter's summary says what share of customers was turned away and what that cost, and the end screen adds them up", () => {
  const start = needing(owning(28, 400), 1.25, 1900, 2000);
  const short: Game = { ...start, history: [start.history[0]!, { ...start.history[1]!, revenue: 4800, sales: { api: 4800 }, wanted: { api: 6400 }, turnedAway: 0.25 }] };
  assert.equal(plain(turnedAwayNews(short)), "You hadn't the compute for everyone, and turned away 25% of customers and $1.60M of sales.");
  assert.equal(turnedAwayNews(start), "");
  const over = (g: Game) => plain(turnedAwayTruth({ ...g, outcome: "finished" }));
  // The quarter before, everyone who wanted $6.08M of sales was served.
  assert.equal(over(short), "Customers Turned away 13% from Q1 2023, and $1.60M of sales");
  assert.equal(over(start), "Customers Nobody turned away for want of compute");
  assert.deepEqual([turnedAwayTruth(short), over(owning(24, 400))], ["", ""], "not while there's still a game to play, or before there was a limit");
});

test("the sizes to choose from go up to all that the pool and cash allow, from 2023", () => {
  const most = (g: Game, machines = false) => sizesFor(g, "train", machines).at(-1);
  const rich: Game = { ...at(26), cash: 1e6 };
  assert.equal(most({ ...rich, quarter: 24 }), 32000);
  assert.equal(most(rich), 8240);
  assert.equal(most({ ...rich, clusters: [{ bought: 25 }] }), 8490, "even with machines left on customers, as the rest has to come from somewhere");
  assert.equal(most({ ...rich, rented: 6240 }), 2000);
  // Compute rents at 0.6035 of its first price.
  assert.equal(most({ ...rich, cash: 2000 }), 3314, "cash is the limit");
  assert.equal(most({ ...rich, cash: 4700 }), 7788);
  assert.equal(most({ ...rich, cash: 4700, clusters: [{ bought: 25 }] }, true), 8038, "machines do the first 250k");
  for (const cash of [2000, 4700, 4701.3]) {
    const g = { ...rich, cash };
    assert.equal(blocked(g, { type: "train", family: "Attention", size: most(g)! }), null);
    assert.notEqual(blocked(g, { type: "train", family: "Attention", size: most(g)! + 1 }), null);
  }
  assert.deepEqual(sizesFor({ ...rich, rented: 8100 }, "train", false), []);
  assert.equal(sizesFor({ ...rich, rented: 8100 }, "test", false).at(-1), 140);
  for (const g of [rich, { ...rich, rented: 5000 }]) for (const size of sizesFor(g, "train", false)) assert.equal(blocked(g, { type: "train", family: "Attention", size }), null);
});

test("a size that takes all the cash there is has to be chosen, and never comes up by itself", () => {
  const g: Game = { ...at(26), cash: 230 }, near = (wanted: number) => sizeNear(g, "train", false, wanted);
  assert.deepEqual(sizesFor(g, "train", false), [200, 250, 300, 381]);
  assert.deepEqual([100, 260, 380, 381, 400, 6400].map(near), [200, 250, 300, 381, 300, 300]);
  assert.equal(sizeNear({ ...g, cash: 1e5 }, "train", false, 400), 400);
  assert.equal(sizeNear({ ...g, cash: 1 }, "train", false, 400), 200, "there has to be something to show, though it can't be paid for");
});

test("a run that takes the whole pool needs every machine, however old they are", () => {
  const g: Game = { ...needing(owning(25, 400, 20, 22), 1, 400), cash: 1e5, focus: 9 }, size = sizesFor(g, "train", false).at(-1)!;
  assert.equal(plain(savingOn(g, size, false)), "Leave on customers The run needs them all");
  assert.match(plain(savingOn(g, size, true)), /^Use your machines Do \d+k, save \$\d+k$/);
  assert.equal(machinesUnusable(apply(g, { type: "test", family: "Attention", size })), "Your machines are busy until next quarter.");
  // The same with nothing left to rent.
  const spent = { ...g, rented: 8000 }, rest = sizesFor(spent, "test", true).at(-1)!;
  assert.deepEqual([true, false].map((use) => plain(savingOn(spent, rest, use)).replace(/\$\d+k/, "$")), ["Use your machines Do it all, save $", "Leave on customers The run needs them all"]);
});

test("machines that a run can't do without are said to be on it, wherever the player would rather have them", () => {
  const g: Game = { ...needing(owning(25, 400, 24, 24), 1, 400), cash: 1e5, focus: 9 };
  assert.equal(plain(savingOn(g, 8000, false)), "Leave on customers Save $400k on serving");
  assert.equal(plain(savingOn(g, 8200, false)), "Leave on customers All but 200k, save $300k");
  assert.equal(plain(savingOn(g, 8500, false)), "Leave on customers The run needs them all");
  assert.match(rentLine(g, 8200), /^Rent for 8\.00M:/);
  assert.match(rentLine(g, 8000), /^Rent today:/);
});

test("Buy says when another cluster would serve customers who'd otherwise be turned away", () => {
  // Next quarter's limit is 9M, and they need 10M.
  const g = needing(owning(28, 400), 1.25, 10000);
  assert.match(buyLine(g), /It would also serve customers you'd have to turn away, worth \$800k of sales a quarter\./);
  assert.doesNotMatch(buyLine(strained(0)), /turn away/, "a run is over by then");
});

test("Buy counts what customers use, and says from 2022 that machines will cover less of it", () => {
  const less = "Customers use more compute every quarter, so your machines will cover less of that as time goes on.";
  assert.doesNotMatch(buyLine(owning(CONFIG.limitNotice - 1, 1200)), /[Cc]ustomers (will )?use more/);
  assert.match(buyLine(owning(CONFIG.limitNotice, 1200)), /From Q1 2023 customers will use more compute every quarter, so your machines will cover less of that as time goes on\.$/);
  // Serving cost $300k last quarter, and at 1.25 units a dollar it took 375k of compute.
  const line = buyLine(needing(owning(28, 1200), 1.25, 375));
  assert.match(line, /or save up to \$200k of what serving customers costs\./);
  assert.ok(line.endsWith(`At last quarter's sales it would save $200k a quarter. ${less}`), line);
});

/** The same company with data centres of these sizes, each arriving in some quarter. */
const building = (g: Game, ...centres: [size: number, arrives: number][]): Game => ({ ...g, centres: centres.map(([size, arrives]) => ({ size, ordered: arrives - CONFIG.centreDelay })) });

test("Build is offered from Q1 2023 for as long as one would arrive in time", () => {
  assert.deepEqual([24, 25, 36, 37].map((q) => canBuild(at(q))), [false, true, true, false]);
});

test("Build says what it costs now and later, when it arrives, what it gives next to what customers need, and what it leaves", () => {
  const g = { ...needing(owning(28, 400), 1.21, 1060, 1210), cash: 40000 };
  assert.equal(plain(buildLine(g, 5000)), "Costs $11.25M now and $11.25M when it arrives in Q4 2024, which you can't put off or cancel. It gives 5.00M of compute a quarter, 5% less each quarter after, for $500k a quarter, used or not. Here now, it would save $1.00M a quarter. By Q4 2024 the same sales will need 1.62M to 2.33M, and you could get 9.84M without it.");
  // They need 10M, and can rent 9M next quarter.
  assert.match(plain(buildLine(needing(owning(28, 400), 1.25, 10000), 2500)), /Here now, it would save \$2\.00M a quarter and serve customers you'd turn away, worth \$3\.19M of sales\. By/);
  assert.match(plain(buildLine(at(28), 2500)), /^Costs \$5\.625M now and \$5\.625M when it arrives /, "the two add up to its price");
  assert.match(plain(buildLine(at(28), 10000)), /^Costs \$22\.50M now and \$22\.50M /);
  assert.match(plain(buildLine(at(28), 2500)), /used or not\. Your customers needed none last quarter, so it would save nothing yet\.$/);
  assert.deepEqual([2500, 10000].map((size) => plain(centreLabel(String(size)))), ["2.50M $11.25M", "10.00M $45.00M"]);
  // Nothing on sale, and $150k a quarter to find.
  const idle = (cash: number): Game => ({ ...newGame(1), quarter: 25, cash });
  assert.equal(whatOrderingLeaves(idle(20000), 2500), "Leaves $14.38M: 20+ quarters of runway.");
  assert.equal(whatOrderingLeaves(idle(13250), 2500), "Leaves $7.63M: 7.5 quarters of runway.");
  assert.equal(whatOrderingLeaves(idle(12250), 2500), `<b class="bad">The $6.63M left lasts 5.0 quarters, just 1.0 of them after the second payment.</b>`);
  assert.equal(whatOrderingLeaves(idle(11850), 2500), `<b class="bad">The $6.22M left lasts 4.0 quarters, none of them after the second payment.</b>`);
  assert.equal(whatOrderingLeaves(idle(11250), 2500), `<b class="bad">The $5.63M left lasts 3.9 quarters, so you couldn't make the second payment.</b>`);
  assert.equal(whatOrderingLeaves(idle(5624), 2500), "");
  assert.deepEqual([13250, 12250].map((cash) => buildLabel(idle(cash), 2500)), ["Order it for $5.625M now", "Bet the company"]);
});

test("the view of compute shows data centres on their way, when each arrives and what's still to pay, then what they give and what one would sell for", () => {
  const view = (g: Game) => plain(computeView(g)).replace(/^.* How needs grow \. /, "");
  assert.equal(view(building(owning(29, 400), [5000, 32])), "Data centre 5.00M in Q4 2024, $11.25M due");
  assert.equal(view(building(owning(29, 400), [5000, 30], [2500, 32])), "Data centre 5.00M in Q2 2024, $11.25M due Data centre 2.50M in Q4 2024, $5.625M due");
  assert.equal(view(building(owning(29, 400), [5000, 29])), "Data centre 5.00M New this quarter. Upkeep $500k . Sell for $9.00M");
  assert.equal(view(building(owning(29, 400, 27), [5000, 28], [2500, 30])),
    "1 cluster 238k Data centre 4.75M Data centre 2.50M in Q2 2024, $5.625M due New this quarter. Upkeep $550k . Sell cluster for $380k Sell data centre for $8.55M");
  assert.match(view(building(owning(31, 400, 27, 28), [2500, 29], [10000, 30])), / Sell oldest cluster for \$343k Sell oldest data centre for \$4\.06M$/);
  assert.match(view(building(owning(31, 400), [2500, 29], [10000, 30])), / Sell the oldest for \$4\.06M$/);
});

test("the rates that usage may grow at can always be read, by pointing or by keyboard once a deal or a data centre needs the room", () => {
  const all = "The same sales need 6%, 10% or 14% more. Nobody says which.";
  assert.ok(plain(computeView(owning(29, 400, 27))).includes(all));
  for (const g of [building(owning(29, 400), [5000, 28]), building(owning(29, 400), [5000, 20]), dealing(30, 29, 27)]) {
    assert.ok(!plain(computeView(g)).includes(all));
    const hint = /<span class="hint" tabindex="0" role="note" aria-label="([^"]*)" data-tip="([^"]*)">/.exec(computeView(g))!;
    assert.deepEqual([hint[1], hint[2]], Array(2).fill(`You can rent 3% more each quarter. ${all}`));
  }
});

test("selling a data centre takes a second step, which says what it leaves, what serving would cost again and who'd be turned away", () => {
  // They need 10M, and can rent 9M.
  const g = { ...building(needing(owning(29, 400), 1.25, 10000), [2500, 29]), cash: 10000 };
  assert.match(computeView(g, false, true), /id="confirm-sell-centre" data-do="sellCentre" >Sell/);
  assert.doesNotMatch(computeView(g), /confirm-sell/);
  assert.match(whatSellingLeaves(g, { type: "sellCentre" }), /^Leaves \$14\.50M\. .* Upkeep falls by \$250k a quarter, but serving costs \$2\.00M more\. It would also turn away customers worth \$3\.19M of sales a quarter\. You can't undo it\.$/);
  const used: Game = { ...g, machinesUsed: 29, machinesLeft: 100 };
  assert.match(computeView(used, false, true), /class="why">Some of your machines' compute .*disabled/s);
  assert.equal(soldCentreNews(g), "You sold a data centre for $4.50M. Someone else can worry about the electricity.");
});

test("ordering a data centre, paying for it and its arrival are each told", () => {
  const start = { ...owning(28, 400), cash: 1e5 };
  let g = apply(start, { type: "build", size: 5000 });
  assert.equal(orderedNews(g), "Your data centre arrives in Q4 2024, when the other $11.25M is due. So far it's a field.");
  for (let i = 0; i < 3; i++) g = apply(g, { type: "endQuarter" });
  assert.deepEqual([paidLine(g), arrivedNews(g)], ["", ""]);
  g = apply(g, { type: "endQuarter" });
  assert.equal(plain(paidLine(g)), "−$11.25M for your data centre");
  assert.equal(arrivedNews(g), "Your data centre has arrived, and gives 5.00M of compute from this quarter.");
  assert.equal(arrivedNews(building(owning(28, 400), [5000, 28], [2500, 28])), "Your 2 data centres have arrived, and give 7.50M of compute from this quarter.");
});

test("the end screen names the data centre when a company closes with one to pay for, and counts those it still has", () => {
  const start: Game = { ...newGame(1), quarter: 25, cash: 9000 };
  let g = apply(start, { type: "build", size: 2500 });
  while (!g.outcome) g = apply(g, { type: "endQuarter" });
  assert.equal(centreInClosing(g), " That was after the second payment on your data centre, which took $5.625M.");
  let early = apply({ ...start, cash: 5825 }, { type: "build", size: 2500 });
  while (!early.outcome) early = apply(early, { type: "endQuarter" });
  assert.equal(centreInClosing(early), " You'd put $5.625M into a data centre that never arrived, with as much again still to pay.");
  assert.equal(centreInClosing({ ...start, outcome: "bankrupt" }), "");
  const over = building({ ...owning(CONFIG.quarters, 400), stake: 0.5, outcome: "finished" }, [2500, CONFIG.quarters]);
  assert.equal(machinesInScore(over), " That counts $2.25M for your data centre, at what it'd sell for.");
  assert.equal(machinesInScore({ ...over, clusters: [{ bought: CONFIG.quarters - 1 }] }), " That counts $2.45M for your machines and data centre, at what they'd sell for.");
});

test("with data centres the sizes to choose from go past 32M, and the evidence board can label them", () => {
  const g: Game = { ...building(at(33), [10000, 33], [10000, 33], [10000, 33], [10000, 33]), cash: 1e6 };
  const sizes = sizesFor(g, "train", true);
  assert.deepEqual(sizes.slice(-3).map(Math.floor), [40000, 50000, 50134]);
  assert.equal(blocked({ ...g, focus: 9 }, { type: "train", family: "Attention", size: sizes.at(-1)!, machines: true }), null);
  assert.equal(sizesFor({ ...at(24), cash: 1e6 }, "train", false).at(-1), 32000, "not before there are any");
  const labels = [...evidenceBoard(g, { width: 1200, height: 300, plan: { effective: 230000, label: "This run" } }).matchAll(/text-anchor="middle">([\d.]+[kM])</g)].map((m) => m[1]);
  assert.deepEqual(labels.slice(-4), ["25.6M", "51.2M", "102.4M", "204.8M"]);
});

test("a run on a data centre shows it at work, and a bad run says what one would sell for", () => {
  const start: Game = { ...building({ ...newGame(1), quarter: 25, cash: 1e5 }, [2500, 25]), clusters: [{ bought: 24 }] };
  const room = (size: number) => describeRoom(roomFor(apply(start, { type: "train", family: "Attention", size, machines: true })));
  assert.deepEqual([200, 2000, 5000].map(room), ["Your own machines at work on the run.", "Your own machines and data centre at work on the run.", "Your own machines, data centre and rented racks at work on the run."]);
  assert.match(plain(optionsAfterRun(afterBadRun({ quarter: 25, focus: 0, clusters: [{ bought: 24 }], centres: [{ size: 2500, ordered: 21 }] }))), /^Open now: selling your cluster for \$400k or selling your data centre for \$4\.50M\./);
});

test("everything said about data centres is the same until a quarter ends whatever the usage will be", () => {
  const said = (usageRate: number) => {
    const made = building(needing(owning(29, 800), 1.1, 200, 220), [2500, 29], [5000, 30]);
    const g: Game = { ...made, cash: 15000, secret: { ...made.secret, usageRate } };
    return [2500, 5000].flatMap((size) => [buildLine(g, size), whatOrderingLeaves(g, size), buildLabel(g, size)]).concat(computeView(g, false, true), whatSellingLeaves(g, { type: "sellCentre" }), orderedNews(apply(g, { type: "build", size: 2500 })));
  };
  assert.deepEqual(said(0.06), said(0.14));
});

test("everything said about compute, and all that the office shows, is the same until a quarter ends whatever the usage will be", () => {
  for (let quarter = CONFIG.usageFrom; quarter < CONFIG.quarters; quarter++) {
    const said = (usageRate: number) => {
      const made = { ...needing(owning(quarter, 800, quarter - 1, quarter - 2, quarter), 1.1, 200, 220), cash: 1500, focus: 9 };
      const g: Game = { ...made, secret: { ...made.secret, usageRate } };
      const bought = apply(g, { type: "buy" }), sold = apply(g, { type: "sell" });
      const killed = play(g, [{ type: "train", family: "Attention", size: 800, machines: true }, { type: "kill" }]).at(-1)!;
      return [
        computeView(g, true), buyLine(g), whatBuyingLeaves(g), whatSellingLeaves(g), savingOn(g, 400, true), savingOn(g, 400, false), onRun(g, 200), whatItLeaves(g, 800), whatItLeaves(g, 800, true),
        trainLabel(g, "text", "Attention", 900), usageTruth(g), turnedAwayTruth(g), ...[400, 8000].flatMap((size) => [turnsAway(g, size), turnsAwayWords(g, size)]), sizesFor(g, "train", true), optionsAfterRun(killed), ...[g, bought, sold, killed].flatMap((then) => [describeOffice(officeFor(then)), remarkFor(g, then), computeView(then, true)]),
      ];
    };
    assert.deepEqual(said(0.06), said(0.14), `quarter ${quarter}`);
  }
});

test("when a quarter ends, only what customers needed and your own machines tell how fast usage grows", () => {
  const told = (usageRate: number) => {
    const start = owning(CONFIG.usageFrom - 1, 400);
    let g: Game = { ...start, cash: 1e5, models: [{ modality: "text", family: "Attention", score: 60, margin: 2, quarter: 1, techniques: [] }], secret: { ...start.secret, capabilities: [60], usageRate } };
    const shown = [];
    while (!g.outcome) {
      const next = apply(g, { type: "endQuarter" });
      shown.push([next.headlines, cuesFor(g, { type: "endQuarter" }, next, new Set()), remarkFor(g, next), describeOffice(officeFor(next)), buyLine({ ...next, history: [] })]);
      g = next;
    }
    return shown;
  };
  assert.deepEqual(told(0.06), told(0.14));
});

/** A company selling the API in some quarter, with 40% of itself left and the cloud deal signed in another, or not at all. */
const dealing = (quarter: number, signed: number | null, ...bought: number[]): Game => ({
  ...needing(owning(quarter, 400, ...bought), 1.25, 1900, 2000), stake: 0.4, cash: 1e5, focus: 9, deal: signed === null ? null : { signed, used: null, left: 0 },
});

test("the cloud deal says what it takes and what the player would still own, how much compute it gives and from when to when", () => {
  assert.equal(offerLine(dealing(29, null)),
    "A cloud giant offers 4.00M of compute a quarter for six quarters, Q2 2024 to Q3 2025, with no rent to pay. It wants 8% of the company, which would take your share from 40% to 37%. Runs take it before anything you rent, and customers get the rest. What's left over each quarter is lost. You can't sell the deal or end it early.");
});

test("a deal signed too late for all its quarters says how many are left before it's signed", () => {
  assert.doesNotMatch(offerLine(dealing(34, null)), /game ends/);
  assert.match(offerLine(dealing(35, null)), /a quarter for five quarters, Q4 2025 to Q4 2026, .* <b class="bad">It's a six-quarter deal, but the game ends after five\.<\/b>$/);
  assert.match(offerLine(dealing(39, null)), /a quarter for one quarter, Q4 2026, .* the game ends after one\.<\/b>$/);
});

test("signing says what comes when, and the player is told when it's over", () => {
  assert.equal(signedNews(apply(dealing(29, null), { type: "deal" })), "You've signed, and own 37%. The cloud deal gives 4.00M of compute a quarter from Q2 2024 to the end of Q3 2025.");
  const ends = (quarter: number) => { const g = dealing(quarter, 29); return dealOver(g, apply(g, { type: "endQuarter" })); };
  assert.deepEqual([29, 30, 34, 36].map(ends), ["", "", "", ""]);
  assert.equal(ends(35), "The cloud deal is over, and its 4.00M of compute a quarter has gone with it.");
});

test("the view of compute shows the deal, how much of it is in use and when it ends, until it does", () => {
  const says = (g: Game) => plain(dealView(g));
  assert.equal(says(dealing(29, 29)), "Cloud deal: 4.00M Q2 2024 to Q3 2025.");
  assert.equal(says(dealing(30, 29)), "Cloud deal: 4.00M to Q3 2025.");
  assert.equal(says(dealing(37, 36)), "Cloud deal: 4.00M to Q4 2026.");
  assert.equal(says(apply(dealing(30, 29), { type: "test", family: "Attention", size: 1500 })), "Cloud deal: 4.00M , 1.50M in use, to Q3 2025.");
  assert.deepEqual([dealing(29, null), dealing(36, 29)].map(says), ["", ""]);
  assert.match(plain(computeView(dealing(30, 29))), /^Compute Pool 13\.27M .* Cloud deal: 4\.00M to Q3 2025\./);
  assert.match(plain(computeView(apply(dealing(30, 29), { type: "test", family: "Attention", size: 1500 }))), /^Compute Pool left 11\.77M /);
});

test("what's said about a job counts what the deal does for it, and asks about machines only for what's left", () => {
  const g = dealing(30, 29, 29);
  assert.equal(plain(rentLine(g, 3000)), "Rent today: nothing , as the cloud deal covers it.");
  assert.equal(plain(rentLine(g, 4200, true)), "Rent today: nothing , as the cloud deal and your machines can do it all.");
  assert.match(plain(rentLine(g, 5000)), /^Rent for 1\.00M: \$557k/);
  assert.match(noNeed(g, 4000), /The cloud deal can do this without your machines/);
  assert.equal(noNeed(g, 4001), "");
  assert.equal(noNeed(dealing(30, null, 29), 100), "");
  assert.deepEqual([onRun(g, 3000, true), onRun(g, 4200, true)], [false, true]);
  // The machines do the 200k the deal can't, and what's left of them serves customers.
  assert.match(plain(savingOn(g, 4200, true)), /^Use your machines Save \$\d+k, serving too$/);
  assert.match(plain(savingOn(g, 5000, true)), /^Use your machines Do 250k, save \$139k$/);
  const free = apply({ ...smooth(), quarter: 30, deal: g.deal }, { type: "train", family: "Attention", size: 400 });
  assert.match(plain(killChoice(free.run!)), /None of it was rented, so there's nothing to recover/);
  assert.match(unfinishedNews({ ...free, run: null, evidence: runs().evidence, lastRun: { kind: "lost", run: free.run!, refund: 0, score: null, adopted: false } }), /^The run was lost, and the compute that went into it with it\./);
  assert.equal(describeRoom(roomFor(free)), "The cloud giant's racks at work on the run.");
  const at = (clusters: Game["clusters"], size: number, machines = false) =>
    describeRoom(roomFor(apply({ ...smooth(), quarter: 30, deal: g.deal, clusters }, { type: "train", family: "Attention", size, machines })));
  assert.equal(at([], 10000), "The cloud giant's racks and rented racks at work on the run.");
  assert.equal(at([{ bought: 29 }], 4200, true), "Your own machines and the cloud giant's racks at work on the run.");
  assert.equal(at([{ bought: 29 }], 6000, true), "Your own machines, the cloud giant's racks and rented racks at work on the run.");
});

test("Buy says so when the deal leaves another cluster nothing to save", () => {
  assert.match(buyLine(dealing(30, 29)), /At last quarter's sales it would save nothing while the cloud deal lasts, as that covers it all\./);
  assert.match(buyLine(dealing(35, 29)), /At last quarter's sales it would save \$200k a quarter\./, "the deal is over by the time it arrives");
});

test("nothing said about the deal depends on how fast usage grows", () => {
  const said = (usageRate: number) => {
    const made = dealing(32, 29, 31), g: Game = { ...made, secret: { ...made.secret, usageRate } };
    return [offerLine({ ...g, deal: null }), computeView(g, true), buyLine(g), rentLine(g, 5000, true), savingOn(g, 5000, true), whatItLeaves(g, 9000), turnsAway(g, 12000)];
  };
  assert.deepEqual(said(0.06), said(0.14));
});

/** A company in some quarter that sold $8.00M through the API last quarter, for 2.50M of compute, and has a model good enough for anyone. */
const offered = (quarter = 30, more: Partial<Game> = {}): Game => ({
  ...needing(owning(quarter, 8000), 1.25, 2500), stake: 0.4, cash: 1e5, focus: 9,
  models: [{ modality: "text", family: "Attention", score: 99, margin: 2, quarter: 1, techniques: [] }],
  secret: { ...newGame(1).secret, capabilities: [60] }, ...more,
});
type Terms = [customer: string, size: number, fee: number, signed: number, last: number];
/** The same company with contracts signed. */
const promisedTo = (g: Game, ...contracts: Terms[]): Game => ({
  ...g, contracts: contracts.map(([customer, size, fee, signed, last]) => ({ customer, size, fee, signed, quarters: last - signed + 1, score: 0 })),
});
const HALFWAY: Terms = ["Halfway Airlines", 2000, 3000, 29, 32], LIDS: Terms = ["The Museum of Lids", 1000, 900, 30, 31];

test("Sign is offered from Q1 2023, and goes in the last quarter once there's nothing left to sign", () => {
  assert.deepEqual([24, 25, 40].map((q) => canSign(offered(q))), [false, true, true]);
  assert.deepEqual([30, 40].map((q) => canSign(apply(offered(q), { type: "sign" }))), [true, false]);
});

test("Sign says who's asking, what it pays, the compute it takes next to what's left, how long it lasts and what breaking it costs", () => {
  const g = offered();
  assert.equal(offerBlurb(g), "$2.00M a quarter for 2.55M of compute");
  assert.equal(plain(offerTerms(g)), "Marrow and Pip Grocery is asking. It wants to know why people buy one onion. It pays $2.00M a quarter for 2.55M of compute, for two quarters, this one to Q3 2024. It wants a text model that scores at least 53. You have 9.27M of compute left. Your other customers needed 2.50M last quarter. Signing adds about $580k this quarter, by last quarter's figures.");
  // A data centre that saved $800 of the others' bill with each 1k of compute now has to serve this customer, and that's more than the rent.
  assert.match(plain(offerTerms({ ...g, centres: [{ size: 2500, ordered: 26 }] })), /Signing costs about \$2\dk this quarter, by last quarter's figures\.$/);
  assert.match(offerTerms({ ...g, rented: poolLeft(g) - 2552 }), /Signing costs about \$[\d.]+M this quarter, by/);
  assert.equal(plain(contractLine(g)), "If a quarter ends without all of that left, you've broken the contract: you get no fee, pay $4.00M and lose the rest. You can't end it early. The board counts fees as sales, but investors ignore them, as they won't last.");
  assert.match(plain(offerTerms(promisedTo(g, HALFWAY))), /You have 9\.27M of compute left, with 2\.00M of it promised already\./);
  assert.equal(contractNews(apply(g, { type: "sign" })), "You've signed. Marrow and Pip Grocery pays $2.00M a quarter for 2.55M of compute, to the end of Q3 2024.");
  // The end of the game cuts it short, and only then.
  for (const quarter of [37, 38, 39, 40]) {
    const offer = offerNow(offered(quarter))!, left = CONFIG.quarters - quarter + 1;
    const says = offerTerms(offered(quarter));
    assert.equal(/when the game ends|as the game then ends/.test(says), left === 1 || offer.quarters > left, `${quarter}`);
  }
  assert.match(offerTerms(offered(40)), /for this quarter only, as the game then ends/);
});

test("Sign says why there's nothing to sign, and warns when there isn't the compute", () => {
  const signed = apply(offered(), { type: "sign" });
  assert.deepEqual([offerBlurb(signed), offerTerms(signed), contractLine(signed)], ["", "", "You've signed this quarter's offer. There'll be another in Q3 2024."]);
  assert.equal(signingTurnsAway(offered()), "");
  const left = (compute: number) => { const g = offered(); return plain(signingTurnsAway({ ...g, rented: poolLeft(g) - compute })); };
  assert.equal(left(2551), "There isn't enough compute left for it this quarter, so you'd break it at once.");
  assert.equal(left(2552 + 1250), "Turns away 50% of customers and about $4.00M of sales, by last quarter's figures. Signing's effect on cash is then a rougher guess.");
  assert.equal(left(2552 + 2501), "");
});

test("the view of compute shows what's promised only while a contract is running, in no more than a line", () => {
  const g = offered(), view = (g: Game) => plain(computeView(g));
  assert.doesNotMatch(view(g), /romised/);
  assert.match(view(promisedTo(g, HALFWAY)), /^Compute Pool 9\.27M Promised 2\.00M to Q4 2024 Others needed 2\.50M To spare 4\.77M Rent up to 9\.27M/);
  const two = promisedTo(g, HALFWAY, LIDS);
  assert.match(view(two), /Promised 3\.00M to Q4 2024 .* To spare 3\.77M Rent/);
  assert.match(computeView(two), /tabindex="0" role="note" aria-label="Halfway Airlines: 2\.00M to Q4 2024, for \$3\.00M a quarter\. The Museum of Lids: 1\.00M to Q3 2024, for \$900k a quarter"/);
  // The oldest is served first, and one that will be broken takes no compute.
  const short = { ...two, rented: poolLeft(two) - 2500 };
  assert.match(view(short), /Promised 2\.00M Others needed .* You're about to break the contract with The Museum of Lids, for \$1\.80M\./);
  assert.doesNotMatch(view({ ...two, quarter: 33 }), /romised/, "both are over");
});

test("Train and Experiment say whose contract a run would break and what that costs, before customers are turned away or with nobody else to serve", () => {
  const g = promisedTo(offered(), HALFWAY, LIDS), left = Math.floor(poolLeft(g));
  assert.equal(turnsAway(g, 1000), "Leaves enough for every customer, by last quarter's figures.");
  assert.equal(plain(turnsAway(g, left - 2000)), "Breaks the contract with The Museum of Lids, which costs $1.80M and the rest of its fees. Turns away all your customers and about $8.00M of sales, by last quarter's figures.");
  assert.match(plain(turnsAway(g, left)), /^Breaks the contracts with Halfway Airlines and The Museum of Lids, which costs \$7\.80M and the rest of their fees\./);
  assert.equal(turnsAwayWords(g, left), ", breaks the contracts with Halfway Airlines and The Museum of Lids, turns away 100% of customers");
  const alone = { ...g, products: [], history: [] };
  assert.deepEqual([turnsAway(alone, 1000), plain(turnsAway(alone, left))], ["", "Breaks the contracts with Halfway Airlines and The Museum of Lids, which costs $7.80M and the rest of their fees."]);
  // The most that keeps every promise is one of the sizes to choose from, and one more would be allowed.
  const sizes = sizesFor(g, "test", false);
  assert.ok(sizes.includes(left - 3000));
  assert.deepEqual([left - 3000, left - 2999].map((size) => wouldBreak(g, size).length), [0, 1]);
  assert.equal(blocked(g, { type: "test", family: "Attention", size: left }), null);
  assert.deepEqual(sizes, [...new Set(sizes)].sort((a, b) => a - b));
});

test("selling machines or a data centre says if it would break a contract", () => {
  const g = promisedTo({ ...offered(30), clusters: [{ bought: 29 }] }, HALFWAY);
  assert.doesNotMatch(whatSellingLeaves(g), /Breaks/);
  assert.match(plain(whatSellingLeaves({ ...g, rented: poolLeft(g) - 250 - 1900 })), /Breaks the contract with Halfway Airlines, which costs \$6\.00M and the rest of its fees\. You can't undo it\.$/);
  // The machines left go back to customers, which can save more than the contract did.
  const many = { ...g, clusters: Array.from({ length: 6 }, () => ({ bought: 29 })) };
  const sale = plain(whatSellingLeaves({ ...many, rented: poolLeft(many) - 1500 - 500 }));
  assert.match(sale, /a quarter\. .*Breaks the contract with Halfway Airlines/);
  assert.doesNotMatch(sale, /serving costs/);
});

test("a quarter's summary says what contracts paid, what serving them cost, and which were broken or have run their course", () => {
  const g = promisedTo(offered(), HALFWAY, LIDS), end: Action = { type: "endQuarter" };
  const ends = apply(g, end), h = ends.history.at(-1)!;
  assert.match(plain(feesLines(ends)), /^\+\$3\.90M from contracts −\$1\.\d\dM serving them$/);
  assert.equal(feesLeft(ends), h.contracts!.fees - h.contracts!.cost);
  assert.deepEqual([brokenNews(ends), servedNews(ends)], ["", ""]);
  assert.equal(servedNews(apply(ends, end)), "The contract with The Museum of Lids is over, and nobody had to call a lawyer.");
  const broke = apply({ ...g, rented: poolLeft(g) - 2500 }, end);
  assert.equal(plain(brokenNews(broke)), "You hadn't the compute you'd promised, and broke the contract with The Museum of Lids. That cost $1.80M.");
  assert.match(plain(feesLines(broke)), / −\$1\.80M for breaking a promise$/);
  assert.equal(brokenNews(apply(broke, end)), "", "it's only news once");
  const plainQuarter = apply(offered(), end);
  assert.deepEqual([feesLines(plainQuarter), feesLeft(plainQuarter), brokenNews(plainQuarter), servedNews(plainQuarter), investorsIgnore(plainQuarter), feesInScore(plainQuarter)], ["", 0, "", "", "", ""]);
  assert.match(investorsIgnore(ends), /Investors ignore the \$3\.90M that contracts paid last quarter/);
  // The bars show both, as the board counts both.
  assert.match(revenueChart(ends), /revenue \$[\d.]+M, contracts \$3\.90M, cash/);
  assert.equal(revenueChart(ends).match(/class="rev fees /g)!.length, 1);
});

test("the end screen says what contracts paid in all, how many were broken and what that cost, and whether one finished the company", () => {
  const g = promisedTo(offered(39), ["Halfway Airlines", 2000, 3000, 38, 40], ["The Museum of Lids", 1000, 900, 39, 40]), end: Action = { type: "endQuarter" };
  const kept = apply(apply(g, end), end);
  assert.equal(plain(contractsTruth(kept)), "Contracts Signed 2, which paid $7.80M. Broke none");
  assert.match(feesInScore(kept), /\$3\.90M that contracts paid last quarter, but it adds nothing to what the company is worth/);
  assert.equal(contractsTruth(apply(g, end)), "", "not while there's still a game to play");
  assert.equal(contractsTruth(apply(offered(40), end)), "", "nobody signed anything");
  const broke = apply({ ...g, cash: 100, products: [], researchers: 30, rented: poolLeft(g) - 2500 }, end);
  assert.equal(broke.outcome, "bankrupt");
  assert.equal(plain(contractsTruth(broke)), "Contracts Signed 2, which paid $3.00M. Broke 1, which cost $1.80M");
  assert.match(plain(contractsTruth(apply({ ...g, cash: 100, products: [], researchers: 30, rented: poolLeft(g) }, end))), /Signed 2, which paid nothing\. Broke 2/);
  assert.equal(promiseInClosing(broke), " That was after $1.80M for breaking the contract with The Museum of Lids.");
  assert.equal(promiseInClosing({ ...kept, outcome: "bankrupt" }), "");
});

test("nothing said about contracts depends on how fast usage grows, or tells of an offer still to come", () => {
  const said = (change: Partial<Game["secret"]>) => {
    const made = promisedTo(offered(32), HALFWAY), g: Game = { ...made, secret: { ...made.secret, ...change } };
    return [offerBlurb(g), offerTerms(g), contractLine(g), signingTurnsAway(g), computeView(g, true), turnsAway(g, 7000), turnsAwayWords(g, 7000), sizesFor(g, "train", false), contractLine(apply(g, { type: "sign" }))];
  };
  const { offers } = newGame(1).secret, now = 32 - CONFIG.offersFrom;
  assert.deepEqual(said({ usageRate: 0.06 }), said({ usageRate: 0.14 }));
  assert.deepEqual(said({ offers: offers.map((o, i) => (i > now ? newGame(2).secret.offers[i]! : o)) }), said({}));
});

test("the end screen says how fast usage grew, unless the game ended before it did", () => {
  const over = (quarter: number, usageRate = 0.1): Game => ({ ...at(quarter), outcome: "bankrupt", secret: { ...newGame(1).secret, usageRate } });
  assert.equal(usageTruth(over(CONFIG.usageFrom)), "");
  assert.equal(plain(usageTruth(over(CONFIG.usageFrom + 1))), "Usage Grew 10% a quarter from Q1 2023");
  assert.match(usageTruth(over(CONFIG.quarters, 0.14)), /Grew 14% a quarter/);
  assert.equal(usageTruth({ ...over(30), outcome: null }), "", "nobody says while there's still a game to play");
});

test("Train and Experiment say what your machines would save on the job and on customers, or why they can't be used", () => {
  // Serving cost $100k last quarter, and compute is at 85% of its first price.
  const g = owning(9, 400, 8);
  const says = (size: number) => [true, false].map((use) => plain(savingOn(g, size, use)));
  assert.deepEqual(says(1000), ["Use your machines Do 250k, save $213k", "Leave on customers Save $100k on serving"]);
  // It needs a fifth of them, and the rest can still serve everyone.
  assert.deepEqual(says(50), ["Use your machines Save $143k, serving too", "Leave on customers Save $100k on serving"]);
  assert.equal(plain(savingOn(owning(9, 0, 8), 50, true)), "Use your machines Do it all, save $43k", "there's nobody to serve");
  assert.equal(plain(savingOn(owning(9, 0, 8), 50, false)), "Leave on customers Save nothing on serving");
  assert.equal(whyBusy(g), "");
  const some = apply(g, { type: "test", family: "Attention", size: 50, machines: true });
  assert.equal(whyBusy(some), "", "the rest can still be used");
  assert.equal(plain(savingOn(some, 1000, true)), "Use your machines Do 200k, save $170k");
  assert.equal(plain(machinesView(some)), "Your machines 1 cluster 250k 50k of it in use. New this quarter. Upkeep $50k . Sell for $400k");
  const busy = apply(g, { type: "test", family: "Attention", size: 250, machines: true });
  assert.equal(whyBusy(busy), "Your machines are busy until next quarter.");
  // Without any here, there's no choice to explain.
  assert.deepEqual([newGame(1), owning(9, 400, 9)].map(whyBusy), ["", ""]);
  assert.equal(plain(machinesView(busy)), "Your machines 1 cluster 250k All of it in use. New this quarter. Upkeep $50k . Sell for $400k");
});

test("machines go where they save more as the size changes, until the player chooses, and only when they can be used", () => {
  const g = owning(9, 400, 8);
  assert.deepEqual([50, 120, 1000].map((size) => onRun(g, size)), [true, true, true]);
  // With enough customers to fill them, they stay there unless nothing else would make a run possible.
  const full = { ...owning(9, 1200, 8), cash: 500 };
  assert.deepEqual([50, 500, 800].map((size) => onRun(full, size)), [false, false, true]);
  assert.deepEqual([onRun(full, 100, true), onRun(g, 1000, false)], [true, false]);
  const busy = apply(g, { type: "test", family: "Attention", size: 250, machines: true });
  assert.deepEqual([busy, newGame(1), owning(9, 400, 9)].flatMap((none) => [onRun(none, 1000), onRun(none, 1000, true)]), Array(6).fill(false));
});

test("what the player reads about a run on their own machines counts only the rent they pay", () => {
  const g = { ...owning(5, 0, 4), cash: 1100 };
  assert.equal(rentLine(g, 750, true), "Rent for 500k: <b>$461k</b>, at 92% of the Q1 2017 price.");
  assert.equal(rentLine(g, 250, true), "Rent today: <b>nothing</b>, as your machines can do it all.");
  assert.equal(trainLabel(g, "text", "Attention", 750, true), "Train Attention for $461k");
  assert.equal(trainLabel(g, "image", "Attention", 250, true), "Train Attention on images for no rent");
  assert.equal(whatItLeaves(g, 750, true), "Leaves $639k: 3.2 quarters of runway.");
  assert.equal(trainLabel(g, "text", "Attention", 1250, true), "Bet the company");
  assert.equal(whatItLeaves(g, 1250, true), "<b class=\"bad\">If it fails, the $178k left lasts 0.9 quarters.</b>");
  const free = apply({ ...smooth(), clusters: [{ bought: 0 }] }, { type: "train", family: "Attention", size: 250, machines: true });
  assert.match(plain(killChoice(free.run!)), /^Kill the run .*no rent to recover/);
  assert.match(unfinishedNews(apply(free, { type: "kill" })), /^You killed the run\. There was no rent to recover\. The evidence board/);
});

test("with no rent to pay, the price of compute is named where it's explained", () => {
  assert.match(priceNote(shortFrom(19, 12), false), /^The price falls 2% a quarter/);
});

test("buying says when the machines arrive", () => {
  assert.equal(boughtNews(owning(5, 400, 5)), "Your machines arrive in Q2 2018, and start serving customers then.");
});

test("selling takes a second step, which says what it leaves and what changes, or why it can't be done", () => {
  // Serving cost $100k last quarter, and the team costs $150k. One cluster covers all the serving and two do no more.
  const g = { ...owning(9, 400, 7, 8), cash: 1000, researchers: 12 };
  assert.equal(whatSellingLeaves(g), "Leaves $1.38M. Runway goes from 3.3 to 5.5 quarters. Upkeep falls by $50k a quarter. You can't undo it.");
  assert.equal(whatSellingLeaves(apply(g, { type: "sell" })), "Leaves $1.78M. Runway goes from 5.5 to 5.9 quarters. Upkeep falls by $50k a quarter, but serving costs $100k more. You can't undo it.");
  assert.match(whatSellingLeaves({ ...owning(9, 400, 8), cash: 1000 }), /Runway stays profitable\./);
  // Without its cluster, serving takes $150k of $600k in sales, so the team costs $60k a quarter more than is left.
  assert.match(whatSellingLeaves({ ...owning(9, 600, 8), cash: 650, researchers: 10 }), /Runway goes from profitable to 17\.5 quarters\./);
  const [shut, open] = [machinesView(g), machinesView(g, true)];
  assert.doesNotMatch(shut, /data-do/);
  assert.match(shut, /data-toggle="sell" aria-expanded="false" aria-label="Sell the oldest cluster for \$380k"/);
  assert.match(open, /aria-expanded="true"/);
  assert.match(plain(open), /You can't undo it\. Sell the oldest cluster for \$380k$/);
  assert.doesNotMatch(open, /disabled/);
  const busy = apply(g, { type: "test", family: "Attention", size: 50, machines: true });
  for (const [stuck, why] of [[busy, /Some of your machines' compute has worked on a job this quarter, so none of them can be sold/], [owning(9, 400, 9), /until they arrive next quarter/]] as const) {
    assert.match(machinesView(stuck, true), why);
    assert.match(machinesView(stuck, true), /data-do="sell" disabled/);
  }
  assert.equal(soldNews(g), "You sold a cluster for $380k. The cash is yours now, and so is the space.");
});

test("the end screen says what machines added to the player's score, and nothing without any", () => {
  const over = (...bought: number[]): Game => ({ ...owning(CONFIG.quarters, 400, ...bought), stake: 0.5, outcome: "finished" });
  assert.equal(machinesInScore(over()), "");
  assert.equal(machinesInScore(over(CONFIG.quarters - 1, CONFIG.quarters - 2)), " That counts $390k for your machines, at what they'd sell for.");
});

test("the office shows the machines you own from the quarter they arrive, and those on their way, apart from rented racks", () => {
  const shown = (...bought: number[]) => { const { racks, owned, coming } = officeFor(owning(9, 400, ...bought)); return [racks, owned, coming]; };
  assert.deepEqual(shown(), [0, 0, 0]);
  assert.deepEqual(shown(9), [0, 0, 1], "bought this quarter");
  assert.deepEqual(shown(8), [0, 1, 0], "here now");
  assert.deepEqual(shown(3, 5, 8, 9, 9), [0, 3, 2]);
  const sold = { ...owning(9, 400, 3, 5), clusters: [{ bought: 5 }] };
  assert.equal(officeFor(sold).owned, 1, "what's owned now, not what once was");
});

test("the office shows as rented only the racks that were, not the work your own machines did", () => {
  const racks = (size: number, machines: boolean, type: Job = "test") => {
    const g = { ...owning(9, 0, 8, 8), cash: 1e4 };
    return officeFor(apply(g, { type, family: "Attention", size, machines })).racks;
  };
  assert.deepEqual([racks(400, false), racks(400, true)], [2, 0], "two clusters do all 400k");
  assert.deepEqual([racks(900, false), racks(900, true)], [3, 2], "or 500k of 900k");
  assert.deepEqual([racks(900, false, "train"), racks(900, true, "train"), racks(500, true, "train")], [3, 2, 0]);
  // The biggest rental stays, whatever the machines do later. A finished or killed run counts as it did while it ran.
  const later = play({ ...owning(9, 0, 8), cash: 1e4 }, [{ type: "test", family: "Attention", size: 400 }, { type: "train", family: "Attention", size: 250, machines: true }, { type: "kill" }]);
  assert.deepEqual(later.map((g) => officeFor(g).racks), [0, 2, 2, 2]);
});

test("the training screen shows whose machines are doing the run: the player's own, rented racks, or both", () => {
  const room = (size: number, machines: boolean, clusters: Game["clusters"]) => {
    const g = apply({ ...newGame(1), quarter: 10, cash: 1e5, clusters }, { type: "train", family: "Attention", size, ...(machines && { machines }) });
    return [roomFor(g), describeRoom(roomFor(g))];
  };
  const two = [{ bought: 9 }, { bought: 9 }];
  assert.deepEqual(room(500, true, two), [{ racks: 0, owned: 2 }, "Your own machines at work on the run."]);
  assert.deepEqual(room(900, true, two), [{ racks: 2, owned: 2 }, "Your own machines and rented racks at work on the run."]);
  assert.deepEqual(room(900, false, two), [{ racks: 3, owned: 0 }, "Rented racks at work on the run."], "they were left on customers");
  assert.deepEqual(room(200, true, two), [{ racks: 0, owned: 1 }, "Your own machines at work on the run."], "the other is still on customers");
  assert.deepEqual(room(250, true, [{ bought: 9 }, { bought: 10 }]), [{ racks: 0, owned: 1 }, "Your own machines at work on the run."], "one has yet to arrive");
});

test("the view of your machines, the office and the training screen agree about which are busy", () => {
  // Three clusters give 250k each, and jobs fill them one at a time.
  const start: Game = { ...smooth(), quarter: 10, focus: 9, cash: 1e5, clusters: [{ bought: 9 }, { bought: 9 }, { bought: 9 }] };
  const [idle, tested, running, killed, next] = play(start, [
    { type: "test", family: "Attention", size: 100, machines: true }, { type: "train", family: "Attention", size: 300, machines: true }, { type: "kill" }, { type: "endQuarter" },
  ]) as [Game, Game, Game, Game, Game];
  const says = (g: Game) => [officeFor(g).busy, /3 clusters 750k .*?(?=New)/.exec(plain(machinesView(g)))![0].trim(), /3 clusters.*?(?=with)/.exec(describeOffice(officeFor(g)))![0].trim()];
  assert.deepEqual(says(idle), [0, "3 clusters 750k", "3 clusters of your own,"]);
  assert.deepEqual(says(tested), [1, "3 clusters 750k 100k of it in use.", "3 clusters of your own, 1 working on a job,"]);
  assert.deepEqual(says(running), [2, "3 clusters 750k 400k of it in use.", "3 clusters of your own, 2 working on a job,"]);
  assert.equal(roomFor(running).owned, 2, "the rest of the first, and some of the second");
  assert.deepEqual(says(killed), says(running), "killing the run doesn't free them");
  assert.equal(officeFor(next).busy, 0);
  // A run that rents everything leaves the experiment's cluster out of it.
  assert.equal(roomFor(apply(tested, { type: "train", family: "Attention", size: 300 })).owned, 0);
  // The run has only what the experiment left, which is all in the third.
  const third = play(start, [{ type: "test", family: "Attention", size: 500, machines: true }, { type: "train", family: "Attention", size: 400, machines: true }]).at(-1)!;
  assert.deepEqual([roomFor(third).owned, ...says(third)], [1, 3, "3 clusters 750k All of it in use.", "3 clusters of your own, all working on a job,"]);
});

test("the office's description mentions the machines you own, and says which racks are rented", () => {
  const tried: Evidence = { kind: "test", modality: "text", family: "Attention", effective: 400, size: 400, cost: 400, reading: 20, margin: 4, quarter: 1 };
  const says = (...bought: number[]) => describeOffice(officeFor({ ...owning(9, 400, ...bought), cash: 1e5, evidence: [tried] }));
  assert.match(says(), /colleagues at work\. 2 rented server racks running\.$/);
  assert.match(says(8), /2 rented server racks running\. 1 cluster of your own, with the office cat asleep on it\.$/);
  assert.match(says(7, 8, 9), /2 clusters of your own, with the office cat asleep on one, and 1 more on its way\.$/);
  assert.match(says(9), /A space marked out for the cluster on its way\.$/);
  assert.match(says(9, 9), /A space marked out for the 2 clusters on their way\.$/);
});

test("someone remarks on machines being bought, and again when they arrive", () => {
  const rich = { ...newGame(1), cash: 1e5, focus: 20 };
  const [start, bought, again, here, later] = play(rich, [{ type: "buy" }, { type: "buy" }, { type: "endQuarter" }, { type: "endQuarter" }]);
  assert.deepEqual(remarkFor(start!, bought!), { who: "team", text: "Will it fit through the door?" });
  assert.deepEqual(remarkFor(bought!, again!), { who: "team", text: "Will it fit through the door?" });
  assert.deepEqual(remarkFor(again!, here!), { who: "you", text: "Mind the paint. They're ours." });
  assert.equal(remarkFor(here!, later!), null);
  const [one, none] = play(later!, [{ type: "sell" }, { type: "sell" }]).slice(1);
  assert.deepEqual(remarkFor(later!, one!), { who: "team", text: "Mind the cat!" });
  assert.deepEqual(remarkFor(one!, none!), { who: "you", text: "Who's going to tell the cat?" });
});

test("the office shows a data centre going up from the quarter it's ordered, then lit, and gone once it's sold", () => {
  const shown = (g: Game) => { const { centres, rising } = officeFor(g); return [centres, rising]; };
  const states = play({ ...newGame(1), quarter: 25, cash: 1e6, focus: 9 }, [{ type: "build", size: 2500 }, { type: "endQuarter" }, { type: "build", size: 10000 }, ...Array<Action>(4).fill({ type: "endQuarter" }), { type: "sellCentre" }]);
  assert.deepEqual(states.map(shown), [
    [0, []], [0, [0]], [0, [0.25]], [0, [0.25, 0]], [0, [0.5, 0.25]], [0, [0.75, 0.5]], [1, [0.75]], [2, []], [1, []],
  ]);
  assert.deepEqual(shown(apply(states.at(-1)!, { type: "sellCentre" })), [0, []]);
});

test("the office's description says which data centres are lit and which are going up, and nothing without any", () => {
  const says = (...arrives: number[]) => describeOffice(officeFor(building({ ...newGame(1), quarter: 30, cash: 1e5 }, ...arrives.map((a): [number, number] => [2500, a]))));
  assert.match(says(), /at work\.$/);
  assert.match(says(34), /at work\. A data centre going up in the distance\.$/);
  assert.match(says(31, 33), /at work\. 2 data centres going up in the distance\.$/);
  assert.match(says(30), /at work\. A data centre of your own, lit up in the distance\.$/);
  assert.match(says(29, 30, 31), /at work\. 2 data centres of your own, lit up in the distance, and 1 more going up\.$/);
});

test("someone remarks on a data centre being ordered, on its arrival and on its sale", () => {
  const states = play({ ...newGame(1), quarter: 25, cash: 1e6, focus: 9 }, [{ type: "build", size: 2500 }, { type: "build", size: 2500 }, ...Array<Action>(5).fill({ type: "endQuarter" }), { type: "sellCentre" }, { type: "sellCentre" }]);
  assert.deepEqual(states.slice(1).map((g, i) => remarkFor(states[i]!, g)?.text ?? null), [
    "There's a cow in it.", "There's a cow in it.", null, null, null, "You can see it from here!", null, "Leave the cow.", "Who gets the cow?",
  ]);
});

test("nothing the office shows or anyone says about data centres depends on a hidden truth", () => {
  const seen = (secret: Partial<Game["secret"]>) => {
    const start = { ...newGame(1), quarter: 25, cash: 1e6, focus: 9 };
    const states = play({ ...start, secret: { ...start.secret, ...secret } }, [{ type: "build", size: 5000 }, ...Array<Action>(4).fill({ type: "endQuarter" }), { type: "sellCentre" }]);
    return states.map((g, i) => [officeFor(g), describeOffice(officeFor(g)), i ? remarkFor(states[i - 1]!, g) : null]);
  };
  const { profiles } = newGame(1).secret;
  assert.deepEqual(seen({ usageRate: 0.06, takeoff: 9, hotMarket: "Consumer" }), seen({ usageRate: 0.14, takeoff: 12, hotMarket: "Enterprise", profiles: { ...profiles, text: { Recurrent: "plateau", Convolutional: "scaler", Attention: "steady" } } }));
});

test("until the shortage starts, the office and what people say are the same whenever it will", () => {
  const seen = (shortage: number) => {
    const year = Array<Action[]>(8).fill([{ type: "buy" }, { type: "train", family: "Attention", size: 400 }, { type: "kill" }, { type: "endQuarter" }]).flat();
    year.push({ type: "sell" }, { type: "sell" });
    const start = { ...smooth(), quarter: 12 };
    const states = play({ ...start, focus: 20, secret: { ...start.secret, shortage } }, year);
    return states.map((g, i) => [g.quarter, officeFor(g), describeOffice(officeFor(g)), i ? remarkFor(states[i - 1]!, g) : null]);
  };
  assert.deepEqual(seen(21), seen(24));
});

test("the end screen says when the shortage came, unless the game ended first", () => {
  assert.equal(shortageTruth(shortFrom(15, 14)), "");
  for (const quarter of [15, 18, 19, CONFIG.quarters]) assert.match(shortageTruth(shortFrom(15, quarter)), /Q3 2020/);
});

test("what the player reads about a run separates its size from its rent", () => {
  const g = { ...newGame(1), cash: 1100, quarter: 5 };
  assert.equal(trainLabel(g, "text", "Attention", 500), "Train Attention for $461k");
  assert.equal(trainLabel(g, "text", "Attention", 1000), "Bet the company");
  assert.equal(whatItLeaves(g, 1000), "<b class=\"bad\">If it fails, the $178k left lasts 1.2 quarters.</b>");
  const running = apply({ ...smooth(), cash: 1100, quarter: 5 }, { type: "train", family: "Attention", size: 1000 });
  assert.match(killChoice(running.run!), /recover \$346k/);
  const killed = apply(running, { type: "kill" });
  assert.match(unfinishedNews(killed), /^You killed the run and recovered \$346k, .* at 1\.00M\.$/);
  assert.match(evidenceBoard(killed, { width: 400, height: 300 }), /at a size of 1\.00M:/);
  assert.match(evidenceTable(killed), /<td>1\.00M<\/td>/);
});

test("the kill button says what would come back", () => {
  const running = apply({ ...smooth(), cash: 1100 }, { type: "train", family: "Attention", size: 1000 });
  assert.match(killChoice(running.run!), /recover \$375k/);
  assert.match(killChoice(apply(running, { type: "continue" }).run!), /recover \$250k/);
});

test("the player is told the chance of a spike before committing, and why it's raised", () => {
  const start = { ...newGame(1), cash: 1e5, quarter: MODALITIES.video.opens };
  assert.equal(spikeLine(start, "text", 400), "Spike chance 30%.");
  assert.equal(spikeLine(start, "text", 1600), "Spike chance 43%: 8 times the smallest run.");
  const tried = apply(start, { type: "test", family: "Recurrent", size: 500 });
  assert.equal(spikeLine(tried, "text", 1000), "Spike chance 30%.");
  assert.equal(spikeLine(tried, "text", 1200), "Spike chance 32%: 2.4 times the biggest you've finished.");
  assert.equal(spikeLine(tried, "text", 32000), "Spike chance 50%: 64 times the biggest you've finished.");
  // What was tried on text says nothing about images.
  assert.equal(spikeLine(tried, "image", 1600), "Spike chance 43%: 8 times the smallest run on images.");
  assert.equal(spikeLine(apply(start, { type: "test", modality: "image", family: "Recurrent", size: 500 }), "image", 2000),
    "Spike chance 37%: 4 times the biggest you've finished.");
  // A dear modality is judged by what the size comes to there, for the smallest run too.
  assert.equal(spikeLine(start, "video", 400), "Spike chance 30%.");
});

test("what's said about the chance of a spike is the same whatever the hidden truth is", () => {
  const start = apply({ ...newGame(1), cash: 1e5 }, { type: "test", family: "Recurrent", size: 500 });
  const other: Game = { ...start, secret: newGame(5).secret };
  assert.notDeepEqual(start.secret, other.secret);
  assert.equal(spikeLine(start, "text", 3200), spikeLine(other, "text", 3200));
});

test("a run that's a bet while a data centre is still to be paid for says how much of the runway comes after that", () => {
  /** What a run costing over half the cash says if it leaves this much. Each quarter costs $150k, and $250k more for each data centre once its $5.625M is paid. In a shortage, so that a run can cost enough. */
  const leaving = (cash: number, ...due: [number, number][]) => {
    const from = building({ ...shortFrom(24, 26), cash: 1e6 }, ...due), size = 8000;
    return whatItLeaves({ ...from, cash: cash + rentFor(from, size) }, size);
  };
  assert.equal(leaving(6500, [2500, 29]), `<b class="bad">If it fails, the $6.50M left lasts 4.1 quarters, just 1.1 of them after paying for your data centre.</b>`);
  assert.equal(leaving(6080, [2500, 29]), `<b class="bad">If it fails, the $6.08M left lasts 3.0 quarters, none of them after paying for your data centre.</b>`);
  assert.equal(leaving(3000, [2500, 29]), `<b class="bad">If it fails, the $3.00M left lasts 2.5 quarters, so you couldn't pay for your data centre.</b>`);
  assert.match(leaving(3000, [2500, 28], [2500, 29]), /, so you couldn't pay for your data centres\.<\/b>$/);
  assert.equal(leaving(250), `<b class="bad">If it fails, the $250k left lasts 1.7 quarters.</b>`, "with none to pay for");
});

test("a run that could finish the company is called a bet, with how long it would last", () => {
  const g = { ...newGame(1), cash: 1100 };
  assert.equal(trainLabel(g, "text", "Attention", 1000), "Bet the company");
  assert.equal(whatItLeaves(g, 1000), "<b class=\"bad\">If it fails, the $100k left lasts 0.7 quarters.</b>");
  assert.equal(whatItLeaves({ ...g, cash: 1200 }, 1000), "<b class=\"bad\">If it fails, the $200k left lasts 1.3 quarters.</b>");
  assert.equal(trainLabel(g, "text", "Attention", 500), "Train Attention for $500k");
  assert.equal(trainLabel(g, "image", "Attention", 500), "Train Attention on images for $500k");
  assert.equal(whatItLeaves(g, 500), "Leaves $600k: 4.0 quarters of runway.");
});

test("the key explains unfinished runs once there's one to see", () => {
  assert.match(legend(runs(), "text"), /Unfinished run/);
  assert.doesNotMatch(legend(runs(), "image"), /Unfinished run/);
  assert.doesNotMatch(legend(newGame(1), "text"), /Unfinished run/);
});

test("the wide range of an early forecast stays inside the board", () => {
  const [run, unfinished] = runs().evidence;
  const board = (reading: number) => evidenceBoard({ ...newGame(1), evidence: [run!, { ...unfinished!, reading }] }, { width: 500, height: 400 });
  for (const reading of [-6, 70]) {
    const ys = [...board(reading).matchAll(/class="bar[^>]* y1="([\d.-]+)" y2="([\d.-]+)"/g)].flatMap((m) => [Number(m[1]), Number(m[2])]);
    assert.equal(ys.length, 4);
    assert.ok(ys.every((y) => y >= 24 && y <= 362), `${reading}: ${ys}`);
  }
});

test("the board of techniques says which products can't do without one", () => {
  const rows = techniqueBoard(newGame(1)).split("<li>").slice(1);
  const needed = rows.filter((row) => row.includes("Needed for"));
  assert.equal(needed.length, 1);
  assert.match(needed[0]!, /Tool use[\s\S]*Needed for Command line coding and GUI coding\./);
});

test("agents aren't mentioned before Q1 2024, and then the board says what helps them and what they can't do without", () => {
  const opens = PRODUCTS.agents.opens;
  const shown = (quarter: number) => { const g = at(quarter); return [techniqueBoard(g), ...TECHNIQUE_IDS.map((t) => effectLine(g, t))].join(" "); };
  assert.doesNotMatch(shown(opens - 1), /agents/i);
  const board = techniqueBoard(at(opens));
  assert.match(board, /Tool use[^]*Full: GUI coding, Agents\. Half: Command line coding\. Needed for Command line coding, GUI coding and Agents\./);
  assert.match(board, /Reasoning effort[^]*Only at high effort\. Needed for Agents\./);
  assert.match(effectLine(at(opens), "context"), /2\.5 to Agents/);
  assert.match(openingNews(at(opens - 1), at(opens)), /^You can now sell agents/);
  assert.equal(openingNews(at(opens), at(opens + 1)), "");
});

test("launching agents says how much compute they take next to everything else, and nothing else needs to", () => {
  assert.equal(appetiteLine("agents"), "The same sales take three times the compute of other products, but cost no more.");
  for (const id of PRODUCT_IDS) if (id !== "agents") assert.equal(appetiteLine(id), "");
});

test("the board says which techniques rivals have, and their quality is a guess until you have a reading", () => {
  const states = studied();
  const adopted = (g: Game): Game => ({ ...g, rivalTechniques: ["context"] });
  assert.doesNotMatch(techniqueBoard(states[0]!), /Rivals have it/);
  assert.equal(techniqueBoard(adopted(states[0]!)).match(/Rivals have it/g)!.length, 1);
  assert.deepEqual([rivalIsGuess(states[0]!, "api"), rivalIsGuess(adopted(states[0]!), "api")], [false, true]);
  assert.equal(rivalIsGuess(adopted(states[0]!), "chat"), false, "longer context does nothing for Chat");
  assert.equal(rivalIsGuess(adopted(states[2]!), "api"), false, "it has been read by now");
});

test("an update gets a remark that doesn't say how much it helped", () => {
  const trained = play(smooth(), story.slice(1, 6)).at(-1)!;
  const before: Game = { ...trained, projects: [{ technique: "feedback", steps: 3, readings: [], worked: 0 }] };
  const after = apply(before, { type: "update" });
  assert.equal(remarkFor(before, after)!.text, "It's picked up a thing or two.");
  const strong = (g: Game): Game => ({ ...g, secret: { ...g.secret, strengths: { ...g.secret.strengths, feedback: "breakthrough" } } });
  assert.deepEqual(remarkFor(strong(before), strong(after)), remarkFor(before, after));
});

test("the board of techniques says what a reading of efficient serving means, and what serving costs once it's finished", () => {
  const work: Action[] = [{ type: "research", technique: "serving" }, { type: "endQuarter" }];
  const start = { ...newGame(1), cash: 1e5 };
  const states = [start, ...play(start, [...work, ...work, ...work])];
  assert.match(techniqueBoard(start), /Serving customers costs 25% of revenue\./);
  assert.match(techniqueBoard(states.at(-3)!), /Efficient serving: [^"]*which would put serving at about \d+% of revenue/);
  assert.match(techniqueBoard(states.at(-1)!), /Serving customers costs (10|15|23)% of revenue\./);
});

/** Every state while efficient training of some strength is researched, an experiment first, up to the step that finishes it. */
function trained(strength: Strength): Game[] {
  const g = { ...newGame(1), cash: 1e5, researchers: 4 };
  const step: Action = { type: "research", technique: "training" };
  return play({ ...g, secret: { ...g.secret, strengths: { ...g.secret.strengths, training: strength } } },
    [{ type: "test", family: "Attention", size: 100 }, step, { type: "endQuarter" }, step, { type: "endQuarter" }, step]);
}

test("the player is told what efficient training could do, what each reading of it means, and the true figure once it's finished", () => {
  const [start, , read] = trained("solid") as [Game, Game, Game];
  assert.equal(effectLine(start, "training"), "A breakthrough makes every experiment and run go 75% further, a solid technique 35% and a dead end 5%. ");
  assert.match(effectLine(read, "training"), / Your latest reading points to about \d+%\.$/);
  assert.equal(readingMeans("training", 3), ", which would make every run go about 20% further");
  assert.equal(companyNote(start, "training"), "It then works for every experiment and run you start, straight away.");
  assert.match(techniqueBoard(start), /Makes every experiment and run go further\./);
  assert.match(techniqueBoard(read), /Efficient training: [^"]*which would make every run go about \d+% further/);
  for (const [strength, further] of [["breakthrough", "75%"], ["solid", "35%"], ["deadEnd", "5%"]] as const) {
    const done = trained(strength).at(-1)!;
    assert.equal(companyNote(done, "training"), `Every experiment and run now goes ${further} further.`);
    assert.equal(effectLine(done, "training"), "");
    assert.match(techniqueBoard(done), new RegExp(`Every experiment and run goes ${further} further\\.`));
    assert.match(techniqueBoard(done), /Working/);
  }
});

test("until efficient training is finished, nothing on screen gives away how strong it is but its readings", () => {
  const said = (g: Game) => [
    techniqueBoard(g), techniqueChoice(g, "training"), effectLine(g, "training"), companyNote(g, "training"), describeOffice(officeFor(g)),
    ...(["text", "video"] as const).flatMap((m) => [likelyFigures(g, "Attention", 3200, m), likelyWords(g, "Attention", 3200, m), spikeLine(g, m, 3200), countsAsLine(g, m, 3200)]),
    evidenceBoard(g, { width: 500, height: 400, plan: { effective: effectiveSize(g, 3200), label: "This run", family: "Attention" } }), evidenceTable(g),
  ];
  /** The same game, with the same readings, had it been dealt another strength. */
  const dealt = (g: Game, training: Strength): Game => ({ ...g, secret: { ...g.secret, strengths: { ...g.secret.strengths, training } } });
  const states = trained("solid");
  states.slice(0, -1).forEach((g, i) => {
    for (const strength of ["breakthrough", "deadEnd"] as const) {
      assert.deepEqual(said(dealt(g, strength)), said(g), `${strength}, state ${i}`);
      if (i) assert.deepEqual(remarkFor(dealt(states[i - 1]!, strength), dealt(g, strength)), remarkFor(states[i - 1]!, g));
    }
  });
  const [before, done] = states.slice(-2) as [Game, Game];
  assert.notDeepEqual(said(dealt(done, "breakthrough")), said(done), "the test would notice");
  assert.equal(remarkFor(before, done)!.text, "We wrote it all down.");
});

test("the player is told how the six techniques are dealt, and at the end what each was worth", () => {
  assert.equal(dealLine(newGame(1)), "Of six techniques, one is a breakthrough (10 points), one a dead end (1) and four are solid (5).");
  const truths = techniqueTruths(trained("deadEnd").at(-1)!);
  assert.equal(truths.match(/<dt>/g)!.length, 6);
  assert.match(truths, /<dt>Efficient training<\/dt><dd>The dead end, at 1\. You read /);
});

/** Every state while shared foundations of some strength is researched, by a company whose text model has two techniques, up to the step that finishes it. */
function foundations(strength: Strength): Game[] {
  const g = newGame(1), step: Action = { type: "research", technique: "shared" };
  const model = (modality: "text" | "image", techniques: TechniqueId[]) => ({ modality, family: "Attention", score: 60, margin: 2, quarter: 1, techniques }) satisfies Model;
  return play({
    ...g, cash: 1e5, quarter: CONFIG.sharedFrom, models: [model("text", ["feedback", "tools"]), model("image", [])],
    secret: { ...g.secret, capabilities: [60, 60], strengths: { ...g.secret.strengths, shared: strength } },
  }, [{ type: "launch", product: "image" }, step, { type: "endQuarter" }, step, { type: "endQuarter" }, step]);
}

test("the player is told what shared foundations could do, what a reading of it means, and the true share once it's finished", () => {
  const [start, , read] = foundations("solid") as [Game, Game, Game];
  assert.match(effectLine(start, "shared"), /a share of the 10\.0 points .*: 80% for a breakthrough, 40% for a solid technique, 5% for a dead end\./);
  assert.match(effectLine(read, "shared"), /Your latest reading points to about \d+%\.$/);
  assert.match(techniqueBoard(read), /Shared foundations: [^"]*which would carry over about \d+% of what text's techniques are worth/);
  for (const [strength, share, points] of [["breakthrough", "80%", "8.0"], ["solid", "40%", "4.0"], ["deadEnd", "5%", "0.5"]] as const) {
    const done = foundations(strength).at(-1)!;
    assert.match(companyNote(done, "shared"), new RegExp(`now gain ${share} .*: ${points.replace(".", "\\.")} points`));
    assert.match(techniqueBoard(done), new RegExp(`Products beyond text gain ${share}`));
  }
});

test("until shared foundations is finished, only its readings say how strong it is", () => {
  const said = (g: Game) => [techniqueBoard(g), techniqueChoice(g, "shared"), effectLine(g, "shared"), companyNote(g, "shared"), describeOffice(officeFor(g)), String(quality(g, "image"))];
  const dealt = (g: Game, shared: Strength): Game => ({ ...g, secret: { ...g.secret, strengths: { ...g.secret.strengths, shared } } });
  const states = foundations("solid");
  for (const g of states.slice(0, -1)) for (const strength of ["breakthrough", "deadEnd"] as const) assert.deepEqual(said(dealt(g, strength)), said(g));
  assert.notDeepEqual(said(dealt(states.at(-1)!, "breakthrough")), said(states.at(-1)!), "the test would notice");
});

test("nothing mentions shared foundations until it opens, and then the news, the board and the truths do", () => {
  const [before, after] = [-1, 0].map((n) => ({ ...newGame(1), quarter: CONFIG.sharedFrom + n })) as [Game, Game];
  for (const say of [techniqueBoard, techniqueTruths, dealLine]) {
    assert.doesNotMatch(say(before), /shared foundations/i);
    assert.match(say(after), /shared foundations/i);
  }
  assert.match(openingNews(before, after), /work on audio\..* You can now research shared foundations\.$/);
});

/** What the note beside revenue and the one for launching say in some quarter, to someone who has seen these markets take off. */
const notes = (quarter: number, ...tookOff: Market[]) => [takeoffNote, takeoffBrief].map((note) => note({ ...newGame(1), quarter, tookOff }));

test("the takeoff notes give the rule and its dates, and name a market only once the player has seen it take off", () => {
  for (const [quarter, says] of [
    [7, /between Q4 2018 and Q2 2020.*3 times|3 times.*between Q4 2018 and Q2 2020/i],
    [7, /between Q1 2022 and Q4 2023/],
    [13, /by Q2 2020.*Q4 2023/i],
    [14, /3 times its old size.*Q4 2023/],
    [20, /3 times its old size.*Q4 2023/],
    [21, /3 times its old size.*by Q4 2023/],
    [28, /Both markets have (now )?taken off.*3 times/],
  ] as const) for (const note of notes(quarter)) {
    assert.match(note, says);
    assert.doesNotMatch(note, /Enterprise|Consumer/);
  }
  for (const note of notes(12, "Consumer")) assert.match(note, /^Consumer has taken off.*Enterprise .*between Q1 2022 and Q4 2023/);
  // Someone who has seen only one can't tell whether it was the first, so the date must hold for the other either way.
  for (const note of notes(24, "Enterprise")) assert.match(note, /^Enterprise has taken off.*Consumer .*by Q4 2023/);
  for (const note of [...notes(24, "Enterprise", "Consumer"), ...notes(30, "Consumer")]) assert.match(note, /^Both markets have (now )?taken off/);
});

test("the second takeoff is news in its own right", () => {
  const seen = (...tookOff: Market[]): Game => ({ ...newGame(1), tookOff, history: Array.from({ length: tookOff.length }, (_, i) => ({ quarter: i + 1, revenue: 1, sales: {}, saved: 0, cash: 0 })) });
  const [none, one, both] = [seen(), seen("Consumer"), seen("Consumer", "Enterprise")];
  assert.equal(takeoffNews(none, none), "");
  assert.match(takeoffNews(none, one), /^Consumer has taken off!/);
  assert.match(takeoffNews(one, both), /^Enterprise has taken off!/);
  assert.match(takeoffNews(none, both), /^Consumer and Enterprise have taken off!/);
  assert.deepEqual([remarkFor(none, one)!.text, remarkFor(one, both)!.text], ["We've taken off!", "We've taken off again!"]);
});

test("the revenue chart has room for every quarter of the game", () => {
  const history = Array.from({ length: CONFIG.quarters }, (_, i) => ({ quarter: i + 1, revenue: 100 + i, sales: {}, saved: 0, cash: 0 }));
  const svg = revenueChart({ ...newGame(1), history });
  const width = Number(/viewBox="0 0 (\d+)/.exec(svg)![1]);
  const bars = [...svg.matchAll(/class="rev [^"]*" x="([\d.]+)"[^>]* width="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
  assert.equal(bars.length, CONFIG.quarters);
  bars.forEach(([x, wide], i) => assert.ok(wide > 4 && x + wide <= (bars[i + 1]?.[0] ?? width), `bar ${i + 1} at ${x}`));
});

test("two runs that land on top of each other at the biggest size are both on the board", () => {
  const run = { kind: "run", modality: "text", family: "Attention", effective: 43200, size: 32000, cost: 32000, reading: 61, margin: 2, quarter: 28 } as const;
  for (const width of [300, 420, 520]) {
    const svg = evidenceBoard({ ...newGame(1), quarter: CONFIG.quarters, evidence: [run, run] }, { width, height: 300 });
    const marks = [...svg.matchAll(/class="hit" cx="([\d.]+)"/g)].map((m) => Number(m[1]));
    assert.equal(new Set(marks).size, 2, "none hides another");
    assert.ok(marks.every((x) => x > 34 && x < width - 5), `${marks} in ${width}`);
  }
});

// By 2026 the best rivals are high enough up the board to meet it.
test("the name of a planned run and the best rival's score aren't written over each other", () => {
  for (const modality of ["text", "image", "video"] as const) for (const quarter of [25, 32, CONFIG.quarters]) for (const effective of [200, 1600, 6400, 16000]) {
    const svg = evidenceBoard({ ...newGame(1), quarter }, { width: 450, height: 300, modality, plan: { effective, label: "This run" } });
    const [plan, rival] = [/class="note" x="([\d.]+)" y="([\d.]+)" text-anchor="(\w+)">This run/, /class="note" x="([\d.]+)" y="([\d.]+)" text-anchor="(\w+)">Best rival/].map((find) => {
      const [, x, y, anchor] = find.exec(svg)!;
      return { y: Number(y), from: Number(x) - { start: 0, middle: 50, end: 100 }[anchor as "start" | "middle" | "end"] };
    });
    assert.ok(Math.abs(plan!.y - rival!.y) >= 12 || Math.abs(plan!.from - rival!.from) >= 50, `${modality} in quarter ${quarter} at ${effective}: ${JSON.stringify([plan, rival])}`);
  }
});

const IMAGES_OPEN = MODALITIES.image.opens;
const at = (quarter: number, change: Partial<Game> = {}): Game => ({ ...newGame(1), quarter, ...change });

test("the board turns between modalities once there's more than one, and until then images aren't mentioned", () => {
  const names = (g: Game, place: "view" | "reveal" = "view") => [...boardViews(g, "text", place).matchAll(/<button[^>]*>([^<]*)/g)].map((m) => m[1]);
  assert.deepEqual(names(at(IMAGES_OPEN - 1)), ["Architectures", "Techniques"]);
  assert.deepEqual(names(at(IMAGES_OPEN)), ["Text", "Images", "Techniques"]);
  assert.deepEqual([names(at(IMAGES_OPEN - 1), "reveal"), names(at(IMAGES_OPEN), "reveal")], [[], ["Text", "Images"]]);
  assert.match(boardViews(at(IMAGES_OPEN), "image", "view"), /data-board-view="image" aria-pressed="true"/);
  assert.deepEqual([choices(at(IMAGES_OPEN - 1)), choices(at(IMAGES_OPEN))], [[], ["text", "image"]]);
  assert.deepEqual([modelWord(at(1), "text"), modelWord(at(IMAGES_OPEN), "text")], ["model", "text model"]);
});

test("the player is told how to read experiments, and once images open, that each modality needs its own", () => {
  const advice = "How much an architecture improves with size matters more than any one score.";
  assert.equal(experimentAdvice(at(IMAGES_OPEN - 1)), advice);
  assert.equal(experimentAdvice(at(IMAGES_OPEN)), `${advice} Each modality needs its own experiments.`);
});

test("a quarter that opens images says so, and no other does", () => {
  assert.match(openingNews(at(IMAGES_OPEN - 1), at(IMAGES_OPEN)), /^You can now work on images\./);
  assert.equal(openingNews(at(IMAGES_OPEN), at(IMAGES_OPEN + 1)), "");
});

test("what an image model does for other products is told as it stands, by its benchmark score", () => {
  const model = (score: number) => ({ modality: "image", family: "Attention", score, margin: 2, quarter: IMAGES_OPEN, techniques: [] }) satisfies Model;
  assert.match(liftLine(at(IMAGES_OPEN), "image"), /^A model that matches the best rival also adds 3 to Chat and 3 to GUI coding\.$/);
  assert.match(liftLine(at(IMAGES_OPEN, { models: [model(9.9)] }), "image"), /^A model that matches/);
  assert.match(liftLine(at(IMAGES_OPEN, { models: [model(10)] }), "image"), /^While it keeps up with the best rival, it adds 3 to Chat and 3 to GUI coding\.$/);
  assert.equal(liftLine(at(IMAGES_OPEN), "text"), "");
});

test("the end reveals how each architecture scaled at images too, unless the game ended before they opened", () => {
  const truths = (g: Game) => profileTruths(g, (f) => f);
  const heads = (g: Game) => [...truths(g).matchAll(/<th>([^<]*)<\/th>/g)].map((m) => m[1]);
  assert.deepEqual(heads(at(IMAGES_OPEN)), ["Architecture", "Text", "Images"]);
  assert.deepEqual(heads(at(CONFIG.quarters)), ["Architecture", "Text", "Images", "Audio", "Video"]);
  assert.doesNotMatch(truths(at(IMAGES_OPEN - 1)), /Images|Text/);
  const g = at(IMAGES_OPEN);
  const other: Game = { ...g, secret: { ...g.secret, profiles: { ...g.secret.profiles, image: { Recurrent: "scaler", Convolutional: "plateau", Attention: "steady" } } } };
  const cells = [...truths(other).matchAll(/<td[^>]*>([^<]*)<\/td>/g)].map((m) => m[1]);
  assert.deepEqual(cells.filter((_, i) => i % 2), ["Best at scale", "Flattens out", "Steady"]);
});

test("the player is told what a size counts as for video before committing to it, and nothing of the kind about the rest", () => {
  const g = at(MODALITIES.video.opens);
  assert.equal(countsAsLine(g, "video", 1200), "Video takes three times text's compute to get as far, so this counts as 400k.");
  for (const m of ["text", "image", "audio"] as const) assert.equal(countsAsLine(g, m, 1200), "");
});

test("once efficient training is finished, the player is told what a size counts as, for every kind of model", () => {
  const g = { ...trained("breakthrough").at(-1)!, researchers: 2, quarter: MODALITIES.video.opens };
  for (const m of ["text", "image", "audio"] as const) assert.equal(countsAsLine(g, m, 400), "With efficient training, this counts as 700k.");
  assert.equal(countsAsLine(g, "video", 1200), "Video takes three times text's compute to get as far. With efficient training, this counts as 700k.");
  // From then on the evidence board's axis isn't just the size chosen.
  assert.match(evidenceTable(g), /<th>What the size counts as<\/th>/);
  assert.match(evidenceTable(trained("breakthrough")[1]!), /<th>Size<\/th>/);
});

test("a cheap video experiment stays on the evidence board, though it counts for less than the usual smallest size", () => {
  const cheap = { kind: "test", modality: "video", family: "Recurrent", effective: 10, size: 30, cost: 30, reading: 15, margin: 2, quarter: 25 } as const;
  const svg = evidenceBoard(at(MODALITIES.video.opens, { evidence: [cheap] }), { width: 400, height: 300, modality: "video", plan: { effective: 10, label: "This experiment" } });
  assert.match(svg, /at a size of 30k, which counts as 10k:/, "both what was chosen and what it counts as");
  assert.match(evidenceTable(at(MODALITIES.video.opens, { evidence: [cheap] }), "video"), /<th>What the size counts as<\/th>/);
  assert.match(evidenceTable(at(MODALITIES.video.opens, { evidence: [{ ...cheap, modality: "audio" }] }), "audio"), /<th>Size<\/th>/);
  const left = Number(/class="frontier" x1="(\d+)"/.exec(svg)![1]);
  for (const mark of [/class="hit" cx="([\d.]+)"/, /class="plan" x1="([\d.]+)"/]) assert.ok(Number(mark.exec(svg)![1]) >= left, "right of the axis");
});

test("the player is warned before a launch spreads the company thin, and reminded while it is", () => {
  const selling = (...ids: ProductId[]) => at(CONFIG.quarters, { products: ids.map((id) => ({ id, since: 20, effort: "normal" as const })) });
  assert.equal(spreadWarning(selling("api"), "image"), "", "two are easy");
  assert.equal(spreadWarning(selling("api", "image"), "chat"), "", "it's already in text");
  assert.match(spreadWarning(selling("api", "image"), "voice"), /^You'd then sell in three modalities\. .* takes 6 points off/);
  assert.equal(spreadLine(selling("api", "image")), "");
  assert.equal(spreadLine(selling("api", "image", "voice", "studio")), "Selling in four modalities takes 12 points off everything.");
});

test("what rivals gained in a quarter covers only text and what you have a model for", () => {
  const model = (modality: Model["modality"]): Model => ({ modality, family: "Attention", score: 20, margin: 2, quarter: 25, techniques: [] });
  assert.equal(rivalGains(at(CONFIG.quarters)), "+1.5");
  assert.equal(rivalGains(at(CONFIG.quarters, { models: [model("audio"), model("image")] })), "+1.5, or +3 on images and audio");
});

test("the comparison with rivals keeps every kind of model in view", () => {
  const model = (modality: Model["modality"], score: number): Model => ({ modality, family: "Attention", score, margin: 2, quarter: 1, techniques: [] });
  const g: Game = { ...newGame(1), quarter: MODALITIES.audio.opens, models: [model("text", 41.2), model("image", 23.4)] };
  const table = againstRivals(g, g);
  for (const shown of ["Text", "Images", "Audio", "41.2", "23.4"]) assert.ok(table.includes(shown), shown);
  assert.equal(table.match(/class="yours [^>]*style/g)?.length, 2);
  assert.equal(table.match(/class="theirs [^>]*style/g)?.length, 3);
  assert.equal(table.match(/None/g)?.length, 1, "only audio has no model");
  assert.ok(!table.includes("Video"), "it hasn't opened");
});

const reading = (effective: number, score: number, more: Partial<Evidence> = {}): Evidence =>
  ({ kind: "test", modality: "text", family: "Attention", effective, size: effective, cost: effective, reading: score, margin: 2, quarter: 1, ...more });

test("before a run, the likely score is shown beside your best model and the best rival of that modality, and says what it leaves out", () => {
  const g = at(MODALITIES.image.opens, {
    evidence: [reading(400, 30), reading(400, 12, { modality: "image" })],
    models: [{ modality: "text", family: "Attention", score: 41.2, margin: 2, quarter: 1, techniques: [] }],
  });
  const text = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  assert.match(text(likelyFigures(g, "Attention", 400, "text")), /^Likely score 30\.0 ±4\.1 Your best 41\.2 Best rival 40\.0 .*two runs in three.*spike/);
  assert.match(text(likelyFigures(g, "Attention", 800, "text")), /^Likely score 36\.0 ±5\.1 /, "it changes with the size");
  assert.match(text(likelyFigures(g, "Attention", 400, "image")), /^Likely score 12\.0 ±4\.1 Your best None Best rival 10\.0 /);
  assert.equal(likelyWords(g, "Attention", 800, "text"), "likely score 36.0, give or take 5.1, spike chance 30%");
});

test("without evidence there's no likely score, and the player is told why", () => {
  const g = at(MODALITIES.image.opens, { evidence: [reading(400, 30)] });
  assert.match(likelyFigures(g, "Recurrent", 400, "text"), /You haven't tried Recurrent yet\./);
  assert.match(likelyFigures(g, "Attention", 400, "image"), /You haven't tried Attention on images yet/);
  for (const html of [likelyFigures(g, "Recurrent", 400, "text"), likelyFigures(g, "Attention", 400, "image")]) assert.doesNotMatch(html, /±|two runs in three/);
  assert.equal(likelyWords(g, "Recurrent", 400, "text"), "no likely score, spike chance 30%");
  assert.match(likelyFigures(g, "Recurrent", 32000, "text"), /tried Recurrent yet\. Spike chance 50%: /);
});

test("the evidence board draws the likely range at the planned size, only when a run is planned and there's evidence to go by", () => {
  const g: Game = { ...newGame(1), evidence: [reading(50, 10), reading(200, 60, { family: "Recurrent" })] };
  const board = (plan: Parameters<typeof evidenceBoard>[1]["plan"]) => evidenceBoard(g, { width: 500, height: 400, plan });
  const run = { effective: 1600, label: "This run" };
  const svg = board({ ...run, family: "Attention" });
  const range = /<g class="range"[^>]*aria-label="Likely score of this run: 40\.0 ±(1[0-9]\.\d)"[^>]*>.*?<rect[^>]* x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/s.exec(svg)!;
  const [margin, x, y, width, height] = range.slice(1).map(Number) as [number, number, number, number, number];
  const line = Number(/class="plan" x1="([\d.]+)"/.exec(svg)![1]);
  assert.ok(Math.abs(x + width / 2 - line) < 0.1, "at the planned size");
  // Gridlines 10 points apart give the scale to measure it by.
  const rule = (points: number) => Number(new RegExp(`y="([\\d.]+)" text-anchor="end">${points}<`).exec(svg)![1]) - 4;
  const point = (rule(0) - rule(40)) / 40;
  assert.ok(Math.abs(height - 2 * margin * point) < 1.5, `${height} high for ±${margin}`);
  assert.ok(Math.abs(y + height / 2 - rule(40)) < 1, "around the likely score");
  assert.doesNotMatch(board(run), /class="range"/, "an experiment isn't a run");
  assert.doesNotMatch(board({ ...run, family: "Convolutional" }), /class="range"/, "nothing to go by");
  const secrets = [1, 2, 3, 4, 5].map((seed) => evidenceBoard({ ...g, secret: newGame(seed).secret }, { width: 500, height: 400, plan: { ...run, family: "Attention" } }));
  assert.equal(new Set(secrets).size, 1, "it gives away nothing hidden");
});

test("Train says how steeply an architecture climbs, or that it's a guess while it has only been tried at one size", () => {
  const plain = (html: string) => html.replace(/<[^>]*>/g, "");
  const g: Game = { ...newGame(1), evidence: [reading(50, 22), reading(50, 5, { family: "Recurrent" }), reading(800, 41, { family: "Recurrent" })] };
  assert.equal(plain(climbLine(g, "Attention", "text")), "Climb: a guess of 6.0 a doubling. Try a very different size.");
  assert.match(plain(climbLine(g, "Recurrent", "text")), /^Climb: 8\.\d ±0\.\d points each time the size doubles\.$/);
  assert.equal(climbLine(g, "Convolutional", "text"), "");
  assert.equal(climbLine(g, "Attention", "image"), "");
  for (const family of ["Attention", "Recurrent"] as const) assert.ok(likelyFigures(g, family, 400, "text").includes(climbLine(g, family, "text")));
  assert.doesNotMatch(likelyFigures(g, "Convolutional", 400, "text"), /Climb/);
});

test("the evidence board draws a line through what shows a climb, dotted where it's only expected, and names the climb beside the architecture", () => {
  const g: Game = { ...newGame(1), evidence: [reading(50, 22), reading(50, 5, { family: "Recurrent" }), reading(800, 41, { family: "Recurrent" })] };
  const board = (family?: "Attention" | "Recurrent" | "Convolutional", more = {}) =>
    evidenceBoard(g, { width: 500, height: 400, plan: family && { effective: 1600, label: "This run", family }, ...more });
  const lines = (svg: string, cls: string) => [...svg.matchAll(new RegExp(`<line class="${cls} s-(\\w+)" x1="([\\d.]+)" y1="([\\d.]+)" x2="([\\d.]+)" y2="([\\d.]+)"`, "g"))].map((m) => ({ family: m[1], ends: m.slice(2).map(Number) }));
  assert.deepEqual(lines(board(), "climb").map((l) => l.family), ["Recurrent"], "one size shows no climb");
  assert.match(board(), /data-tip="Recurrent climbs 8\.\d ±0\.\d points each time the size doubles"/);
  assert.deepEqual(lines(board(), "climb ahead"), []);
  assert.deepEqual(lines(board("Attention"), "climb ahead").map((l) => l.family), ["Attention"]);
  assert.deepEqual(lines(board("Convolutional"), "climb ahead"), [], "nothing to go by");

  // The dotted part carries straight on from the solid one to the middle of the likely range.
  const svg = board("Recurrent");
  const [solid, dashed] = [lines(svg, "climb")[0]!.ends, lines(svg, "climb ahead")[0]!.ends] as [number[], number[]];
  assert.deepEqual(dashed.slice(0, 2), solid.slice(2));
  const middle = Number(/class="range".*?<line[^>]* y1="([\d.]+)"/s.exec(svg)![1]);
  assert.ok(Math.abs(dashed[3]! - middle) < 0.1, `${dashed[3]} and ${middle}`);
  assert.deepEqual(lines(board(undefined, { reveal: true }), "climb"), [], "the truth takes its place at the end");

  const key = legend(g, "text");
  assert.match(key, /Recurrent<small>8\.\d a doubling<\/small>/);
  assert.equal(key.match(/a doubling/g)!.length, 1);
  assert.doesNotMatch(legend(g, "image"), /a doubling/);
});

/** A company whose finished runs, oldest first, came out as given. */
function finished(...runs: [size: number, score: number, more?: Partial<Pick<Evidence, "family" | "modality" | "size">>][]): Game {
  const models = runs.map(([, score, more], i): Model => ({ modality: more?.modality ?? "text", family: more?.family ?? "Attention", score, margin: 2, quarter: i + 1, techniques: [] }));
  return at(MODALITIES.image.opens, { models, evidence: runs.map(([size, score, more], i) => reading(size, score, { kind: "run", quarter: i + 1, ...more })) });
}

test("a finished run is compared with the last finished one of its kind, by size and score", () => {
  assert.equal(comparedWithLast(finished([400, 30])), "", "nothing to compare it with");
  assert.equal(comparedWithLast(finished([400, 30], [800, 39.2])), "Twice the size of your last text run, 9 points better.");
  assert.equal(comparedWithLast(finished([800, 39], [400, 38.1])), "Half the size of your last text run, 1 point worse.");
  assert.equal(comparedWithLast(finished([400, 30], [1000, 30.4])), "2.5 times the size of your last text run, about the same score.");
  assert.equal(comparedWithLast(finished([1000, 30], [300, 20])), "30% of the size of your last text run, 10 points worse.");
  assert.equal(comparedWithLast(finished([400, 30], [410, 33])), "The same size as your last text run, 3 points better.");
  assert.equal(comparedWithLast({ ...finished([400, 30], [800, 39]), quarter: 5 }), "Twice the size of your last run, 9 points better.", "only one kind so far");
});

test("the comparison says so when a run counts for more than its size next to the last one", () => {
  assert.equal(comparedWithLast(finished([400, 30], [700, 34, { size: 400 }])), "Counts as 1.8 times the size of your last text run, 4 points better.");
  assert.equal(comparedWithLast(finished([400, 30], [800, 34, { size: 457 }])), "Counts as twice the size of your last text run, 4 points better.");
  assert.equal(comparedWithLast(finished([700, 30, { size: 400 }], [1400, 39, { size: 800 }])), "Twice the size of your last text run, 9 points better.", "both gained as much");
});

test("the comparison says when the architecture was different, and skips other kinds of model and runs that never finished", () => {
  assert.equal(comparedWithLast(finished([400, 30, { family: "Recurrent" }], [800, 39])),
    "Twice the size of your last text run, 9 points better. That one was Recurrent, so size isn't the only difference.");
  assert.equal(comparedWithLast(finished([400, 30], [900, 12, { modality: "image" }], [800, 39])), "Twice the size of your last text run, 9 points better.");
  assert.equal(comparedWithLast(finished([400, 30], [900, 12, { modality: "image" }])), "");
  const g = finished([400, 30], [800, 39]);
  const forecast = reading(1600, 50, { kind: "unfinished", margin: 8 });
  assert.equal(comparedWithLast({ ...g, evidence: [g.evidence[0]!, forecast, g.evidence[1]!] }), "Twice the size of your last text run, 9 points better.");
});

test("a run that was rolled back is compared at the size it came to, and played for real the comparison follows the evidence", () => {
  let g = smooth();
  const run = (size: number): Action[] => [{ type: "train", family: "Attention", size }, { type: "continue" }, { type: "continue" }, { type: "continue" }];
  g = play(g, run(800)).at(-1)!;
  assert.equal(comparedWithLast(g), "");
  g = apply(g, { type: "train", family: "Attention", size: 1600 });
  const spiked = { ...g, run: { ...g.run!, spike: true } };
  g = apply(spiked, { type: "rollBack" });
  while (g.run) g = apply(g, { type: g.run.spike ? "rollBack" : "continue" });
  assert.match(comparedWithLast(g), /^The same size as your last run after the rollback, /);
});

const HQ: Action = { type: "headquarters" };
const wealthy = (change: Partial<Game> = {}): Game => ({ ...newGame(1), quarter: 29, cash: 1e5, focus: 9, ...change });

test("a headquarters is offered from Q1 2024 until it's finished or there's no time to open more", () => {
  assert.deepEqual([28, 29, 39, 40].map((quarter) => canHeadquarters(wealthy({ quarter }))), [false, true, true, false]);
  assert.ok(canHeadquarters(wealthy({ headquarters: [29] })), "it stays while the builders are in");
  assert.ok(!canHeadquarters(wealthy({ quarter: 33, headquarters: [29, 30, 31] })));
});

test("the panel says what the next stage does for a run like your last, and what it leaves", () => {
  const ran: Evidence = { kind: "run", modality: "text", family: "Attention", size: 4000, effective: 4000, cost: 100, reading: 50, margin: 2, quarter: 20 };
  const g = wealthy({ evidence: [{ ...ran, kind: "test", size: 500, effective: 500, reading: 35 }, ran] });
  assert.match(headquartersLine(g), /goes 30% further, from Q2 2024\. <b>Your last run, done again, would count/);
  assert.match(headquartersLine(g), /would count as 5\.20M instead of 4\.00M, and likely score/);
  const [, would, was] = headquartersLine(g).match(/likely score (\d+\.\d) instead of (\d+\.\d)/)!;
  assert.ok(Number(would) > Number(was));
  assert.doesNotMatch(headquartersLine(wealthy()), /likely score/, "there's nothing to go by before a run");
  assert.match(headquartersLine(wealthy({ quarter: 39 })), /too late for another run/);
  assert.match(whatHeadquartersLeaves(g), /^Leaves \$94\.00M/);
  assert.equal(whatHeadquartersLeaves({ ...g, cash: 100 }), "");
  assert.equal(headquartersLabel(g), "Build the lobby for $6.00M");
});

test("each stage is announced when it's paid for and when it opens, and shows in the office and the score", () => {
  const start = wealthy(), [, paid, open, more, both] = play(start, [HQ, { type: "endQuarter" }, HQ, { type: "endQuarter" }]) as [Game, Game, Game, Game, Game];
  assert.match(headquartersNews(paid), /^Your lobby opens in Q2 2024/);
  assert.match(headquartersNews(more), /^Your laboratories open in Q3 2024/);
  assert.deepEqual([openedNews(paid), openedNews(more)], ["", ""]);
  assert.match(openedNews(open), /^Your lobby is open\. Every experiment and run now goes 30% further/);
  assert.match(openedNews(both), /^Your laboratories are open\..*60% further/);
  assert.match(headquartersLine(open), /goes 60% further instead of 30%, from Q3 2024/);
  assert.equal(headquartersBlurb(open), "Next, the laboratories");
  assert.match(describeOffice(officeFor(paid)), /builders are in/);
  assert.match(describeOffice(officeFor(open)), /^Your headquarters.*gold statue of the cat/);
  assert.deepEqual([remarkFor(start, paid)!.text, remarkFor(paid, open)!.text], ["Nothing too flashy.", "Is that the cat?"]);
  assert.match(countsAsLine(open, "text", 1000), /^With your headquarters, this counts as 1\.30M/);
  assert.match(headquartersInScore(both), /includes \$7\.50M for your headquarters, which cost \$15\.00M/);
  assert.match(headquartersInClosing(both), /a very nice lobby and laboratories/);
  assert.deepEqual([headquartersInScore(start), headquartersInClosing(start), openedNews(start)], ["", "", ""]);
});

/** A company selling something in the quarter before a rival goes on sale. */
function beforeSale(adds = 0.4, quarter = 34, books = 0.35): Game {
  const g = wealthy({ quarter: 33, products: [{ id: "api", since: 20, effort: "normal" }], models: [{ modality: "text", family: "Attention", score: 90, margin: 2, quarter: 30, techniques: [] }] });
  return { ...g, secret: { ...g.secret, capabilities: [90], seller: { quarter, adds, books } } };
}
const LOOK: Action = { type: "inspect" }, BUYOUT: Action = { type: "acquire" }, END: Action = { type: "endQuarter" };

test("nothing says a rival will come up for sale, or how good its customers are, until the player could know", () => {
  const says = (before: Game, g: Game) => [
    canAcquire(g), canInspect(g), acquireBlurb(g), canAcquire(g) && [inspectLine(g), acquireLine(g)], sellerNews(before, g), sellerTruth(g), theirsNews(g), buyoutInClosing(g), describeOffice(officeFor(g)), computeView(g),
    remarkFor(before, g), cuesFor(before, END, g, new Set()),
  ];
  // Before it's for sale nothing about it shows, not even when.
  const [g, other] = [beforeSale(), beforeSale(0.1, 36, 0.6)].map((start) => [start, apply(start, { type: "consult" })] as const) as [readonly [Game, Game], readonly [Game, Game]];
  assert.deepEqual(says({ ...g[0], history: [{ quarter: 32, revenue: 1, sales: {}, saved: 0, cash: 1 }] }, { ...g[1], history: [{ quarter: 32, revenue: 1, sales: {}, saved: 0, cash: 1 }] }),
    says({ ...other[0], history: [{ quarter: 32, revenue: 1, sales: {}, saved: 0, cash: 1 }] }, { ...other[1], history: [{ quarter: 32, revenue: 1, sales: {}, saved: 0, cash: 1 }] }));
  // Once it is, its books and its customers stay hidden until they've been seen and met.
  const [a, b] = [play(beforeSale(0.4, 34, 0.35), [END, BUYOUT]), play(beforeSale(0.1, 34, 0.6), [END, BUYOUT])];
  for (let i = 1; i < a.length; i++) assert.deepEqual(says(a[i - 1]!, a[i]!), says(b[i - 1]!, b[i]!), `state ${i}`);
  const [seen, seenToo] = [apply(a[1]!, LOOK), apply({ ...a[1]!, secret: { ...a[1]!.secret, seller: { ...a[1]!.secret.seller, adds: 0.05 } } }, LOOK)];
  assert.deepEqual(says(a[1]!, seen), says(a[1]!, seenToo), "the books say what they say, whatever's true");
});

test("the buyout says what's for sale, what the books make of it, and what came of it", () => {
  const [start, on, seen, bought, came, later] = play(beforeSale(), [END, LOOK, BUYOUT, END, END]) as [Game, Game, Game, Game, Game, Game];
  assert.match(sellerNews(start, on), /^Gosling Labs, a rival, has run out of money\. It's for sale until the end of Q3 2025/);
  assert.equal(acquireBlurb(on), "Gosling Labs, until Q3 2025");
  assert.match(acquireLine(on), /costs \$45\.00M now, and brings its customers and a 2\.50M data centre in Q3 2025.*anything from nothing to 60%/);
  assert.match(acquireLine(seen), /By its books, its customers would add 35% ±8 to your sales, or about \$[\d.]+[kM] a quarter.*They'd need .* of compute, which would leave/);
  assert.deepEqual([canInspect(on), canInspect(seen), canAcquire(seen), canAcquire(bought)], [true, false, true, false]);
  assert.match(booksNews(seen), /add 35% ±8/);
  assert.match(acquiredNews(bought), /come over in Q3 2025/);
  assert.match(sellerNews(bought, came), /^Gosling Labs' customers have come over, and add 40% to your sales\. Its books said 35%\. So has its data centre/);
  assert.equal(arrivedNews(came), "", "the data centre isn't announced twice");
  assert.deepEqual([theirsNews(came), remarkFor(bought, came)!.text], ["", "They have a cat too."]);
  assert.match(theirsNews(later), /^\$[\d.]+[kM] of sales came from Gosling Labs' customers/);
  assert.match(describeOffice(officeFor(came)), /white cat has moved in from Gosling Labs/);
  assert.match(sellerTruth({ ...later, outcome: "finished" }), /Added 40% at first, and \$[\d.]+[kM] of sales in all\. You paid \$45\.00M/);
  assert.match(buyoutInClosing(came), /bought Gosling Labs for \$45\.00M one quarter earlier/);
});

test("a rival nobody buys closes, and only the end of the game says what it was worth", () => {
  const [, , second, gone] = play(beforeSale(), [END, END, END]) as [Game, Game, Game, Game];
  assert.match(sellerNews(second, gone), /^Nobody bought Gosling Labs/);
  assert.equal(sellerTruth(gone), "");
  assert.match(sellerTruth({ ...gone, outcome: "finished" }), /would have added 40%\. You let it go/);
  assert.equal(sellerTruth({ ...beforeSale(), outcome: "bankrupt" }), "", "it never came up");
});

test("the panel warns when there'd be too little compute for a rival's customers", () => {
  const [, seen] = play(apply(beforeSale(), END), [LOOK]) as [Game, Game];
  const huge = { ...seen, history: seen.history.map((h) => ({ ...h, sales: { api: 60000 }, revenue: 60000 })) };
  assert.match(acquireLine(huge), /class="bad">They'd need .* which would leave you .* short/);
});

/** A company with machines, whose first design of chips will turn out as given, luckiest at 0. */
function chipping(luck = 0): Game {
  const g = wealthy({ quarter: 29, clusters: [{ bought: 27 }], centres: [{ size: 2500, ordered: 25 }], products: [{ id: "api", since: 20, effort: "normal" }], models: [{ modality: "text", family: "Attention", score: 90, margin: 2, quarter: 28, techniques: [] }] });
  return { ...g, secret: { ...g.secret, capabilities: [90], chips: [luck, luck, luck] } };
}
const SAFE: Action = { type: "chips", design: "safe" }, BOLD: Action = { type: "chips", design: "bold" };

test("nothing says whether bold chips will work until they're ready", () => {
  const says = (before: Game, g: Game, a: Action) => [
    canChips(g), chipsBlurb(g), chipsLine(g, "safe"), chipsLine(g, "bold"), chipsWorkNews(g), chipsFailedNews(g), chipsTruth(g), chipsInClosing(g), computeView(g), describeOffice(officeFor(g)), remarkFor(before, g),
    buyLine(g), buildLine(g, 2500), cuesFor(before, a, g, new Set()),
  ];
  const script = [BOLD, END, END, END, END];
  const [a, b] = [play(chipping(0), script), play(chipping(0.9), script)];
  for (let i = 1; i < 5; i++) assert.deepEqual(says(a[i - 1]!, a[i]!, script[i - 1]!), says(b[i - 1]!, b[i]!, script[i - 1]!), `state ${i}`);
  assert.notDeepEqual(says(a[4]!, a[5]!, END), says(b[4]!, b[5]!, END));
});

test("the panel says what each design costs, does and risks, and when it's ready", () => {
  const g = chipping();
  assert.match(chipsLine(g, "safe"), /^Costs \$20\.00M now\. They're ready in Q1 2025, with eight quarters left to earn that back\. They're certain to work\. Your machines, with any on order, would give <b>4\.\d+M of compute a quarter instead of 2\.\d+M<\/b>/);
  assert.match(chipsLine({ ...g, history: [{ quarter: 28, revenue: 5000, sales: { api: 5000 }, saved: 0, cash: 1 }] }, "safe"), /By Q1 2025 the same sales will need .* to .*, and you could get .* without them\./);
  assert.match(chipsLine(g, "bold"), /There's a 50% chance they work\. If they don't, you get nothing\./);
  assert.match(chipsLine({ ...g, quarter: 36 }, "bold"), /ready in Q4 2026, the last quarter there is\./);
  assert.match(chipsLine({ ...g, clusters: [], centres: [] }, "safe"), /class="bad">You don't own any/);
  assert.doesNotMatch(chipsLine({ ...g, cash: 100 }, "safe"), /Leaves/);
  assert.deepEqual(["safe", "bold"].map(chipsLabel), ["<b>Safe</b> <small>60% more, certain</small>", "<b>Bold</b> <small>150% more or nothing</small>"]);
  assert.deepEqual([chipsButton("safe"), chipsButton("bold")], ["Design safe chips for $20.00M", "Bet on bold chips for $20.00M"]);
  assert.deepEqual([28, 29, 36, 37].map((quarter) => canChips({ ...g, quarter })), [false, true, true, false]);
});

test("chips are announced when they're paid for and when they work, and show on every machine", () => {
  const states = play(chipping(), [SAFE, END, END, END, END]), [start, paid] = states as [Game, Game], [before, works] = states.slice(-2) as [Game, Game];
  assert.match(designingNews(paid), /ready in Q1 2025/);
  assert.equal(remarkFor(start, paid)!.text, "Keep the cat off it.");
  assert.match(computeView(paid), /Own chips<\/span> in Q1 2025/);
  assert.match(chipsWorkNews(works), /^Your safe chips work\. Every machine you own now gives 60% more compute/);
  assert.deepEqual([chipsFailedNews(works), chipsWorkNews(before), chipsFailedNews(before)], ["", "", ""]);
  assert.match(computeView(works), /Own chips<\/span> <b>\+60%<\/b>/);
  assert.deepEqual([officeFor(before).chips, officeFor(works).chips], [false, true]);
  assert.match(describeOffice(officeFor(works)), /paw print on every one/);
  assert.equal(remarkFor(before, works)!.text, "There's a paw print on it.");
  assert.match(buyLine(works), /gives 400k of compute/);
  assert.match(buildLine(works, 2500), /gives 4\.00M of compute/);
  assert.match(chipsTruth({ ...works, outcome: "finished" }), /Cost \$20\.00M\. Safe: 60% more from Q1 2025</);
});

test("chips that don't work say so, can be tried again, and are remembered at the end", () => {
  const states = play(chipping(0.9), [BOLD, END, END, END, END]), [before, failed] = states.slice(-2) as [Game, Game];
  assert.match(computeView(before), /in Q1 2025, with luck/);
  assert.match(chipsFailedNews(failed), /^Your bold chips don't work\. That's \$20\.00M of very small coasters\. You could pay to try again\./);
  assert.deepEqual([chipsWorkNews(failed), officeFor(failed).chips, canChips(failed), chipsBlurb(failed)], ["", false, true, "Have another go at your own"]);
  assert.equal(remarkFor(before, failed)!.text, "They make nice coasters.");
  assert.doesNotMatch(computeView(failed), /Own chips/);
  const again = apply(failed, BOLD);
  assert.match(chipsTruth({ ...again, outcome: "bankrupt" }), /Cost \$40\.00M\. Bold: didn't work\. Bold: never finished</);
  assert.match(chipsInClosing(again), /spent \$40\.00M on chips that didn't work and were never finished/);
  assert.deepEqual([chipsInClosing(chipping()), chipsTruth({ ...chipping(), outcome: "bankrupt" })], ["", ""]);
});
