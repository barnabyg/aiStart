/**
 * Scripted players for balance checks. They see only what a human sees; the exception is
 * the oracle, which is told the scaling family and marks the ceiling on good play.
 */
import { CHIP_DESIGNS, CONFIG as C, EARLY_TECHNIQUE_IDS, FAMILIES, isCompanyWide, MARKETS, NEEDS, PRODUCT_IDS, PRODUCTS, STRENGTHS, TECHNIQUES } from "./config.ts";
import type { ChipDesign, CompanyWide, Family, Market, Modality, ProductId, Strength, TechniqueId, EarlyTechniqueId } from "./config.ts";
import {
  apply, appetite, arrivedCentres, baseServingCost, bestModel, betterOnRun, blocked, boardSales, burn, centrePrice, centreResale, centreUpkeep, clusterPrice, comingCentres, computePrice, consultFee, contractsIn, dealCompute, dealGave, effectiveSize, engineerBoost, everSold, feesPaid, finalScore, finishedTechniques, FOCUS_COST, freeCompute, frontierAt, fullShare,
  halfPrice, inShortage, isFinished, limited, machineCompute, machinesUnusable, marketSize, matchesRival, maxRaise, missingFor, modalityOf, modelTechniques, needFor, newGame, nextStage, nextToSell, noSigning, offerNow, onSale, openModalities, poolLeft, projectLimit, projectOf, promised, quality, rentFor, rentLimit, resalePrice, rivalQuality, runsFurtherAt, sellerWaiting, runway, servingCost, servingCostAt,
  shareAt, shortfall, signingMakes, sizeFor, spareEngineers, spareNextQuarter, spikeChance, stepCost, trueCapability, wouldBreak,
} from "./game.ts";
import type { Action, Cluster, Game, Model, TrainingRun } from "./game.ts";
import { Rng } from "./rng.ts";
import { yearOf } from "./words.ts";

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
  /** The architecture it has settled on for each modality. */
  family: Partial<Record<Modality, Family>> = {};
  lastTrained: Partial<Record<Modality, number>> = {};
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

type Pick = (t: Table, modality?: Modality) => Family;

const bestBy = (score: (f: Family) => number) =>
  FAMILIES.reduce((a, b) => (score(b) > score(a) ? b : a));

/** Everything measured of a family in one modality. */
const evidenceOf = (g: Game, family: Family, modality: Modality) => g.evidence.filter((e) => e.modality === modality && e.family === family);

/** How many experiments have been done in one modality. */
const testsOf = (g: Game, modality: Modality) => g.evidence.filter((e) => e.kind === "test" && e.modality === modality).length;

/** What a family should score at a size, from a straight line through everything seen of it, trusting what has the smaller margin more. */
function expected(g: Game, family: Family, effective: number, modality: Modality = "text"): number {
  const seen = evidenceOf(g, family, modality).map((e) => ({ x: Math.log2(e.effective), y: e.reading, weight: 1 / e.margin ** 2 }));
  const total = seen.reduce((sum, p) => sum + p.weight, 0);
  const mean = (of: (p: { x: number; y: number }) => number) => seen.reduce((sum, p) => sum + of(p) * p.weight, 0) / total;
  const [x, y] = [mean((p) => p.x), mean((p) => p.y)];
  const spread = mean((p) => (p.x - x) ** 2);
  // Results at only one size say nothing about the slope, so assume a middling one.
  const slope = spread > 0.1 ? mean((p) => (p.x - x) * (p.y - y)) / spread : 6;
  return y + slope * (Math.log2(effective) - x);
}

/** The size at which a family should reach a score, going by the same line. Infinite if it hardly improves with size. */
function sizeToReach(g: Game, family: Family, score: number, modality: Modality = "text"): number {
  const at = expected(g, family, effectiveSize(g, 1000, modality), modality);
  const slope = expected(g, family, effectiveSize(g, 2000, modality), modality) - at;
  return slope < 0.5 ? Infinity : 1000 * 2 ** ((score - at) / slope);
}

const byCheapest: Pick = ({ g }, modality = "text") => bestBy((f) => evidenceOf(g, f, modality)[0]!.reading);
const bySlope: Pick = ({ g }, modality = "text") => bestBy((f) => expected(g, f, 1000, modality));
const theScaler: Pick = ({ g }, modality = "text") => FAMILIES.find((f) => g.secret.profiles[modality][f] === "scaler")!;

// --- Judging what a product or a technique is worth, from what the player can see ---------

/** How likely a takeoff due between two quarters is to have come by another. */
const dueBy = (quarter: number, earliest: number, latest: number) =>
  Math.min(1, Math.max(0, (quarter - earliest + 1) / (latest - earliest + 1)));

/** How many times its old size a market should be in some quarter, as far as the player can tell. */
function timesSize(g: Game, market: Market, quarter: number): number {
  if (g.tookOff.includes(market)) return C.takeoffMultiplier;
  const goesFirst = g.tookOff.length ? 0 : 0.5;
  const chance = goesFirst * dueBy(quarter, C.takeoffEarliest, C.takeoffLatest)
    + (1 - goesFirst) * dueBy(quarter, C.secondTakeoffEarliest, C.secondTakeoffLatest);
  return 1 + chance * (C.takeoffMultiplier - 1);
}

/** The same on average over the rest of the game. */
function promise(g: Game, market: Market): number {
  let sum = 0;
  for (let q = g.quarter; q <= C.quarters; q++) sum += timesSize(g, market, q);
  return sum / (C.quarters - g.quarter + 1);
}

/** How big the markets for everything on sale should be together in some quarter. */
const demandIn = (g: Game, quarter: number) =>
  g.products.reduce((sum, { id }) => sum + marketSize({ ...g, quarter }, id, false) * timesSize(g, PRODUCTS[id].market, quarter), 0);

/** What a product would earn this quarter after serving its customers and paying its engineer. */
function income(g: Game, id: ProductId): number {
  const size = marketSize(g, id, g.tookOff.includes(PRODUCTS[id].market));
  return size * shareAt(quality(g, id)! - rivalQuality(g, id)) * (1 - servingCost(g, id)) - C.engineerSalary;
}

/** Every way the strengths could have been dealt to the techniques there are from the start. */
const DEALS: Record<EarlyTechniqueId, Strength>[] = (function deal(left: EarlyTechniqueId[], deck: Record<Strength, number>): Record<EarlyTechniqueId, Strength>[] {
  const [technique, ...rest] = left;
  if (!technique) return [{} as Record<EarlyTechniqueId, Strength>];
  return (Object.keys(deck) as Strength[]).filter((s) => deck[s]).flatMap((s) =>
    deal(rest, { ...deck, [s]: deck[s] - 1 }).map((others) => ({ ...others, [technique]: s })));
})(EARLY_TECHNIQUE_IDS, { breakthrough: STRENGTHS.breakthrough.count, solid: STRENGTHS.solid.count, deadEnd: STRENGTHS.deadEnd.count });

/** The average strength of each technique over every deal, counting a deal for more the better it fits the readings. */
function beliefs(g: Game): Record<EarlyTechniqueId, number> {
  /** How badly each strength would fit the readings of a technique. Worked out once, as every deal reuses them. */
  const misfits = g.projects.flatMap((p) => (p.technique === "shared" ? [] : [{ ...p, technique: p.technique }])).map((p) => [p.technique, Object.fromEntries((Object.keys(STRENGTHS) as Strength[]).map((s) =>
    [s, p.readings.reduce((sum, r) => sum + ((r.value - STRENGTHS[s].points) / r.margin) ** 2 / 2, 0)])) as Record<Strength, number>] as const);
  const fit = (deal: Record<EarlyTechniqueId, Strength>) => Math.exp(-misfits.reduce((sum, [t, misfit]) => sum + misfit[deal[t]], 0));
  const fits = DEALS.map(fit);
  const total = fits.reduce((a, b) => a + b, 0);
  return Object.fromEntries(EARLY_TECHNIQUE_IDS.map((t) =>
    [t, DEALS.reduce((sum, deal, i) => sum + fits[i]! * STRENGTHS[deal[t]].points, 0) / total])) as Record<EarlyTechniqueId, number>;
}

/** What doubling a run should add, going by the architecture of its best model of that kind, or a middling amount without one. */
function gainPerDoubling(g: Game, modality: Modality): number {
  const model = bestModel(g, modality);
  return model ? expected(g, model.family, 2000, modality) - expected(g, model.family, 1000, modality) : C.likelyGain;
}

/** Cash earned early pays for later training, so it counts for more than its face value. */
const CASH_VALUE = 4;

/** What a technique that works for the whole company would do for a product: its lead and what serving it costs, if the technique is worth this many points. */
const COMPANY_WIDE: Record<Exclude<CompanyWide, "shared">, (g: Game, modality: Modality, ahead: number, serving: number, points: number) => [ahead: number, serving: number]> = {
  serving: (_g, _modality, ahead, _serving, points) => [ahead, servingCostAt(points)],
  training: (g, modality, ahead, serving, points) => [ahead + gainPerDoubling(g, modality) * Math.log2(1 + runsFurtherAt(points)), serving],
};

/**
 * What each step still to take on a technique would bring: income for the rest of the game, and
 * the revenue that investors value at the end of it.
 */
function worth(g: Game, technique: EarlyTechniqueId, belief: Record<EarlyTechniqueId, number>, agents = false): number {
  const steps = stepsLeft(g, technique);
  const quarters = C.quarters - g.quarter - steps + 1;
  const serving = baseServingCost(g);
  const value = (ahead: number, cost: number) => shareAt(ahead) * (CASH_VALUE * quarters * (1 - cost) + C.valuationPerRevenue);
  // Another modality's products only count for a company that works on it.
  const sells = PRODUCT_IDS.filter((id) => (id !== "agents" || (agents && g.quarter >= PRODUCTS.agents.opens)) && (modalityOf(id) === "text" || bestModel(g, modalityOf(id))));
  const total = sells.reduce((sum, id) => {
    const share = (t: TechniqueId) => (t === "shared" ? 0 : belief[t]) * fullShare(t, id);
    const rival = frontierAt(g.quarter, modalityOf(id));
    const lead = (bestModel(g, modalityOf(id))?.score ?? rival + C.leadOffset) - rival;
    const own = finishedTechniques(g).filter((t) => !TECHNIQUES[t].highEffortOnly).reduce((points, t) => points + share(t), 0);
    const ahead = lead + own - g.rivalTechniques.reduce((points, t) => points + share(t) * C.rivalShare, 0);
    const needs = NEEDS[id]?.techniques ?? [];
    const opens = needs.includes(technique);
    const without = opens ? 0 : value(ahead, serving);
    // High effort can wait for the last quarter, when what it costs to serve hardly matters.
    const lastQuarter = value(ahead, serving) + C.valuationPerRevenue * (shareAt(ahead + share("reasoning")) - shareAt(ahead));
    const having = isCompanyWide(technique) ? value(...COMPANY_WIDE[technique](g, modalityOf(id), ahead, serving, belief[technique]))
      : technique === "reasoning" ? Math.max(lastQuarter, value(ahead + share(technique), serving + C.highEffortCost))
      : value(ahead + share(technique), serving);
    // A product that isn't unlocked yet may never be.
    const chance = !opens && needs.some((t) => !isFinished(g, t)) ? 0.6 : 1;
    return sum + PRODUCTS[id].demand * promise(g, PRODUCTS[id].market) * chance * (having - without);
  }, 0);
  return total / steps;
}

const stepsLeft = (g: Game, t: TechniqueId) => C.researchSteps - (projectOf(g, t)?.steps ?? 0);

/** Puts the techniques it could still finish in the order to work on them. What they do for agents counts only for a player that means to sell them. */
type Study = (g: Game, unfinished: EarlyTechniqueId[], agents?: boolean) => EarlyTechniqueId[];

/** Works on whatever looks best value for the steps it still needs, so a weak reading can end a project. */
const byReadings: Study = (g, unfinished, agents) => {
  const belief = beliefs(g);
  const value = Object.fromEntries(unfinished.map((t) => [t, worth(g, t, belief, agents)]));
  return [...unfinished].sort((a, b) => value[b]! - value[a]!);
};
/** Finishes one technique whatever its readings say, then follows the readings. */
const first = (technique: EarlyTechniqueId): Study => (g, unfinished, agents) =>
  (unfinished.includes(technique) ? [technique] : byReadings(g, unfinished, agents));
/** Finishes every technique in a set order, whatever the readings say. */
const inOrder = (order: EarlyTechniqueId[]): Study => (_, unfinished) => order.filter((t) => unfinished.includes(t));

// --- Playing the whole game ---------------------------------------------------------------

interface Plan {
  /** The sizes at which it tests each family before anything else. */
  sizes: number[];
  pick: Pick;
  /** How many rounds it raises, the first of them as soon as its experiments are done. None if it does better without. */
  rounds: number;
  /** The most it asks for in the first. */
  raiseUpTo: number;
  /** Null never researches. */
  study: Study | null;
  /** Sells in one market at a time, chosen by scouting, instead of in both. */
  oneMarket?: boolean;
  /** What it goes into besides text, each as soon as it opens. */
  adds?: AddedModality[];
  /**
   * Sells agents too, from the first quarter it can, unless the compute they take would earn more from everything else. "always" keeps them
   * on sale from then on, whatever they take from the rest. Without this it never sells them.
   */
  agents?: boolean | "always";
  /** Puts launching ahead of everything else, and never waits for a product to pay its way. */
  rush?: boolean;
  /** Bets nearly everything on a run whenever money is short and it's behind the best rival, instead of keeping enough to pay the bills. */
  bets?: boolean;
  /**
   * Buys machines once they look worth it, uses them wherever they save more and sells them once they don't pay.
   * "from 2017" also buys its first that year, whatever they look worth. Without this it always rents.
   */
  owns?: "when it pays" | "from 2017";
  /**
   * Builds data centres: one at a time, and only with the money for both payments, either once it expects to need more compute than it can get
   * or when one should bring in more than it costs. Or the biggest there is whenever it can make the first payment, again and again or only once.
   * Without this it never builds.
   */
  builds?: "when short" | "when it pays" | "biggest" | "biggest, once";
  /** Takes the cloud deal as soon as it's offered. Without this it never does. */
  deals?: boolean;
  /** Signs big customers' contracts: those it should be better off with once everything they cost is counted, or every one it can. Without this it signs none. */
  signs?: "what pays" | "everything";
  /** Who gets the compute once there's only so much of it, whatever that costs the other. Without this it weighs the two. */
  favours?: Favours;
  /** Builds a headquarters, each stage as soon as it would still leave this much once any data centre is paid for. Without this it never does. */
  headquarters?: number;
  /**
   * Buys the rival that comes up for sale if it can pay for it: after looking at its books, and only if they say its customers would add this
   * much, or without looking. Without this it never does.
   */
  buysRival?: number | "blind";
  /**
   * Designs its own chips once there's only so much compute: these, or whichever should bring in more, as soon as either should earn back its price
   * by the end. If `blind` it doesn't stop to work that out. Without this it never does.
   */
  chips?: { design: ChipDesign | "either"; blind?: boolean };
  /** Researches shared foundations after everything else, for as long as its readings come to this many points: 0 finishes it whatever they say. Without this it never does. */
  shares?: number;
  /** Tests the other architectures again once there's only so much compute, if its own can't keep up with the best rival. */
  rethinks?: boolean;
}

type Favours = "training" | "serving";

/** How far ahead of the best rival a model has to be before a player that favours one side leaves it alone, and the fewest quarters between its runs. The best of 36 settings for each. */
const FAVOURS: Record<Favours, { content: number; gap: number }> = { training: { content: 3, gap: 2 }, serving: { content: 14, gap: 2 } };

const CAREFUL: Plan = { sizes: [30, 120], pick: bySlope, rounds: 2, raiseUpTo: 550, study: byReadings };

/** Raises a first round and never another. */
const raiseOnce = (t: Table, upTo: number) =>
  !t.g.rounds.length && t.try({ type: "raise", amount: Math.min(upTo, maxRaise(t.g)) });

/** The biggest it makes its first run, and any. */
const BIGGEST = { first: 1600, any: 32000 };

/** How far ahead of the best rival it aims with any other run, cash allowing. Big runs a few years apart beat small ones often. */
const AIM = 32;

/** Money is short with fewer quarters of runway than this. What a bet then leaves is just enough for the starting team to launch what comes out. */
const LAST_BET = { runway: 8, leaves: 100 };

/** What it asks for in a later round. It wants the managers, and its shares are worth more to it than the cash. */
const LATER_ROUND = 250;

/** When it tests the other architectures again: once its own can't get this far ahead of the best rival. And the size it tests them at. */
const RETHINKING = { margin: 5, size: 1000 };

/** How long after a data centre arrives it should still be needed: to the end of its first year. */
const CENTRE_USED_FOR = 3;

/** When it buys machines: how many times their price they should bring back, and the cash it keeps after paying. */
const BUYING = { returns: 1.2, reserve: 500 };

/** What serving should cost in some later quarter, if what's on sale keeps its share of markets that grow as expected. */
function servingIn(g: Game, quarter: number): number {
  const last = g.history.at(-1);
  if (!last) return 0;
  return g.products.reduce((sum, { id }) => {
    const { market } = PRODUCTS[id];
    const grows = g.tookOff.includes(market) ? 1 : timesSize(g, market, quarter);
    return sum + ((last.wanted ?? last.sales)[id] ?? 0) * servingCost(g, id) * grows * C.marketGrowth ** (quarter - last.quarter);
  }, 0);
}

/**
 * The compute that a dollar of serving cost should take in some later quarter. Nobody is told that it will grow until
 * it starts to. Then it goes by the middle one of the three rates, until it has seen enough to work out its own.
 */
function usageIn(g: Game, quarter: number): number {
  if (g.quarter < C.usageFrom) return 1;
  const seen = g.history.filter((h) => h.usage !== undefined && h.quarter > C.usageFrom).at(-1);
  const growth = seen ? seen.usage! ** (1 / (seen.quarter - C.usageFrom)) : 1 + C.usageRates[1]!;
  return growth ** Math.max(0, quarter - C.usageFrom);
}

// --- Sharing out compute, from what the player can see -------------------------------------

/** Compute to be had in some quarter: what can be rented, and what comes without renting. */
interface Compute { rent: number; own: number }

/** What's left of it now, or all there should be in a later quarter. */
function computeIn(g: Game, quarter: number): Compute {
  const then = { ...g, quarter }, now = quarter === g.quarter;
  const rent = now ? Math.max(0, rentLimit(quarter) - g.rented) : rentLimit(quarter);
  return { rent, own: now ? (limited(g) ? poolLeft(g) - rent : 0) : machineCompute(then) + dealCompute(then) };
}

/** What nobody has been promised of the compute still to be had this quarter. Everyone here who signs contracts means to keep them. */
const unpromised = (g: Game) => Math.max(0, poolLeft(g) - promised(g));

/** What contracts signed so far should leave in some quarter: what they pay less the rent, and the compute they don't take. They have the company's own first. */
function promisesIn(g: Game, quarter: number, { rent, own }: Compute): { pay: number; left: Compute } {
  const then = { ...g, quarter }, size = promised(then), owned = Math.min(size, own), rented = Math.min(size - owned, rent);
  return { pay: contractsIn(then).reduce((sum, c) => sum + c.fee, 0) - rented * computePrice(then), left: { rent: rent - rented, own: own - owned } };
}

/** What there should be to sell in some quarter: the size of each product's market, its best rival, the compute a dollar of serving takes, and what contracts pay and the compute they leave. */
interface Outlook { quarter: number; market: Record<ProductId, number>; rival: Record<ProductId, number>; usage: number; pay: number; compute: Compute }

function outlookFor(g: Game, quarter: number): Outlook {
  const then = { ...g, quarter };
  const each = (of: (id: ProductId) => number) => Object.fromEntries(PRODUCT_IDS.map((id) => [id, of(id)])) as Record<ProductId, number>;
  const { pay, left } = promisesIn(g, quarter, computeIn(g, quarter));
  return {
    quarter, usage: usageIn(g, quarter), pay, compute: left,
    market: each((id) => marketSize(then, id, false) * timesSize(g, PRODUCTS[id].market, quarter)), rival: each((id) => rivalQuality(then, id)),
  };
}

/** The same for every quarter left. */
const outlooks = (g: Game) => Array.from({ length: C.quarters - g.quarter + 1 }, (_, i) => outlookFor(g, g.quarter + i));

/** What some products should sell with compute for everyone, what serving that costs, and the compute it takes. */
interface Demand { wanted: number; bill: number; need: number }

/** That in each of some quarters for everything on sale, and then for everything but agents if they're on sale, as they can go whenever the rest needs their compute more. */
function demandOver(g: Game, quarters: Outlook[]): Demand[][] {
  const boost = 1 + engineerBoost(Math.max(0, spareEngineers(g)));
  const products = g.products.map(({ id }) => ({ id, cost: servingCost(g, id), appetite: appetite(id) })).sort((a, b) => +(a.id === "agents") - +(b.id === "agents"));
  const others = openModalities(g).filter((m) => m !== "text" && bestModel(g, m));
  // A product's quality stays as it is until another modality's model falls behind and stops lifting it, so it's only worked out again then.
  let lifting: number | null = null;
  let qualities: number[] = [];
  return quarters.map(({ quarter, market, rival, usage }) => {
    const then = { ...g, quarter }, lifts = others.filter((m) => matchesRival(then, m)).length;
    if (lifts !== lifting) [lifting, qualities] = [lifts, products.map(({ id }) => quality(then, id)!)];
    let [wanted, bill, need] = [0, 0, 0];
    let without: Demand | null = null;
    for (const [i, { id, cost, appetite }] of products.entries()) {
      if (id === "agents") without = { wanted, bill, need };
      const sales = market[id] * shareAt(qualities[i]! - rival[id]) * boost;
      wanted += sales;
      bill += sales * cost;
      need += sales * cost * appetite * usage;
    }
    return without ? [{ wanted, bill, need }, without] : [{ wanted, bill, need }];
  });
}

/** What the better of those should make after serving, and contracts with them, with this much compute left for customers. In the last quarter it counts what investors make of it too. */
function makes(g: Game, { quarter, pay, compute }: Outlook, demand: Demand[], { rent, own } = compute): number {
  const last = quarter === C.quarters;
  let most = -Infinity;
  for (const { wanted, bill, need } of demand) {
    const served = need > rent + own ? (rent + own) / need : 1;
    most = Math.max(most, (wanted - bill) * served + bill * Math.min(served, need ? own / need : 0) + (last ? C.valuationPerRevenue * wanted * served : 0));
  }
  return most + pay + (last ? C.valuationPerLead * Math.max(0, (bestModel(g)?.score ?? 0) - frontierAt(quarter) + C.leadOffset) : 0);
}

/** The same over all of those quarters. */
const makesOver = (g: Game, quarters: Outlook[]) => demandOver(g, quarters).reduce((sum, demand, i) => sum + makes(g, quarters[i]!, demand), 0);

/** What a run could score and how likely each is: with a spike and a rollback or without, and with good luck, bad luck or neither. */
function outcomes(g: Game, family: Family, size: number, modality: Modality): { score: number; chance: number }[] {
  const effective = effectiveSize(g, size, modality), spikes = spikeChance(g, size, modality);
  return ([[effective, 1 - spikes], [effective * C.rollbackKeeps, spikes]] as const).flatMap(([e, chance]) => {
    const middle = expected(g, family, e, modality);
    // Three points that have the same spread as the luck of a run.
    return [-1, 0, 1].map((luck) => ({ score: middle + luck * C.runVariation * Math.sqrt(2), chance: chance * (luck ? 0.25 : 0.5) }));
  });
}

/** Whether a player would sell a product if it could. */
type Wants = (id: ProductId) => boolean;

/** The company with a new model of some score, selling whatever that opens up. */
function withModel(g: Game, modality: Modality, family: Family, score: number, wants: Wants): Game {
  const model: Model = { modality, family, score, margin: C.finalMargin, quarter: g.quarter, techniques: modelTechniques(g, modality) };
  const next = { ...g, models: [...g.models, model] };
  const opened = PRODUCT_IDS.filter((id) => modalityOf(id) === modality && wants(id) && !onSale(g, id) && !missingFor(next, id));
  return { ...next, products: [...g.products, ...opened.map((id) => ({ id, since: g.quarter, effort: "normal" as const }))] };
}

/** How many modalities it can sell in without stopping to weigh them up. */
const EASY = 2;

/**
 * The modalities to sell in, which is all it has models for unless some of them would take compute that the rest would earn more from.
 * That can mean giving one up for another. It judges by the rest of the game, going by the models it has.
 */
function worthSelling(g: Game, wants: Wants, ahead = outlooks): Modality[] {
  const has = openModalities(g).filter((m) => bestModel(g, m));
  if (!limited(g) || has.length <= EASY) return has;
  const quarters = ahead(g);
  const sets = has.filter((m) => m !== "text").reduce<Modality[][]>((sets, m) => [...sets, ...sets.map((set) => [...set, m])], [["text"]]);
  const earns = (set: Modality[]) => {
    const products = PRODUCT_IDS.filter((id) => set.includes(modalityOf(id)) && (onSale(g, id) || (wants(id) && !missingFor(g, id))))
      .map((id) => g.products.find((p) => p.id === id) ?? { id, since: g.quarter, effort: "normal" as const });
    return makesOver({ ...g, products }, quarters);
  };
  return sets.map((set) => ({ set, earns: earns(set) })).reduce((a, b) => (b.earns > a.earns ? b : a)).set;
}

/** Whether it could start a run of some kind now. A better model than it has can wait until compute is back to its usual price, and its first text model isn't one to weigh. */
const canTrain = (g: Game, modality: Modality) => g.quarter < C.quarters && g.focus >= FOCUS_COST.train && (bestModel(g, modality) ? !inShortage(g) : modality !== "text");

/** How finely it tells scores apart when it plans ahead. */
const SCORE_STEP = 1.5;

/**
 * The size of run that should do most for the company if it starts now, or 0 if it should do better without one this quarter,
 * how much better it is than that, and what the rest of the game should bring in with it. It works back from the last quarter to what having a model
 * of each score would be worth from then on, with whatever it should train to replace it. Each quarter it sets what a run could add against its rent and
 * the customers turned away. No run is so big that it breaks a promise.
 */
function weighRun(g: Game, family: Family, modality: Modality, cash: number, wants: Wants): { size: number; gain: number; total: number } {
  const quarters = outlooks(g);
  // From the most there is down to the smallest run, in steps small enough to find about the best, and the most it can do now.
  const sizes = [Math.min(unpromised(g), sizeFor(g, Math.max(0, cash)))];
  for (let size = Math.max(...quarters.map(({ compute }) => compute.rent + compute.own)); size >= C.trainMinSize; size /= 1.3) sizes.push(size);
  const has = bestModel(g, modality)?.score ?? -Infinity;
  const runs = sizes.filter((size) => size >= C.trainMinSize).map((size) => ({ size, could: outcomes(g, family, size, modality) }));
  const scores = runs.flatMap(({ could }) => could.map((o) => o.score));
  const top = Math.max(...scores);
  if (!(top > has + 1)) return { size: 0, gain: 0, total: makesOver(g, quarters) };
  const now = canTrain(g, modality);
  /** The company as it is, and then with a better and better model. */
  const from = Math.max(has, Math.min(...scores) - SCORE_STEP);
  // A good enough model may be worth giving up another modality for.
  const sells = worthSelling(withModel(g, modality, family, top, wants), wants, () => quarters);
  const levels = [g, ...Array.from({ length: Math.ceil((top - from) / SCORE_STEP) }, (_, i) => {
    const then = withModel(g, modality, family, from + (i + 1) * SCORE_STEP, wants);
    return { ...then, products: then.products.filter((p) => sells.includes(modalityOf(p.id))) };
  })];
  const levelOf = (score: number) => Math.max(0, Math.min(levels.length - 1, Math.round((score - from) / SCORE_STEP)));
  const could = runs.map((run) => run.could.map((o) => ({ level: levelOf(o.score), chance: o.chance })));
  const demands = levels.map((then) => demandOver(then, quarters));
  const income = Math.max(0, makes(g, quarters[0]!, demands[0]![0]!));
  /** What each level is worth from the quarter after on. */
  let after = levels.map(() => 0);
  let best = { size: 0, gain: 0, total: 0 };
  for (const [wait, outlook] of [...quarters.entries()].reverse()) {
    const { compute } = outlook, price = computePrice(g) * (1 - C.computePriceFall) ** wait;
    const demand = demands.map((d) => d[wait]!);
    const value = levels.map((then, i) => makes(then, outlook, demand[i]!) + after[i]!);
    const next = [...value];
    for (const [run, { size }] of runs.entries()) {
      if (!wait && !now) break;
      const rented = Math.min(size, compute.rent), cost = rented * price;
      if (size > compute.rent + compute.own || cost > cash + wait * income / 2) continue;
      const left = { rent: compute.rent - rented, own: compute.own - (size - rented) };
      const during = levels.map((then, i) => makes(then, outlook, demand[i]!, left) + after[i]!);
      for (let level = 0; level < (wait ? levels.length : 1); level++) {
        let worth = -cost;
        for (const o of could[run]!) worth += o.chance * during[Math.max(level, o.level)]!;
        if (worth > next[level]!) next[level] = worth;
        if (!wait && worth - value[0]! > best.gain) best = { size, gain: worth - value[0]!, total: 0 };
      }
    }
    after = next;
  }
  return { ...best, total: after[0]! };
}

/**
 * The most that one cluster should bring in, on top of what the others do, before it's sold in the best quarter
 * for that. Everything else it owns is taken to stay. It counts serving only, as runs are too few to buy for.
 */
function clusterBrings(g: Game, cluster: Cluster, others: Cluster[]): number {
  const covers = (clusters: Cluster[], quarter: number) => Math.min(machineCompute({ ...g, clusters, quarter }) / usageIn(g, quarter), servingIn(g, quarter));
  let earned = 0;
  let most = -Infinity;
  for (let quarter = Math.max(g.quarter, cluster.bought + 1); quarter <= C.quarters; quarter++) {
    most = Math.max(most, earned + resalePrice({ ...g, quarter }, cluster));
    earned += covers([...others, cluster], quarter) - covers(others, quarter) - C.clusterUpkeep;
  }
  // What it still owns at the end counts at the same price.
  return Math.max(most, earned + resalePrice({ ...g, quarter: C.quarters }, cluster));
}

/**
 * What selling agents should add this quarter, after what serving costs, or take away if everything else needs the compute more.
 * In the last quarter only the revenue counts. It goes by the compute left now, so it's for when any runs have had theirs.
 */
function agentsAdd(g: Game): number {
  const brings = (ids: ProductId[]) => {
    let [earns, needs] = [0, 0];
    for (const id of ids) {
      const cost = servingCost(g, id);
      const sold = marketSize(g, id, g.tookOff.includes(PRODUCTS[id].market)) * shareAt(quality(g, id)! - rivalQuality(g, id));
      earns += sold * (g.quarter === C.quarters ? 1 : 1 - cost);
      needs += sold * cost * appetite(id) * usageIn(g, g.quarter);
    }
    return earns * Math.min(1, unpromised(g) / needs);
  };
  const others = g.products.map((p) => p.id).filter((id) => id !== "agents");
  return brings([...others, "agents"]) - (others.length ? brings(others) : 0);
}

type AddedModality = Exclude<Modality, "text">;

/** How it goes about another modality: the sizes it tests at, how far ahead of the best rival it aims, and how much of its spare cash goes into renting a run. */
const ADDING: Record<AddedModality, { sizes: number[]; aim: number; share: number }> = {
  image: { sizes: [50, 800], aim: 20, share: 0.3 },
  audio: { sizes: [30, 300], aim: 30, share: 0.3 },
  video: { sizes: [60, 1200], aim: 30, share: 0.3 },
};

/** What's still to pay on data centres that are being built. */
const owed = (g: Game) => comingCentres(g).reduce((sum, c) => sum + halfPrice(c.size), 0);

/**
 * The cash it could put into a run and still pay the bills until its products bring in more. Once there's only so much
 * compute it counts on no sales, as a run can leave none for customers. What it owes on a data centre is put by from the day it orders.
 */
const spendable = (g: Game) => g.cash - owed(g) - Math.max(0, burn(g) - (limited(g) ? 0 : g.revenue * 0.6));

/** How likely a market is to be the first to take off, next to the other: a quarter selling there without a takeoff counts against it. */
function chanceOfTakeoff(g: Game, market: Market): number {
  const lastSold = g.history.filter(({ sales }) => PRODUCT_IDS.some((id) => sales[id] !== undefined && PRODUCTS[id].market === market)).at(-1)?.quarter ?? 0;
  const datesLeft = Math.min(1, (C.takeoffLatest - lastSold) / (C.takeoffLatest - C.takeoffEarliest + 1));
  return (g.scouting[0]?.market === market ? C.scoutAccuracy : 1 - C.scoutAccuracy) * Math.max(0, datesLeft);
}

/**
 * Plays every part of the game: experiments, raising, training, products, engineers, research,
 * updates and reasoning effort. Its settings are the best found by trying alternatives to each.
 */
const wholeGame = (plan: Plan) => (t: Table) => {
  const last = t.g.quarter === C.quarters;
  /** What it has planned this quarter for the company as it was at the time. */
  const plans = new Map<Game, ReturnType<typeof weighRun>>();
  /** The modalities worth selling in, going by the models it has now. */
  let sells: Modality[] = [];
  /** Only some plans mean to sell agents, and one in one market keeps to the one it's in. */
  const wants: Wants = (id) => (plan.agents || id !== "agents") && (!plan.oneMarket || !t.g.products.length || PRODUCTS[id].market === PRODUCTS[t.g.products[0]!.id].market);
  /** Takes an action if there would still be this many quarters of cash. */
  const afford = (a: Action, cost: number, quarters: number) =>
    runway(t.g, t.g.cash - cost) >= Math.min(quarters, C.quarters + 1 - t.g.quarter) && t.try(a);

  const tests = FAMILIES.flatMap((family) => plan.sizes.map((size): Action => ({ type: "test", family, size }))).slice(testsOf(t.g, "text"));
  if (!t.g.models.length && !t.family.text && tests.length) {
    for (const test of tests.slice(0, C.focus)) t.try(test);
    return;
  }
  t.family.text ??= plan.pick(t);

  if (plan.owns) sellMachines();
  if (!last) raise();
  if (plan.owns === "from 2017" && t.g.quarter <= 4 && !t.g.clusters.length) t.try({ type: "buy" });
  if (last) research();
  const stage = nextStage(t.g);
  if (plan.headquarters !== undefined && stage && t.g.cash - owed(t.g) - stage.price >= plan.headquarters) t.try({ type: "headquarters" });
  if (plan.buysRival !== undefined) buyRival();
  if (plan.chips && limited(t.g) && bestModel(t.g)) designChips(plan.chips);
  if (plan.rush && !last) launch();
  // Investors value the last quarter's sales, and a run then would turn away too many of the customers behind them.
  if (!last) {
    train();
    for (const modality of plan.adds ?? []) workOn(modality);
    if (limited(t.g)) {
      if (plan.rethinks) rethink();
      if (plan.builds) build();
      if (plan.deals) t.try({ type: "deal" });
      sign();
      const { models } = t.g;
      if (plan.favours) favour(plan.favours);
      else while (weigh());
      // A better model may have been all that was missing.
      if (t.g.models.length > models.length) sign();
    }
  }
  if (plan.oneMarket) changeMarket();
  launch();
  afford({ type: "update" }, C.updateCost, 2);
  if (waiting().length > spareNextQuarter(t.g)) hireEngineer(1);
  research();
  const kept = waiting().length ? 1 : 0;
  if (t.g.products.length && engineerBoost(spareNextQuarter(t.g) - kept) < C.engineerBoostCap) hireEngineer(4);
  setEfforts();
  // Not over a small loss, as bringing them back costs as much as any launch.
  if (plan.agents !== "always" && onSale(t.g, "agents") && agentsAdd(t.g) < -C.launchCost) t.try({ type: "retire", product: "agents" });
  if (plan.owns) buyMachines();
  // By now it knows what customers need in the quarter that investors go by.
  if (last) sign();
  while (t.try({ type: "consult" }));

  /**
   * Sells whatever should bring in less than it fetches now, and anything at all if the cash is about to run out.
   * Before its first sales it has nothing to judge by, and a run to use them on.
   */
  function sellMachines() {
    for (let oldest = nextToSell(t.g); oldest; oldest = nextToSell(t.g)) {
      const pays = !everSold(t.g) || clusterBrings(t.g, oldest, t.g.clusters.filter((c) => c !== oldest)) > resalePrice(t.g, oldest);
      if ((pays && runway(t.g) >= 2) || !t.try({ type: "sell" })) return;
    }
  }

  function buyMachines() {
    const price = clusterPrice(t.g);
    const pays = () => clusterBrings(t.g, { bought: t.g.quarter }, t.g.clusters) >= BUYING.returns * price;
    const buy: Action = { type: "buy" };
    // It goes by the runway that Buy shows, which counts the upkeep to come.
    const lasts = () => !blocked(t.g, buy) && runway(apply(t.g, buy)) >= Math.min(4, C.quarters + 1 - t.g.quarter);
    while (t.g.cash >= price + BUYING.reserve && pays() && lasts() && t.try(buy));
  }

  /**
   * Raises a second round only while the first takeoff should double what it sells by the time the
   * board looks, which leaves room above its target. A second takeoff can't do as much for a company
   * that sells in both markets, so a plan with a third round takes its chances.
   */
  function raise() {
    const { g } = t;
    if (g.rounds.length >= plan.rounds) return;
    if (!g.rounds.length) return void raiseOnce(t, plan.raiseUpTo);
    const grows = demandIn(g, g.quarter + C.boardGrace) / demandIn(g, g.quarter - 1);
    if (g.rounds.length > 1 || grows >= 2) t.try({ type: "raise", amount: LATER_ROUND });
  }

  function train() {
    const { g } = t;
    const model = bestModel(g);
    const family = t.family.text!;
    const bets = plan.bets && runway(g) < LAST_BET.runway && !matchesRival(g, "text");
    if (limited(g) && model && !bets) return;
    const most = bets ? Infinity : !model ? BIGGEST.first : Math.min(BIGGEST.any, sizeToReach(g, family, frontierAt(g.quarter, model.modality) + AIM));
    // Until something sells, it keeps enough back to launch.
    const { size, machines } = book(most, bets ? g.cash - LAST_BET.leaves : spendable(g) - (g.products.length ? 0 : C.launchCost));
    if (size < C.trainMinSize) return;
    if (bets) {
      if (model && expected(g, family, effectiveSize(g, size)) <= model.score) return;
    } else if (model) {
      // A better model can wait until compute is back to its usual price.
      if (inShortage(g)) return;
      if (expected(g, family, effectiveSize(g, size)) < model.score + 3) return;
      if (model.score >= frontierAt(g.quarter, model.modality) + 3 || g.quarter - t.lastTrained.text! < 3) return;
    }
    if (t.try({ type: "train", family, size, machines })) t.lastTrained.text = t.g.quarter;
  }

  /** Once there's only so much compute, starts whichever run of any kind should do most for the company, if there is one. Returns whether to look for another. */
  function weigh(): boolean {
    const { g } = t;
    if (g.focus < FOCUS_COST.train) return false;
    const cash = spendable(g);
    let best = { modality: "text" as Modality, size: 0, gain: 0 };
    for (const modality of openModalities(g)) {
      const family = t.family[modality];
      if (!family || !canTrain(g, modality)) continue;
      const run = modality === "text" ? planned(g) : weighRun(g, family, modality, cash, wants);
      if (run.gain > best.gain) best = { modality, ...run };
    }
    return !!best.size && trainLimited(best.modality, best.size, cash);
  }

  /**
   * How much more compute it should want in some later quarter than it could get: enough for its customers, if they need more as usage and
   * markets have been growing, and for a run that would match the best rival. Below nothing if there should be some to spare.
   */
  function shortBy(quarter: number): number {
    const { g } = t;
    const { compute, usage } = outlookFor(g, quarter), last = g.quarter - 1;
    const customers = needFor(g) * (usage / usageIn(g, last)) * C.marketGrowth ** (quarter - last);
    return customers + sizeToReach(g, t.family.text!, frontierAt(quarter)) - compute.rent - compute.own;
  }

  /** Orders a data centre. The sensible way is the smallest that should cover what it will be short of, or the biggest it can pay for if none would. */
  function build() {
    const { g } = t;
    if (plan.builds === "biggest" || plan.builds === "biggest, once") {
      if (plan.builds === "biggest" || !g.centres.length) t.try({ type: "build", size: C.centreSizes.at(-1)! });
      return;
    }
    if (plan.builds === "when it pays") return buildIfItPays();
    const until = g.quarter + C.centreDelay + CENTRE_USED_FOR;
    if (until > C.quarters || comingCentres(g).length || !needFor(g)) return;
    const short = shortBy(until);
    const sizes = C.centreSizes.filter((size) => centrePrice(size) <= spendable(g));
    const size = sizes.find((size) => size >= short) ?? sizes.at(-1);
    if (short > 0 && size) t.try({ type: "build", size });
  }

  /** Buys the rival that's for sale, if that would leave enough to pay for any data centre. It looks at the books only when it could go on to buy. */
  function buyRival() {
    if (!sellerWaiting(t.g) || t.g.cash - owed(t.g) < C.sellerPrice + C.booksCost) return;
    if (plan.buysRival !== "blind") {
      if (!t.g.books) t.try({ type: "inspect" });
      if (!t.g.books || t.g.books.adds < plan.buysRival!) return;
    }
    t.try({ type: "acquire" });
  }

  /** Pays for the design that should bring in most beyond its price, if any should, weighing how likely each is to work. */
  function designChips({ design, blind }: NonNullable<Plan["chips"]>) {
    const { g } = t;
    if (spendable(g) < C.chipsPrice) return;
    const gain = (design: ChipDesign) => {
      if (blind) return 1;
      const { chance } = C.chipDesigns[design], fails = apply(g, { type: "chips", design });
      const works: Game = { ...fails, chips: fails.chips!.map((c) => ({ ...c, works: c.works ?? true })) };
      return chance * prospects(works) + (chance < 1 ? (1 - chance) * prospects(fails) : 0) - prospects(g) - C.chipsPrice;
    };
    const choices = CHIP_DESIGNS.filter((d) => (design === "either" || d === design) && !blocked(g, { type: "chips", design: d })).map((d) => ({ design: d, gain: gain(d) }));
    const best = choices.sort((a, b) => b.gain - a.gain)[0];
    if (best && best.gain > 0) t.try({ type: "chips", design: best.design });
  }

  /** Orders whichever data centre should bring in most beyond its price, its upkeep and what it will fetch at the end, if any should. */
  function buildIfItPays() {
    const { g } = t;
    if (comingCentres(g).length) return;
    const running = C.quarters - g.quarter - C.centreDelay + 1;
    const gain = (size: number) => prospects(apply(g, { type: "build", size })) - prospects(g)
      - centrePrice(size) - centreUpkeep(size) * running + centreResale({ ...g, quarter: C.quarters }, { size, ordered: g.quarter });
    const sizes = C.centreSizes.filter((size) => centrePrice(size) <= spendable(g) && !blocked(g, { type: "build", size })).map((size) => ({ size, gain: gain(size) }));
    const best = sizes.reduce((a, b) => (b.gain > a.gain ? b : a), { size: 0, gain: 0 });
    if (best.size) t.try({ type: "build", size: best.size });
  }

  /** The text run it would start now. It's asked for more than once while nothing changes, and is slow to work out. */
  function planned(g: Game): ReturnType<typeof weighRun> {
    const plan = plans.get(g) ?? weighRun(g, t.family.text!, "text", spendable(g), wants);
    plans.set(g, plan);
    return plan;
  }

  /** What the rest of the game should bring in, by the same plan: its customers, the contracts it has signed, and its runs from now on. Neither the bills nor what it builds are in it. */
  function prospects(g: Game): number {
    return planned(g).total;
  }

  /** Signs this quarter's offer, or lets it go. To see what it's worth it plans the rest of the game with it and without. */
  function sign() {
    const { g } = t, offer = offerNow(g), act: Action = { type: "sign" };
    if (!plan.signs || !offer || blocked(g, act)) return;
    if (plan.signs === "what pays") {
      const signed = apply(g, act), quarters = Array.from({ length: Math.min(offer.quarters, C.quarters - g.quarter + 1) }, (_, i) => g.quarter + i);
      if (quarters.some((quarter) => wouldBreak({ ...signed, quarter, rented: quarter === g.quarter ? g.rented : 0 }).length)) return;
      if (prospects(signed) <= prospects(g)) return;
    }
    t.try(act);
  }

  /** Trains text whenever its model isn't far enough ahead. One side takes all it can use, and the other only what customers shouldn't need. */
  function favour(side: Favours) {
    const { g } = t;
    const model = bestModel(g), family = t.family.text!;
    const { content, gap } = FAVOURS[side];
    if (!model || inShortage(g) || model.score >= frontierAt(g.quarter) + content || g.quarter - t.lastTrained.text! < gap) return;
    const room = unpromised(g) - (side === "serving" ? demandOver(g, [outlookFor(g, g.quarter)])[0]![0]!.need : 0);
    const size = Math.min(room, sizeToReach(g, family, frontierAt(g.quarter) + AIM), sizeFor(g, Math.max(0, spendable(g))));
    if (size >= C.trainMinSize && expected(g, family, effectiveSize(g, size)) >= model.score + 3) trainLimited("text", size, spendable(g));
  }

  /** Starts a run of up to some size, unless Train says it would have the board replace it. */
  function trainLimited(modality: Modality, most: number, cash: number): boolean {
    const { size, machines } = book(most, cash);
    if (size < C.trainMinSize || shortfall(t.g, size).ousts || !t.try({ type: "train", modality, family: t.family[modality]!, size, machines })) return false;
    t.lastTrained[modality] = t.g.quarter;
    return true;
  }

  /** Tests each architecture at a size that tells them apart, if all the compute there is wouldn't put its own ahead of the best rival. Then it goes with whichever should do best with that much. */
  function rethink() {
    const { g } = t;
    const reaches = (f: Family) => expected(g, f, effectiveSize(g, poolLeft(g)));
    if (!bestModel(g) || reaches(t.family.text!) >= frontierAt(g.quarter) + RETHINKING.margin) return;
    for (const family of FAMILIES) {
      if (evidenceOf(t.g, family, "text").every((e) => e.size < RETHINKING.size)) afford({ type: "test", family, size: RETHINKING.size }, rentFor(t.g, RETHINKING.size), 3);
    }
    if (FAMILIES.some((f) => !evidenceOf(t.g, f, "text").length)) return;
    t.family.text = bestBy((f) => expected(t.g, f, effectiveSize(t.g, rentLimit(t.g.quarter))));
  }

  /** The size of a run it would book, up to some size and with this much to spend on rent, and whether its own machines should help. */
  function book(most: number, cash: number): { size: number; machines: boolean } {
    const { g } = t;
    const sized = (machines: boolean) => Math.floor(Math.min(most, sizeFor(g, Math.max(0, cash), machines)));
    const rented = sized(false);
    const machines = !machinesUnusable(g) && (rented < C.trainMinSize || betterOnRun(g, rented));
    return { size: machines ? sized(true) : rented, machines };
  }

  /**
   * Starts again from scratch: two sizes of experiment, then a run that should stay ahead for a while, and another once rivals
   * catch up. Once there's only so much compute it only experiments here, and weighs its runs with all the others.
   */
  function workOn(modality: AddedModality) {
    const { sizes, aim, share } = ADDING[modality];
    if (!openModalities(t.g).includes(modality)) return;
    if (!t.family[modality]) {
      const tests = FAMILIES.flatMap((family) => sizes.map((size): Action => ({ type: "test", modality, family, size })));
      for (const test of tests.slice(testsOf(t.g, modality))) if (!afford(test, rentFor(t.g, sizes.at(-1)!), 2)) return;
      t.family[modality] = plan.pick(t, modality);
    }
    const { g } = t;
    const family = t.family[modality]!;
    const model = bestModel(g, modality);
    if (limited(g)) return;
    const rival = frontierAt(g.quarter, modality);
    if (model && (model.score >= rival + 3 || inShortage(g))) return;
    const { size, machines } = book(Math.min(BIGGEST.any, sizeToReach(g, family, rival + aim, modality)), spendable(g) * share);
    if (size < C.trainMinSize) return;
    if (model && expected(g, family, effectiveSize(g, size, modality), modality) < model.score + 3) return;
    if (t.try({ type: "train", modality, family, size, machines })) t.lastTrained[modality] = g.quarter;
  }

  /** The products it would sell if it had the engineers, most promising first. */
  function waiting(): ProductId[] {
    const { g } = t;
    if (!g.products.length) return [];
    const value = (id: ProductId) => PRODUCTS[id].demand * promise(g, PRODUCTS[id].market);
    return PRODUCT_IDS
      .filter((id) => !onSale(g, id) && !missingFor(g, id) && wants(id) && (id !== "agents" || agentsAdd(g) >= C.launchCost))
      .filter((id) => plan.rush || last || income(g, id) >= 0)
      .filter((id) => sells.includes(modalityOf(id)))
      .sort((a, b) => value(b) - value(a));
  }

  /** Gives up any modality that's no longer worth selling in. */
  function drop() {
    sells = worthSelling(t.g, wants);
    for (const { id } of t.g.products) if (!sells.includes(modalityOf(id))) t.try({ type: "retire", product: id });
  }

  function launch() {
    drop();
    if (t.g.models.length && !t.g.products.length) {
      if (plan.oneMarket && !t.g.scouting.length && t.g.cash >= burn(t.g) + C.scoutCost + C.launchCost) t.try({ type: "scout" });
      const product = anyModelRuns(t.g.scouting[0]?.market ?? t.rng.pick(MARKETS));
      if (coversLaunch(product)) while (t.g.cash < C.launchCost && t.g.focus > FOCUS_COST.launch && t.try({ type: "consult" }));
      if (coversLaunch(product)) t.try({ type: "launch", product });
    }
    for (const product of waiting()) afford({ type: "launch", product }, C.launchCost, 1);
    if (!plan.rush) return;
    afford({ type: "update" }, C.updateCost, 1);
    for (const product of waiting()) afford({ type: "launch", product }, C.launchCost, 1);
    if (waiting().length > spareNextQuarter(t.g)) hireEngineer(1);
  }

  /** Whether it could pay this quarter's bills after its first launch, with gigs for the rest of its focus. */
  function coversLaunch(product: ProductId): boolean {
    const { g } = t;
    const gigs = Array.from({ length: Math.max(0, g.focus - FOCUS_COST.launch) }, (_, i) => consultFee({ ...g, gigs: g.gigs + i })).reduce((a, b) => a + b, 0);
    // The engineer is already on the payroll, and a new product may sell less than it seems.
    return g.cash + gigs - C.launchCost + (income(g, product) + C.engineerSalary) * 0.7 >= burn(g);
  }

  function hireEngineer(quarters: number) {
    if (!last) afford({ type: "hire", role: "engineer" }, C.engineerSalary * 2, quarters);
  }

  /** Moves once the other market is at least twice as likely to be the first to take off, going by the scout and by what it has seen while selling. */
  function changeMarket() {
    const { g } = t;
    if (!g.products.length || g.tookOff.length || g.cash < burn(g) + C.launchCost || g.focus < FOCUS_COST.launch) return;
    const { market } = PRODUCTS[g.products[0]!.id];
    const other = MARKETS.find((m) => m !== market)!;
    if (2 * chanceOfTakeoff(g, market) > chanceOfTakeoff(g, other)) return;
    for (const { id } of g.products) t.try({ type: "retire", product: id });
    t.try({ type: "launch", product: anyModelRuns(other) });
  }

  /** Takes a step on shared foundations, once everything else is finished and unless its readings so far come to less than this. Whether it did. */
  function share(least: number): boolean {
    const { g } = t;
    if (EARLY_TECHNIQUE_IDS.some((id) => !isFinished(g, id)) || stepsLeft(g, "shared") > C.quarters - g.quarter) return false;
    // A closer reading counts for more.
    const seen = (projectOf(g, "shared")?.readings ?? []).map((r) => ({ value: r.value, weight: 1 / r.margin ** 2 }));
    const total = seen.reduce((sum, r) => sum + r.weight, 0);
    if (total && seen.reduce((sum, r) => sum + r.value * r.weight, 0) / total < least) return false;
    return afford({ type: "research", technique: "shared" }, stepCost(g, "shared"), 2);
  }

  function research() {
    for (let project = 0; plan.study && project < projectLimit(t.g); project++) {
      const { g } = t;
      if (plan.shares !== undefined && share(plan.shares)) continue;
      const unfinished = EARLY_TECHNIQUE_IDS.filter((id) =>
        !isFinished(g, id) && projectOf(g, id)?.worked !== g.quarter && stepsLeft(g, id) <= C.quarters - g.quarter + 1);
      const [technique] = plan.study(g, unfinished, !!plan.agents);
      if (!technique || !afford({ type: "research", technique }, stepCost(g, technique), 1)) return;
    }
  }

  /**
   * Runs each product at whichever effort earns the company more. High effort takes compute from every other customer once
   * there isn't enough. Investors value revenue, so in the last quarter that's nearly all that counts.
   */
  function setEfforts() {
    const now = [outlookFor(t.g, t.g.quarter)];
    const earns = (g: Game) => makesOver(g, now);
    for (const { id, effort } of t.g.products) {
      const change: Action = { type: "setEffort", product: id, effort: effort === "high" ? "normal" : "high" };
      if (!blocked(t.g, change) && earns(apply(t.g, change)) > earns(t.g)) t.try(change);
    }
  }
};

/** The product in a market that any model can run. */
const anyModelRuns = (market: Market) => PRODUCT_IDS.find((id) => PRODUCTS[id].market === market && !NEEDS[id])!;

/**
 * How someone might play their first few games: careful with experiments, but it leaves research
 * alone, sells only what any model can run and doesn't plan for the end.
 */
const ordinary = (bothMarkets = false, signs = false) => (t: Table) => {
  const { sizes, pick } = CAREFUL;
  if (t.g.quarter <= FAMILIES.length) {
    for (const size of sizes) t.try({ type: "test", family: FAMILIES[t.g.quarter - 1]!, size });
    t.try({ type: "consult" });
    return;
  }
  t.family.text ??= pick(t);
  if (!t.g.rounds.length) {
    raiseOnce(t, 2000);
    t.try({ type: "consult" });
    return;
  }
  const size = Math.floor(Math.min(unpromised(t.g), Math.max(1600, sizeFor(t.g, t.g.cash / 2)), sizeFor(t.g, t.g.cash - burn(t.g) * 3)));
  const model = bestModel(t.g);
  const behind = !model || model.score < frontierAt(t.g.quarter, model.modality) + 3;
  if (behind && size >= C.trainMinSize && t.g.quarter - (t.lastTrained.text ?? -9) >= 3) {
    if (t.try({ type: "train", family: t.family.text, size })) t.lastTrained.text = t.g.quarter;
  }
  if (t.g.models.length && !t.g.products.length) {
    if (!t.g.scouting.length) t.try({ type: "scout" });
    t.try({ type: "launch", product: anyModelRuns(t.g.scouting[0]?.market ?? t.rng.pick(MARKETS)) });
  }
  if (bothMarkets && t.g.products.length) for (const market of MARKETS) t.try({ type: "launch", product: anyModelRuns(market) });
  // It goes by what Sign says of this quarter, and doesn't look any further.
  if (signs && offerNow(t.g) && signingMakes(t.g) > 0) t.try({ type: "sign" });
  // Two to spare earn the full revenue boost.
  if (t.g.cash > burn(t.g) * 6 && t.g.engineers + t.g.arriving.engineer < (bothMarkets ? MARKETS.length : 1) + 2) t.try({ type: "hire", role: "engineer" });
  if (t.g.cash < burn(t.g) * 5) t.try({ type: "consult" });
};

const CAREFULLY = wholeGame(CAREFUL);

/**
 * Uses everything that came with the limit on compute: it weighs training against customers, builds what should pay, sells agents and chooses between
 * contracts. It also tests the other architectures again if it falls behind, as nobody with this much to spend would stay behind. It leaves the cloud deal,
 * which costs it more of the company than the compute is worth to one that builds.
 */
const EVERYTHING: Plan = { ...CAREFUL, builds: "when it pays", agents: true, signs: "what pays", rethinks: true };

/** The best of all 720 orders, from 800 games in each and then 12,000 in the leaders. */
const BEST_ORDER: EarlyTechniqueId[] = ["training", "tools", "serving", "feedback", "context", "reasoning"];

export const PLAYERS: Player[] = [
  { name: "Only consults", quarter: (t) => { t.try({ type: "consult" }); t.try({ type: "consult" }); } },
  {
    name: "All in, no reserve",
    quarter: (t) => {
      const family = (t.family.text ??= t.rng.pick(FAMILIES));
      if (t.g.quarter === 1) t.try({ type: "train", family, size: 800 });
      else if (!t.g.products.length) {
        t.try({ type: "launch", product: anyModelRuns(t.rng.pick(MARKETS)) });
        raiseOnce(t, 2000);
      } else if (t.g.cash > 900 && bestModel(t.g)!.score < frontierAt(t.g.quarter) + 3) {
        t.try({ type: "train", family, size: Math.floor(sizeFor(t.g, t.g.cash - 200)) });
      }
    },
  },
  { name: "Ordinary play", quarter: ordinary() },
  { name: "  … and sells in both markets", quarter: ordinary(true) },
  { name: "  … and signs contracts", quarter: ordinary(false, true) },
  { name: "Trusts cheap experiments", quarter: wholeGame({ ...CAREFUL, sizes: [50], pick: byCheapest }) },
  { name: "Always picks Attention", quarter: wholeGame({ ...CAREFUL, sizes: [], pick: () => "Attention", rounds: 0 }) },
  { name: "Experiments at two sizes", quarter: CAREFULLY },
  { name: "  … and pushes through spikes", quarter: CAREFULLY, onRun: pushOn },
  { name: "  … and kills poor runs", quarter: CAREFULLY, onRun: killBad },
  { name: "  … and bets everything when money is short", quarter: wholeGame({ ...CAREFUL, bets: true }) },
  // The careful player weighs training against customers. These two always put one first.
  { name: "  … and always trains", quarter: wholeGame({ ...CAREFUL, favours: "training" }) },
  { name: "  … and always serves customers first", quarter: wholeGame({ ...CAREFUL, favours: "serving" }) },
  { name: "  … and tests the others again if it falls behind", quarter: wholeGame({ ...CAREFUL, rethinks: true }) },
  { name: "  … and buys machines", quarter: wholeGame({ ...CAREFUL, owns: "when it pays" }) },
  // The machines take most of what it raises, so it does best asking for twice as much, and then selling them again within the year.
  { name: "  … and buys machines in 2017", quarter: wholeGame({ ...CAREFUL, owns: "from 2017", raiseUpTo: 1100 }) },
  // With only one market to live off, it does best with more behind it.
  { name: "  … and sells in one market", quarter: wholeGame({ ...CAREFUL, oneMarket: true, raiseUpTo: 850 }) },
  { name: "  … and only retrains", quarter: wholeGame({ ...CAREFUL, study: null }) },
  { name: "  … and raises only once", quarter: wholeGame({ ...CAREFUL, rounds: 1 }) },
  { name: "  … and raises a third round", quarter: wholeGame({ ...CAREFUL, rounds: 3 }) },
  { name: "  … and adds images", quarter: wholeGame({ ...CAREFUL, adds: ["image"] }) },
  { name: "  … and adds audio", quarter: wholeGame({ ...CAREFUL, adds: ["audio"] }) },
  { name: "  … and adds video", quarter: wholeGame({ ...CAREFUL, adds: ["video"] }) },
  { name: "  … and adds images and video", quarter: wholeGame({ ...CAREFUL, adds: ["image", "video"] }) },
  { name: "  … and tries everything", quarter: wholeGame({ ...CAREFUL, adds: ["image", "audio", "video"] }) },
  { name: "  … and builds when it expects to run short", quarter: wholeGame({ ...CAREFUL, builds: "when short" }) },
  { name: "  … and always builds the biggest at once", quarter: wholeGame({ ...CAREFUL, builds: "biggest" }) },
  // The harder test of what a data centre costs, as the one above goes under far more often.
  { name: "  … and builds the biggest at once, but only one", quarter: wholeGame({ ...CAREFUL, builds: "biggest, once" }) },
  { name: "  … and takes the cloud deal", quarter: wholeGame({ ...CAREFUL, deals: true }) },
  { name: "  … and sells agents", quarter: wholeGame({ ...CAREFUL, agents: true }) },
  { name: "  … and uses everything new", quarter: wholeGame(EVERYTHING) },
  { name: "  … and uses everything new, but signs no contracts", quarter: wholeGame({ ...EVERYTHING, signs: undefined }) },
  { name: "  … and uses everything new, but signs every contract it can", quarter: wholeGame({ ...EVERYTHING, signs: "everything" }) },
  { name: "  … and uses everything new, but builds one of the biggest at once", quarter: wholeGame({ ...EVERYTHING, builds: "biggest, once" }) },
  { name: "  … and uses everything new, but sells no agents", quarter: wholeGame({ ...EVERYTHING, agents: false }) },
  // How much of what fills its late years comes from having found the best architecture.
  { name: "  … and uses everything new, but never tests the others again", quarter: wholeGame({ ...EVERYTHING, rethinks: false }) },
  // Judging agents a quarter at a time can mean taking them off sale around a run and launching them again, which is something to do but doesn't pay.
  { name: "  … and uses everything new, but never takes agents off sale", quarter: wholeGame({ ...EVERYTHING, agents: "always" }) },
  // Whether going broad still scores less than one more modality, once everyone has all of this.
  { name: "  … and uses everything new, and adds video", quarter: wholeGame({ ...EVERYTHING, adds: ["video"] }) },
  { name: "  … and uses everything new, and tries every modality", quarter: wholeGame({ ...EVERYTHING, adds: ["image", "audio", "video"] }) },
  // An expensive office: as soon as there's plenty left, and as soon as it can be paid for at all.
  { name: "  … and uses everything new, adds video and builds a headquarters", quarter: wholeGame({ ...EVERYTHING, adds: ["video"], headquarters: 5000 }) },
  { name: "  … and uses everything new, adds video and builds a headquarters with its last dollar", quarter: wholeGame({ ...EVERYTHING, adds: ["video"], headquarters: 0 }) },
  // The struggling rival: bought without looking, or only if its books say it's worth having.
  { name: "  … and uses everything new, adds video and buys the rival blind", quarter: wholeGame({ ...EVERYTHING, adds: ["video"], buysRival: "blind" }) },
  { name: "  … and uses everything new, adds video and buys the rival if its books look good", quarter: wholeGame({ ...EVERYTHING, adds: ["video"], buysRival: 0.3 }) },
  { name: "  … and uses everything new, adds video, builds a headquarters and buys the rival if its books look good", quarter: wholeGame({ ...EVERYTHING, adds: ["video"], headquarters: 5000, buysRival: 0.3 }) },
  // Chips of its own: as soon as it can pay for them, or only once they should earn that back.
  ...CHIP_DESIGNS.flatMap((design) => [
    { name: `  … and uses everything new, adds video and designs ${design} chips at once`, quarter: wholeGame({ ...EVERYTHING, adds: ["video"], chips: { design, blind: true } }) },
    { name: `  … and uses everything new, adds video and designs ${design} chips when they should pay`, quarter: wholeGame({ ...EVERYTHING, adds: ["video"], chips: { design } }) },
  ]),
  { name: "  … and uses everything new, adds video and designs whichever chips should pay", quarter: wholeGame({ ...EVERYTHING, adds: ["video"], chips: { design: "either" } }) },
  { name: "  … and buys everything money can: a headquarters, the rival if its books look good, and whichever chips should pay", quarter: wholeGame({ ...EVERYTHING, adds: ["video"], headquarters: 5000, buysRival: 0.3, chips: { design: "either" } }) },
  // Shared foundations, whatever its readings say or only while they aren't those of a dead end.
  { name: "  … and uses everything new, adds video and finishes shared foundations", quarter: wholeGame({ ...EVERYTHING, adds: ["video"], shares: 0 }) },
  { name: "  … and uses everything new, adds video and researches shared foundations while it looks good", quarter: wholeGame({ ...EVERYTHING, adds: ["video"], shares: 3 }) },
  { name: "  … and launches everything at once", quarter: wholeGame({ ...CAREFUL, rush: true }) },
  ...EARLY_TECHNIQUE_IDS.map((id) => ({ name: `  … and researches ${TECHNIQUES[id].name.toLowerCase()} first`, quarter: wholeGame({ ...CAREFUL, study: first(id) }) })),
  { name: "  … and researches in the best set order", quarter: wholeGame({ ...CAREFUL, study: inOrder(BEST_ORDER) }) },
  { name: "Knows the answer", quarter: wholeGame({ ...CAREFUL, sizes: [], pick: theScaler, rounds: 0 }) },
];

/** Whether a company could pay for a run that should match the best rival, with the architecture it has picked. */
const affordsMatch = (g: Game, family: Family) =>
  sizeFor(g, spendable(g)) >= C.trainMinSize && trueCapability(g.secret.profiles.text[family], effectiveSize(g, sizeFor(g, spendable(g)))) >= frontierAt(g.quarter);

const selling = (g: Game) => g.products.length > 0;

export interface Year {
  year: number;
  /** The share of the games still going in which some quarter began with enough cash for a run that should match the best rival. */
  affords: number;
  /** The share of all games lost during it. */
  lost: number;
  /** As in `Summary`, for this year alone. */
  workAfterLaunch: number | null;
  noWorkAfterLaunch: number | null;
  /** The share of those quarters in which signing a contract was all it did, gigs aside. */
  onlySigning: number | null;
  /** The share of its sales that came from contracts, and of the offers it could have signed, the share it didn't. Null if there were none of either. */
  fromContracts: number | null;
  turnedDown: number | null;
  /** What it typically has in the bank as a quarter ends, and the typical size of a run of any kind, whatever became of it. Null if there were none. */
  cash: number | null;
  run: number | null;
}

export interface Signing {
  /** Of the offers it could have signed, the share it didn't, and the share of all it sold from 2023 on that came from those it did. */
  turnedDown: number;
  ofSales: number;
  /** The share of its contracts that it broke, and the share of games in which it broke any. */
  broken: number;
  games: number;
  /** What that typically cost, as a share of the cash it had left to pay with, and the share of those games it lost within a year of it. Null if it broke none. */
  penalty: number | null;
  lost: number | null;
}

export interface Centres {
  /** The share of games in which it ordered any, and in which it went bankrupt as it made the second payment on one. */
  built: number;
  sunk: number;
  /** Of the quarters that end with one here, the share in which some of its own compute did nothing, and the share of that compute over them all. Null if none ever arrived. */
  idle: number | null;
  spare: number | null;
}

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
  /** Of the games that finish, the share in which customers were turned away in some quarter of the last two years, and in every one. Null if none do. */
  turnsAway: { some: number; always: number } | null;
  /** For a player that builds data centres. Null if it never ordered one. */
  centres: Centres | null;
  /** For a player that signs contracts. Null if it never signed one. */
  signing: Signing | null;
  /** The median score of the games in which it had settled on a weaker architecture for text by the time compute was limited. Null if there were none. */
  medianIfWrong: number | null;
  years: Year[];
}

const middle = (all: number[]) => [...all].sort((a, b) => a - b)[Math.floor(all.length / 2)] ?? null;

export function summarise(player: Player, games: number, from = 0): Summary {
  const scores: number[] = [];
  const wrong: number[] = [];
  const away = { some: 0, always: 0 };
  const centres = { built: 0, sunk: 0, quarters: 0, idle: 0, spare: 0, gives: 0 };
  const signing = { signed: 0, broken: 0, games: 0, lost: 0, penalties: [] as number[] };
  const count = { bankrupt: 0, ousted: 0, finished: 0 };
  let chose = 0;
  let right = 0;
  const launched = { quarters: 0, focus: 0, gigs: 0, idle: 0, noWork: 0 };
  const years = Array.from({ length: Math.ceil(C.quarters / 4) }, () => ({ playing: 0, affords: 0, lost: 0, quarters: 0, work: 0, noWork: 0, onlySigned: 0, sales: 0, fees: 0, offers: 0, signed: 0, cash: [] as number[], runs: [] as number[] }));
  for (let seed = from; seed < from + games; seed++) {
    const t = new Table(seed, player.onRun ?? rollBack);
    let afforded = 0;
    let weaker = false;
    while (!t.g.outcome) {
      const start = t.g;
      if (start.quarter === C.usageFrom && t.family.text) weaker = start.secret.profiles.text[t.family.text] !== "scaler";
      const year = years[Math.floor((start.quarter - 1) / 4)]!;
      if (start.quarter % 4 === 1) year.playing++;
      player.quarter(t);
      if (afforded < start.quarter - ((start.quarter - 1) % 4) && t.family.text && affordsMatch(start, t.family.text)) {
        afforded = start.quarter;
        year.affords++;
      }
      if (selling(start)) {
        launched.quarters++;
        const spent = start.focus - t.g.focus;
        launched.focus += spent;
        launched.gigs += t.g.gigs;
        // Free actions, such as retiring a product, don't count as doing something.
        if (!spent) launched.idle++;
        if (spent === t.g.gigs) launched.noWork++;
        year.quarters++;
        year.work += spent - t.g.gigs;
        if (spent === t.g.gigs) year.noWork++;
      }
      const ending = t.g, signed = ending.contracts.length > start.contracts.length;
      if (signed && ending.focus + ending.gigs + FOCUS_COST.sign === start.focus) year.onlySigned++;
      if (signed || !noSigning(start) || !noSigning(ending)) year.offers++;
      if (signed) year.signed++;
      for (const { kind, size } of ending.evidence.slice(start.evidence.length)) if (kind !== "test") year.runs.push(size);
      t.try({ type: "endQuarter" });
      year.sales += boardSales(t.g);
      year.fees += feesPaid(t.g);
      year.cash.push(t.g.cash);
      const paid = t.g.history.at(-1)!.contracts?.penalties;
      if (paid) signing.penalties.push(paid / Math.max(paid, t.g.cash + paid));
      if (arrivedCentres(ending).length) {
        // Customers use the cloud deal's compute first, and rent only once the company's own runs out.
        const spare = Math.max(0, freeCompute(ending) - Math.max(0, (t.g.history.at(-1)!.need ?? 0) - (dealCompute(ending) - dealGave(ending))));
        centres.quarters++;
        if (spare > 0) centres.idle++;
        centres.spare += spare;
        centres.gives += machineCompute(ending);
      }
      if (t.g.outcome && t.g.outcome !== "finished") year.lost++;
    }
    // None of the players sells one, so any it ever ordered are still there.
    if (t.g.centres.length) centres.built++;
    if (t.g.outcome === "bankrupt" && t.g.history.at(-1)!.paidOnArrival) centres.sunk++;
    const broken = t.g.contracts.flatMap((c) => c.broken ?? []);
    signing.signed += t.g.contracts.length;
    signing.broken += broken.length;
    if (broken.length) signing.games++;
    if (t.g.outcome !== "finished" && broken.some((quarter) => t.g.quarter - quarter <= 4)) signing.lost++;
    count[t.g.outcome]++;
    scores.push(finalScore(t.g));
    if (weaker) wrong.push(finalScore(t.g));
    if (t.g.outcome === "finished") {
      const late = t.g.history.filter((h) => h.quarter > C.quarters - 8);
      if (late.some((h) => h.turnedAway)) away.some++;
      if (late.every((h) => h.turnedAway)) away.always++;
    }
    if (t.family.text) {
      chose++;
      if (t.g.secret.profiles.text[t.family.text] === "scaler") right++;
    }
  }
  scores.sort((a, b) => a - b);
  /** Added up over the years in which there was anything to sign. */
  const inAll = (what: "offers" | "signed" | "sales" | "fees") => years.filter((y) => y.offers).reduce((sum, y) => sum + y[what], 0);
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
    turnsAway: count.finished ? { some: away.some / count.finished, always: away.always / count.finished } : null,
    centres: centres.built ? {
      built: centres.built / games, sunk: centres.sunk / games,
      idle: centres.quarters ? centres.idle / centres.quarters : null, spare: centres.gives ? centres.spare / centres.gives : null,
    } : null,
    signing: signing.signed ? {
      turnedDown: 1 - inAll("signed") / inAll("offers"), ofSales: inAll("fees") / inAll("sales"), broken: signing.broken / signing.signed, games: signing.games / games,
      penalty: middle(signing.penalties), lost: signing.games ? signing.lost / signing.games : null,
    } : null,
    medianIfWrong: middle(wrong),
    years: years.map((y, i) => ({
      year: yearOf(4 * i + 1),
      affords: y.playing ? y.affords / y.playing : 0,
      lost: y.lost / games,
      workAfterLaunch: y.quarters ? y.work / y.quarters : null,
      noWorkAfterLaunch: y.quarters ? y.noWork / y.quarters : null,
      onlySigning: y.quarters ? y.onlySigned / y.quarters : null,
      fromContracts: y.sales ? y.fees / y.sales : null,
      turnedDown: y.offers ? 1 - y.signed / y.offers : null,
      cash: middle(y.cash),
      run: middle(y.runs),
    })),
  };
}
