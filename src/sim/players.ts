/**
 * Scripted players for balance checks. They see only what a human sees; the exception is
 * the oracle, which is told the scaling family and marks the ceiling on good play.
 */
import { CODING, CONFIG as C, FAMILIES, MARKETS, NEEDS, PRODUCT_IDS, PRODUCTS } from "./config.ts";
import type { Family, Market, TechniqueId } from "./config.ts";
import { apply, bestModel, blocked, burn, finalScore, frontierAt, isFinished, maxRaise, missingFor, newGame, offeredTechniques, onSale, spareEngineers, updateAdds } from "./game.ts";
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
  return f.value + f.margin < frontierAt(g.quarter) ? { type: "kill" } : rollBack(g, run);
};

type Pick = (t: Table) => Family;

/** Launches the product in a market that any model can run. */
const launchIn = (market: Market): Action => ({ type: "launch", product: PRODUCT_IDS.find((id) => PRODUCTS[id].market === market && !NEEDS[id])! });

const bestBy = (score: (f: Family) => number) =>
  FAMILIES.reduce((a, b) => (score(b) > score(a) ? b : a));

const readings = (g: Game, f: Family) =>
  g.evidence.filter((e) => e.family === f).sort((a, b) => a.effective - b.effective);

const byCheapest: Pick = (t) => bestBy((f) => readings(t.g, f)[0]!.reading);

const bySlope: Pick = (t) =>
  bestBy((f) => {
    const all = readings(t.g, f);
    const [small, large] = [all[0]!, all.at(-1)!];
    const slope = (large.reading - small.reading) / Math.log2(large.effective / small.effective);
    return large.reading + slope * Math.log2(1000 / large.effective);
  });

/** Chooses the next technique to work on, or null to leave research alone. */
type Study = (t: Table) => TechniqueId | null;

/** Finishes one technique before starting the next, in the order they're listed. */
const inOrder: Study = (t) => offeredTechniques().find((id) => !isFinished(t.g, id)) ?? null;

/** Finishes what the coding products need before anything else. */
const toolsFirst: Study = (t) => (isFinished(t.g, "tools") ? inOrder(t) : "tools");

interface Habits {
  bothMarkets?: boolean;
  /** Launches coding products, after its first product, as soon as a model can run them. */
  coding?: boolean;
  study?: Study;
  /** Updates its model with what it learns, rather than training a new one for it. */
  updates?: boolean;
}

/** Tests each family at the given sizes, then raises, trains, ships and keeps retraining. */
function lab(sizes: number[], pick: Pick, { bothMarkets = false, coding = false, study = () => null, updates = false }: Habits = {}) {
  return (t: Table) => {
    if (sizes.length && t.g.quarter <= FAMILIES.length) {
      for (const budget of sizes) t.try({ type: "test", family: FAMILIES[t.g.quarter - 1]!, budget });
      t.try({ type: "consult" });
      return;
    }
    t.family ??= pick(t);
    if (!t.g.raised) {
      t.try({ type: "raise", amount: Math.min(2000, maxRaise(t.g)) });
      t.try({ type: "consult" });
      return;
    }
    const budget = Math.min(1600, Math.floor(t.g.cash - burn(t.g) * 3));
    const model = bestModel(t.g);
    const behind = !model || model.score < frontierAt(t.g.quarter) + 3;
    const learned = !!model && updateAdds(t.g).length > 0;
    if ((behind || (learned && !updates)) && budget >= C.trainMinBudget && t.g.quarter - t.lastTrained >= 3) {
      if (t.try({ type: "train", family: t.family, budget })) t.lastTrained = t.g.quarter;
    }
    if (t.g.models.length && !t.g.products.length) {
      if (!t.g.scouting.length) t.try({ type: "scout" });
      t.try(launchIn(t.g.scouting[0]?.market ?? t.rng.pick(MARKETS)));
    }
    if (bothMarkets && t.g.products.length) for (const market of MARKETS) t.try(launchIn(market));
    if (updates && t.g.cash > burn(t.g) * 3) t.try({ type: "update" });
    const ready = coding && t.g.products.length ? CODING.filter((id) => onSale(t.g, id) || !missingFor(t.g, id)) : [];
    for (const product of ready) t.try({ type: "launch", product });
    // A product waiting for an engineer is worth hiring for sooner than extra revenue is.
    const waiting = ready.some((id) => !onSale(t.g, id)) && spareEngineers(t.g) + t.g.arriving.engineer < 1;
    if (waiting && t.g.cash > burn(t.g) * 3) t.try({ type: "hire", role: "engineer" });
    const technique = study(t);
    if (technique && t.g.cash > burn(t.g) * 3) t.try({ type: "research", technique });
    // Two to spare earn the full revenue boost.
    const engineers = (bothMarkets ? MARKETS.length : 1) + ready.length + 2;
    if (t.g.cash > burn(t.g) * 6 && t.g.engineers + t.g.arriving.engineer < engineers) t.try({ type: "hire", role: "engineer" });
    if (t.g.cash < burn(t.g) * 5) t.try({ type: "consult" });
  };
}

const TWO_SIZES = [30, 120];

export const PLAYERS: Player[] = [
  { name: "Only consults", quarter: (t) => { t.try({ type: "consult" }); t.try({ type: "consult" }); } },
  { name: "Trusts cheap experiments", quarter: lab([50], byCheapest) },
  {
    name: "All in, no reserve",
    quarter: (t) => {
      t.family ??= t.rng.pick(FAMILIES);
      if (t.g.quarter === 1) t.try({ type: "train", family: t.family, budget: 800 });
      else if (!t.g.products.length) {
        t.try(launchIn(t.rng.pick(MARKETS)));
        t.try({ type: "raise", amount: Math.min(2000, maxRaise(t.g)) });
      } else if (t.g.cash > 900 && bestModel(t.g)!.score < frontierAt(t.g.quarter) + 3) {
        t.try({ type: "train", family: t.family, budget: Math.floor(t.g.cash - 200) });
      }
    },
  },
  { name: "Always picks Attention", quarter: lab([], () => "Attention") },
  { name: "Experiments at two sizes", quarter: lab(TWO_SIZES, bySlope) },
  { name: "  … and pushes through spikes", quarter: lab(TWO_SIZES, bySlope), onRun: pushOn },
  { name: "  … and kills poor runs", quarter: lab(TWO_SIZES, bySlope), onRun: killBad },
  { name: "  … and sells in both markets", quarter: lab(TWO_SIZES, bySlope, { bothMarkets: true }) },
  { name: "  … and researches and retrains", quarter: lab(TWO_SIZES, bySlope, { study: inOrder }) },
  { name: "  … and researches and updates", quarter: lab(TWO_SIZES, bySlope, { study: inOrder, updates: true }) },
  { name: "  … and launches coding products", quarter: lab(TWO_SIZES, bySlope, { coding: true, study: toolsFirst, updates: true }) },
  { name: "Knows the answer", quarter: lab([], (t) => FAMILIES.find((f) => t.g.secret.profiles[f] === "scaler")!) },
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
  /** The share of those quarters in which the player used no focus. */
  idleAfterLaunch: number | null;
}

export function summarise(player: Player, games: number): Summary {
  const scores: number[] = [];
  const count = { bankrupt: 0, ousted: 0, finished: 0 };
  let chose = 0;
  let right = 0;
  const launched = { quarters: 0, focus: 0, idle: 0 };
  for (let seed = 0; seed < games; seed++) {
    const t = new Table(seed, player.onRun ?? rollBack);
    while (!t.g.outcome) {
      const start = t.g;
      player.quarter(t);
      if (selling(start)) {
        launched.quarters++;
        const spent = start.focus - t.g.focus;
        launched.focus += spent;
        // Free actions, such as retiring a product, don't count as doing something.
        if (!spent) launched.idle++;
      }
      t.try({ type: "endQuarter" });
    }
    count[t.g.outcome]++;
    scores.push(finalScore(t.g));
    if (t.family) {
      chose++;
      if (t.g.secret.profiles[t.family] === "scaler") right++;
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
    idleAfterLaunch: launched.quarters ? launched.idle / launched.quarters : null,
  };
}
