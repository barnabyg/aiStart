/**
 * Scripted players for balance checks. They see only what a human sees; the exception is
 * the oracle, which is told the scaling family and marks the ceiling on good play.
 */
import { CONFIG as C, FAMILIES, MARKETS, NEEDS, PRODUCT_IDS, PRODUCTS, STRENGTHS, TECHNIQUE_IDS, TECHNIQUES } from "./config.ts";
import type { Family, Market, ProductId, Strength, TechniqueId } from "./config.ts";
import {
  apply, baseServingCost, bestModel, blocked, burn, effectiveBudget, engineerBoost, finalScore, finishedTechniques, FOCUS_COST, frontierAt, fullShare,
  isFinished, marketSize, maxRaise, missingFor, modalityOf, newGame, onSale, projectLimit, projectOf, quality, rivalQuality, runway, servingCost, servingCostAt,
  shareAt, spareNextQuarter, stepCost,
} from "./game.ts";
import type { Action, Game, TrainingRun } from "./game.ts";
import { Rng } from "./rng.ts";

type RunPolicy = (g: Game, run: TrainingRun) => Action;

export interface Player {
  name: string;
  /** Plays one quarter's decisions, without ending the quarter. */
  quarter: (t: Table) => void;
  onRun?: RunPolicy;
}

/** A game in progress plus the player's own memory and dice. */
export class Table {
  g: Game;
  rng: Rng;
  family: Family | null = null;
  lastTrained = -9;
  policy: RunPolicy;
  constructor(seed: number, policy: RunPolicy) {
    this.g = newGame(seed);
    this.rng = new Rng(seed ^ 0x5bd1e995);
    this.policy = policy;
  }
  /** Takes the action if it's allowed; plays any training run it starts to the end. */
  try(a: Action): boolean {
    if (blocked(this.g, a)) return false;
    this.g = apply(this.g, a);
    while (this.g.run) this.g = apply(this.g, this.policy(this.g, this.g.run));
    return true;
  }
}

export const rollBack: RunPolicy = (_, run) => ({ type: run.spike ? "rollBack" : "continue" });
export const pushOn: RunPolicy = (_, run) => ({ type: run.spike ? "pushOn" : "continue" });
/** Kills a run once its forecast is below the frontier by more than the forecast's margin. */
export const killBad: RunPolicy = (g, run) => {
  const f = run.forecasts.at(-1)!;
  return f.value + f.margin < frontierAt(g.quarter, run.modality) ? { type: "kill" } : rollBack(g, run);
};

type Pick = (t: Table) => Family;

const bestBy = (score: (f: Family) => number) =>
  FAMILIES.reduce((a, b) => (score(b) > score(a) ? b : a));

/** Everything measured of a family at text, which is all that any of these players work on. */
const evidenceOf = (g: Game, family: Family) => g.evidence.filter((e) => e.modality === "text" && e.family === family);

/** What a family should score at a size, from a straight line through everything seen of it. */
function expected(g: Game, family: Family, effective: number): number {
  const seen = evidenceOf(g, family).map((e) => ({ x: Math.log2(e.effective), y: e.reading }));
  const mean = (of: (p: { x: number; y: number }) => number) => seen.reduce((sum, p) => sum + of(p), 0) / seen.length;
  const [x, y] = [mean((p) => p.x), mean((p) => p.y)];
  const spread = mean((p) => (p.x - x) ** 2);
  // Results at only one size say nothing about the slope, so assume a middling one.
  const slope = spread > 0.1 ? mean((p) => (p.x - x) * (p.y - y)) / spread : 6;
  return y + slope * (Math.log2(effective) - x);
}

const byCheapest: Pick = ({ g }) => bestBy((f) => evidenceOf(g, f)[0]!.reading);
const bySlope: Pick = ({ g }) => bestBy((f) => expected(g, f, 1000));
const theScaler: Pick = ({ g }) => FAMILIES.find((f) => g.secret.profiles.text[f] === "scaler")!;

// --- Judging what a product or a technique is worth, from what the player can see ---------

/** How much a market matters next to one that never takes off. */
const promise = (g: Game, market: Market) =>
  g.tookOff ? (g.tookOff === market ? C.takeoffMultiplier : 1) : (1 + C.takeoffMultiplier) / 2;

/** What a product would earn this quarter after serving its customers and paying its engineer. */
function income(g: Game, id: ProductId): number {
  const size = marketSize(g, id, g.tookOff === PRODUCTS[id].market);
  return size * shareAt(quality(g, id)! - rivalQuality(g, id)) * (1 - servingCost(g, id)) - C.engineerSalary;
}

/** Every way the strengths could have been dealt to the techniques. */
const DEALS: Record<TechniqueId, Strength>[] = (function deal(left: TechniqueId[], deck: Record<Strength, number>): Record<TechniqueId, Strength>[] {
  const [technique, ...rest] = left;
  if (!technique) return [{} as Record<TechniqueId, Strength>];
  return (Object.keys(deck) as Strength[]).filter((s) => deck[s]).flatMap((s) =>
    deal(rest, { ...deck, [s]: deck[s] - 1 }).map((others) => ({ ...others, [technique]: s })));
})(TECHNIQUE_IDS, { breakthrough: STRENGTHS.breakthrough.count, solid: STRENGTHS.solid.count, deadEnd: STRENGTHS.deadEnd.count });

/** The average strength of each technique over every deal, counting a deal for more the better it fits the readings. */
function beliefs(g: Game): Record<TechniqueId, number> {
  const fit = (deal: Record<TechniqueId, Strength>) => Math.exp(-g.projects.flatMap((p) =>
    p.readings.map((r) => ((r.value - STRENGTHS[deal[p.technique]].points) / r.margin) ** 2 / 2)).reduce((a, b) => a + b, 0));
  const fits = DEALS.map(fit);
  const total = fits.reduce((a, b) => a + b, 0);
  return Object.fromEntries(TECHNIQUE_IDS.map((t) =>
    [t, DEALS.reduce((sum, deal, i) => sum + fits[i]! * STRENGTHS[deal[t]].points, 0) / total])) as Record<TechniqueId, number>;
}

/** Cash earned early pays for later training, so it counts for more than its face value. */
const CASH_VALUE = 4;

/**
 * What each step still to take on a technique would bring: income for the rest of the game, and
 * the revenue that investors value at the end of it.
 */
function worth(g: Game, technique: TechniqueId, belief: Record<TechniqueId, number>): number {
  const steps = stepsLeft(g, technique);
  const quarters = C.quarters - g.quarter - steps + 1;
  const serving = baseServingCost(g);
  const value = (ahead: number, cost: number) => shareAt(ahead) * (CASH_VALUE * quarters * (1 - cost) + C.valuationPerRevenue);
  const total = PRODUCT_IDS.reduce((sum, id) => {
    const share = (t: TechniqueId) => belief[t] * fullShare(t, id);
    const rival = frontierAt(g.quarter, modalityOf(id));
    const lead = (bestModel(g, modalityOf(id))?.score ?? rival + C.leadOffset) - rival;
    const own = finishedTechniques(g).filter((t) => !TECHNIQUES[t].highEffortOnly).reduce((points, t) => points + share(t), 0);
    const ahead = lead + own - g.rivalTechniques.reduce((points, t) => points + share(t) * C.rivalShare, 0);
    const opens = technique === "tools" && !!NEEDS[id];
    const without = opens ? 0 : value(ahead, serving);
    // High effort can wait for the last quarter, when what it costs to serve hardly matters.
    const lastQuarter = value(ahead, serving) + C.valuationPerRevenue * (shareAt(ahead + share("reasoning")) - shareAt(ahead));
    const having = technique === "serving" ? value(ahead, servingCostAt(belief.serving))
      : technique === "reasoning" ? Math.max(lastQuarter, value(ahead + share(technique), serving + C.highEffortCost))
      : value(ahead + share(technique), serving);
    // A product that isn't unlocked yet may never be.
    const chance = NEEDS[id] && !opens && !isFinished(g, "tools") ? 0.6 : 1;
    return sum + PRODUCTS[id].demand * promise(g, PRODUCTS[id].market) * chance * (having - without);
  }, 0);
  return total / steps;
}

const stepsLeft = (g: Game, t: TechniqueId) => C.researchSteps - (projectOf(g, t)?.steps ?? 0);

/** Puts the techniques it could still finish in the order to work on them. */
type Study = (g: Game, unfinished: TechniqueId[]) => TechniqueId[];

/** Works on whatever looks best value for the steps it still needs, so a weak reading can end a project. */
const byReadings: Study = (g, unfinished) => {
  const belief = beliefs(g);
  const value = Object.fromEntries(unfinished.map((t) => [t, worth(g, t, belief)]));
  return [...unfinished].sort((a, b) => value[b]! - value[a]!);
};
/** Finishes one technique whatever its readings say, then follows the readings. */
const first = (technique: TechniqueId): Study => (g, unfinished) =>
  (unfinished.includes(technique) ? [technique] : byReadings(g, unfinished));
/** Finishes every technique in a set order, whatever the readings say. */
const inOrder = (order: TechniqueId[]): Study => (_, unfinished) => order.filter((t) => unfinished.includes(t));

// --- Playing the whole game ---------------------------------------------------------------

interface Plan {
  /** The sizes at which it tests each family before anything else. */
  sizes: number[];
  pick: Pick;
  /** When it raises: once its experiments are done, once it has a model to show investors, or never. */
  raise: "early" | "withModel" | "never";
  raiseUpTo: number;
  /** Null never researches. */
  study: Study | null;
  /** Sells in one market at a time, chosen by scouting, instead of in both. */
  oneMarket?: boolean;
  /** Puts launching ahead of everything else, and never waits for a product to pay its way. */
  rush?: boolean;
}

const CAREFUL: Plan = { sizes: [30, 120], pick: bySlope, raise: "early", raiseUpTo: 2000, study: byReadings };

/** Raises a first round and never another, so none of these players shows what later rounds are worth. */
const raiseOnce = (t: Table, upTo: number) =>
  !t.g.rounds.length && t.try({ type: "raise", amount: Math.min(upTo, maxRaise(t.g)) });

/** The most it spends on a run: on the first, on one in mid-game, and in the last quarter. */
const BUDGETS = { first: 1600, later: 800, last: 6400 };

/** How likely a market is to be the one that takes off, next to the other: a quarter selling there without a takeoff counts against it. */
function chanceOfTakeoff(g: Game, market: Market): number {
  const lastSold = g.history.filter(({ sales }) => PRODUCT_IDS.some((id) => sales[id] !== undefined && PRODUCTS[id].market === market)).at(-1)?.quarter ?? 0;
  const datesLeft = Math.min(1, (C.takeoffLatest - lastSold) / (C.takeoffLatest - C.takeoffEarliest + 1));
  return (g.scouting[0]?.market === market ? C.scoutAccuracy : 1 - C.scoutAccuracy) * Math.max(0, datesLeft);
}

/**
 * Plays every part of the game: experiments, one raise, training, products, engineers, research,
 * updates and reasoning effort. Its settings are the best found by trying alternatives to each.
 */
const wholeGame = (plan: Plan) => (t: Table) => {
  const last = t.g.quarter === C.quarters;
  /** Takes an action if there would still be this many quarters of cash. */
  const afford = (a: Action, cost: number, quarters: number) =>
    runway(t.g, t.g.cash - cost) >= Math.min(quarters, C.quarters + 1 - t.g.quarter) && t.try(a);

  const tests = FAMILIES.flatMap((family) => plan.sizes.map((budget): Action => ({ type: "test", family, budget }))).slice(t.g.evidence.length);
  if (!t.g.models.length && t.family === null && tests.length) {
    for (const test of tests.slice(0, C.focus)) t.try(test);
    return;
  }
  t.family ??= plan.pick(t);

  if (plan.raise === "early" || (plan.raise === "withModel" && t.g.models.length)) raiseOnce(t, plan.raiseUpTo);
  if (last) research();
  // A run in the last quarter is worth more than an early launch, and takes the techniques with it.
  if (plan.rush && !last) launch();
  train();
  if (plan.oneMarket) changeMarket();
  launch();
  afford({ type: "update" }, C.updateCost, 2);
  if (waiting().length > spareNextQuarter(t.g)) hireEngineer(1);
  research();
  const kept = waiting().length ? 1 : 0;
  if (t.g.products.length && engineerBoost(spareNextQuarter(t.g) - kept) < C.engineerBoostCap) hireEngineer(4);
  setEfforts();
  while (t.try({ type: "consult" }));

  function train() {
    const { g } = t;
    const model = bestModel(g);
    // Until something sells, it keeps enough back to launch.
    const reserve = Math.max(0, burn(g) - g.revenue * 0.6) + (g.products.length ? 0 : C.launchCost);
    const budget = Math.floor(Math.min(last ? BUDGETS.last : model ? BUDGETS.later : BUDGETS.first, g.cash - reserve));
    if (budget < C.trainMinBudget) return;
    if (model) {
      if (expected(g, t.family!, effectiveBudget(g, budget, model.modality)) < model.score + 3) return;
      if (!last && (model.score >= frontierAt(g.quarter, model.modality) + 3 || g.quarter - t.lastTrained < 3)) return;
    }
    if (t.try({ type: "train", family: t.family!, budget })) t.lastTrained = t.g.quarter;
  }

  /** The products it would sell if it had the engineers, most promising first. */
  function waiting(): ProductId[] {
    const { g } = t;
    if (!g.products.length) return [];
    const { market } = PRODUCTS[g.products[0]!.id];
    const value = (id: ProductId) => PRODUCTS[id].demand * promise(g, PRODUCTS[id].market);
    return PRODUCT_IDS
      .filter((id) => !onSale(g, id) && !missingFor(g, id) && (!plan.oneMarket || PRODUCTS[id].market === market))
      .filter((id) => plan.rush || last || income(g, id) >= 0)
      .sort((a, b) => value(b) - value(a));
  }

  function launch() {
    if (t.g.models.length && !t.g.products.length) {
      if (plan.oneMarket && !t.g.scouting.length && t.g.cash >= burn(t.g) + C.scoutCost + C.launchCost) t.try({ type: "scout" });
      const product = anyModelRuns(t.g.scouting[0]?.market ?? t.rng.pick(MARKETS));
      if (t.g.cash - C.launchCost + income(t.g, product) * 0.7 >= burn(t.g)) t.try({ type: "launch", product });
    }
    for (const product of waiting()) afford({ type: "launch", product }, C.launchCost, 1);
    if (!plan.rush) return;
    afford({ type: "update" }, C.updateCost, 1);
    for (const product of waiting()) afford({ type: "launch", product }, C.launchCost, 1);
    if (waiting().length > spareNextQuarter(t.g)) hireEngineer(1);
  }

  function hireEngineer(quarters: number) {
    if (!last) afford({ type: "hire", role: "engineer" }, C.engineerSalary * 2, quarters);
  }

  /** Moves once the other market is at least twice as likely to be the one still to take off, going by the scout and by what it has seen while selling. */
  function changeMarket() {
    const { g } = t;
    if (!g.products.length || g.tookOff || g.cash < burn(g) + C.launchCost || g.focus < FOCUS_COST.launch) return;
    const { market } = PRODUCTS[g.products[0]!.id];
    const other = MARKETS.find((m) => m !== market)!;
    if (2 * chanceOfTakeoff(g, market) > chanceOfTakeoff(g, other)) return;
    for (const { id } of g.products) t.try({ type: "retire", product: id });
    t.try({ type: "launch", product: anyModelRuns(other) });
  }

  function research() {
    for (let project = 0; plan.study && project < projectLimit(t.g); project++) {
      const { g } = t;
      const unfinished = TECHNIQUE_IDS.filter((id) =>
        !isFinished(g, id) && projectOf(g, id)?.worked !== g.quarter && stepsLeft(g, id) <= C.quarters - g.quarter + 1);
      const [technique] = plan.study(g, unfinished);
      if (!technique || !afford({ type: "research", technique }, stepCost(g, technique), 1)) return;
    }
  }

  /** Runs each product at whichever effort earns more. Investors value revenue, so in the last quarter that's all that counts. */
  function setEfforts() {
    const earns = (g: Game, id: ProductId) => shareAt(quality(g, id)! - rivalQuality(g, id)) * (last ? 1 : 1 - servingCost(g, id));
    for (const { id, effort } of t.g.products) {
      const change: Action = { type: "setEffort", product: id, effort: effort === "high" ? "normal" : "high" };
      if (!blocked(t.g, change) && earns(apply(t.g, change), id) > earns(t.g, id)) t.try(change);
    }
  }
};

/** The product in a market that any model can run. */
const anyModelRuns = (market: Market) => PRODUCT_IDS.find((id) => PRODUCTS[id].market === market && !NEEDS[id])!;

/**
 * How someone might play their first few games: careful with experiments, but it leaves research
 * alone, sells only what any model can run and doesn't plan for the end.
 */
const ordinary = (bothMarkets = false) => (t: Table) => {
  const { sizes, pick } = CAREFUL;
  if (t.g.quarter <= FAMILIES.length) {
    for (const budget of sizes) t.try({ type: "test", family: FAMILIES[t.g.quarter - 1]!, budget });
    t.try({ type: "consult" });
    return;
  }
  t.family ??= pick(t);
  if (!t.g.rounds.length) {
    raiseOnce(t, 2000);
    t.try({ type: "consult" });
    return;
  }
  const budget = Math.min(1600, Math.floor(t.g.cash - burn(t.g) * 3));
  const model = bestModel(t.g);
  const behind = !model || model.score < frontierAt(t.g.quarter, model.modality) + 3;
  if (behind && budget >= C.trainMinBudget && t.g.quarter - t.lastTrained >= 3) {
    if (t.try({ type: "train", family: t.family, budget })) t.lastTrained = t.g.quarter;
  }
  if (t.g.models.length && !t.g.products.length) {
    if (!t.g.scouting.length) t.try({ type: "scout" });
    t.try({ type: "launch", product: anyModelRuns(t.g.scouting[0]?.market ?? t.rng.pick(MARKETS)) });
  }
  if (bothMarkets && t.g.products.length) for (const market of MARKETS) t.try({ type: "launch", product: anyModelRuns(market) });
  // Two to spare earn the full revenue boost.
  if (t.g.cash > burn(t.g) * 6 && t.g.engineers + t.g.arriving.engineer < (bothMarkets ? MARKETS.length : 1) + 2) t.try({ type: "hire", role: "engineer" });
  if (t.g.cash < burn(t.g) * 5) t.try({ type: "consult" });
};

const CAREFULLY = wholeGame(CAREFUL);

/** The best of all 120 orders, from 1,500 games in each and then 15,000 in the leaders. */
const BEST_ORDER: TechniqueId[] = ["tools", "feedback", "serving", "reasoning", "context"];

export const PLAYERS: Player[] = [
  { name: "Only consults", quarter: (t) => { t.try({ type: "consult" }); t.try({ type: "consult" }); } },
  {
    name: "All in, no reserve",
    quarter: (t) => {
      t.family ??= t.rng.pick(FAMILIES);
      if (t.g.quarter === 1) t.try({ type: "train", family: t.family, budget: 800 });
      else if (!t.g.products.length) {
        t.try({ type: "launch", product: anyModelRuns(t.rng.pick(MARKETS)) });
        raiseOnce(t, 2000);
      } else if (t.g.cash > 900 && bestModel(t.g)!.score < frontierAt(t.g.quarter) + 3) {
        t.try({ type: "train", family: t.family, budget: Math.floor(t.g.cash - 200) });
      }
    },
  },
  { name: "Ordinary play", quarter: ordinary() },
  { name: "  … and sells in both markets", quarter: ordinary(true) },
  { name: "Trusts cheap experiments", quarter: wholeGame({ ...CAREFUL, sizes: [50], pick: byCheapest }) },
  { name: "Always picks Attention", quarter: wholeGame({ ...CAREFUL, sizes: [], pick: () => "Attention", raise: "withModel", raiseUpTo: 800 }) },
  { name: "Experiments at two sizes", quarter: CAREFULLY },
  { name: "  … and pushes through spikes", quarter: CAREFULLY, onRun: pushOn },
  { name: "  … and kills poor runs", quarter: CAREFULLY, onRun: killBad },
  { name: "  … and sells in one market", quarter: wholeGame({ ...CAREFUL, oneMarket: true }) },
  { name: "  … and only retrains", quarter: wholeGame({ ...CAREFUL, study: null }) },
  { name: "  … and launches everything at once", quarter: wholeGame({ ...CAREFUL, rush: true }) },
  ...TECHNIQUE_IDS.map((id) => ({ name: `  … and researches ${TECHNIQUES[id].name.toLowerCase()} first`, quarter: wholeGame({ ...CAREFUL, study: first(id) }) })),
  { name: "  … and researches in the best set order", quarter: wholeGame({ ...CAREFUL, study: inOrder(BEST_ORDER) }) },
  { name: "Knows the answer", quarter: wholeGame({ ...CAREFUL, sizes: [], pick: theScaler, raise: "never" }) },
];

const selling = (g: Game) => g.products.length > 0;

export interface Summary {
  name: string;
  bankrupt: number;
  ousted: number;
  median: number;
  top10: number;
  foundScaler: number | null;
  /** Average focus used in quarters that begin with a product on sale. Null if there were none. */
  focusAfterLaunch: number | null;
  /** The same, not counting consulting gigs, which fill time that nothing better needs. */
  workAfterLaunch: number | null;
  /** The share of those quarters in which the player used no focus. */
  idleAfterLaunch: number | null;
  /** The share in which they used none except on gigs. */
  noWorkAfterLaunch: number | null;
}

export function summarise(player: Player, games: number, from = 0): Summary {
  const scores: number[] = [];
  const count = { bankrupt: 0, ousted: 0, finished: 0 };
  let chose = 0;
  let right = 0;
  const launched = { quarters: 0, focus: 0, gigs: 0, idle: 0, noWork: 0 };
  for (let seed = from; seed < from + games; seed++) {
    const t = new Table(seed, player.onRun ?? rollBack);
    while (!t.g.outcome) {
      const start = t.g;
      player.quarter(t);
      if (selling(start)) {
        launched.quarters++;
        const spent = start.focus - t.g.focus;
        launched.focus += spent;
        launched.gigs += t.g.gigs;
        // Free actions, such as retiring a product, don't count as doing something.
        if (!spent) launched.idle++;
        if (spent === t.g.gigs) launched.noWork++;
      }
      t.try({ type: "endQuarter" });
    }
    count[t.g.outcome]++;
    scores.push(finalScore(t.g));
    if (t.family) {
      chose++;
      if (t.g.secret.profiles.text[t.family] === "scaler") right++;
    }
  }
  scores.sort((a, b) => a - b);
  return {
    name: player.name,
    bankrupt: count.bankrupt / games,
    ousted: count.ousted / games,
    median: scores[Math.floor(games / 2)]!,
    top10: scores[Math.floor(games * 0.9)]!,
    foundScaler: chose ? right / chose : null,
    focusAfterLaunch: launched.quarters ? launched.focus / launched.quarters : null,
    workAfterLaunch: launched.quarters ? (launched.focus - launched.gigs) / launched.quarters : null,
    idleAfterLaunch: launched.quarters ? launched.idle / launched.quarters : null,
    noWorkAfterLaunch: launched.quarters ? launched.noWork / launched.quarters : null,
  };
}
