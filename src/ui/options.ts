/** What the player could do with what they have, which is told after a run that came to nothing. Facts only: which of them to choose is up to the player. */
import { CONFIG as C } from "../sim/config.ts";
import { arrivedCentres, arrivedClusters, blocked, centreResale, consultFee, FOCUS_COST, limited, machinesUnusable, maxRaise, poolLeft, promised, rentFor, resalePrice, roundClosed, sizeFor } from "../sim/game.ts";
import type { Game, Job } from "../sim/game.ts";
import { compute, money } from "./format.ts";

const SIZES = [30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1600, 2000, 2500, 3200, 4000, 5000, 6400, 8000, 10000, 13000, 16000, 20000, 25000, 32000];
/** Only data centres make room for these. */
const HUGE_SIZES = [40000, 50000, 64000, 80000, 100000];

/** The most that the pool and cash allow today. It's all of the pool to the last fraction, or a sliver would look like a machine to spare. A size that cash sets is in whole units. */
function biggestSize(g: Game, machines: boolean): number {
  const size = sizeFor(g, g.cash, machines);
  return size < poolLeft(g) ? Math.floor(size) : size;
}

/**
 * The sizes there are to choose from that the player can get and pay for today, with their machines' help or without.
 * Empty if there are none. Once compute is limited, the last is the most that what's left of it and their cash allow. While
 * anything is promised to big customers, the most that keeps every promise is one of them too.
 */
export function sizesFor(g: Game, job: Job, machines: boolean): number[] {
  const left = poolLeft(g);
  const keeps = promised(g) ? [Math.floor(left - promised(g))] : [];
  const sizes = limited(g) ? [...new Set([...SIZES, ...HUGE_SIZES, ...keeps, biggestSize(g, machines)])].filter((s) => s <= left).sort((a, b) => a - b) : SIZES;
  return sizes.filter((s) => s >= smallest(job) && rentFor(g, s, machines) <= g.cash);
}

const smallest = (job: Job) => (job === "test" ? C.testMinSize : C.trainMinSize);

/**
 * The size to start from: the biggest there is up to the one the player last chose. One that would take all their cash is
 * only for those who choose exactly that. With none they can pay for, it's the smallest there is.
 */
export function sizeNear(g: Game, job: Job, machines: boolean, wanted: number): number {
  const all = limited(g) && biggestSize(g, machines) < poolLeft(g) ? biggestSize(g, machines) : null;
  return sizesFor(g, job, machines).filter((s) => s === wanted || (s < wanted && s !== all)).at(-1) ?? smallest(job);
}

/** The most there is to choose on Raise, which goes in steps of $50k. */
export const biggestRaise = (g: Game) => Math.floor(maxRaise(g) / 50) * 50;

/** "a run, raising or a gig", leaving out whatever isn't there. */
const either = (options: (string | number | false)[]) => options.filter(Boolean).join(", ").replace(/, ([^,]*)$/, " or $1");

/** What selling every cluster that's here would bring, which has to wait for any that are busy. */
function sale(g: Game): string {
  if (blocked(g, { type: "sell" })) return "";
  const here = arrivedClusters(g);
  return `selling your ${here.length === 1 ? "cluster" : `${here.length} clusters`} for ${money(here.reduce((sum, c) => sum + resalePrice(g, c), 0))}`;
}

/** The same for data centres. */
function centreSale(g: Game): string {
  if (blocked(g, { type: "sellCentre" })) return "";
  const here = arrivedCentres(g);
  return `selling your ${here.length === 1 ? "data centre" : `${here.length} data centres`} for ${money(here.reduce((sum, c) => sum + centreResale(g, c), 0))}`;
}

/** What's open to the player after a run that was killed or lost, or finished no better than the models they had. Empty after any other. */
export function optionsAfterRun(g: Game): string {
  if (!g.lastRun || g.lastRun.adopted) return "";
  const machines = !machinesUnusable(g);
  const size = sizesFor(g, "train", machines).at(-1);
  const round = !roundClosed(g);
  // Both take the same focus, which a run seldom leaves.
  const ready = g.focus >= FOCUS_COST.train;
  const big = [!!size && `a run of up to ${compute(size)}${machines ? " using your machines" : ""}`, round && `raising up to ${money(biggestRaise(g))}`];
  const now = [
    ...(ready ? big : []),
    !blocked(g, { type: "test", family: "Attention", size: C.testMinSize, machines }) && "an experiment",
    !blocked(g, { type: "consult" }) && `a ${money(consultFee(g))} gig`,
    sale(g),
    centreSale(g),
  ];
  const missing = size ? (round ? "" : "You can't raise at the moment.") : `You can't afford even the smallest run${round ? "" : ", or raise at the moment"}.`;
  return [
    either(now) ? `Open now: ${either(now)}.` : "You have no focus left this quarter.",
    // In the last quarter there's no later one to do any of it in.
    ...(g.quarter === C.quarters ? [] : [!ready && either(big) && `With ${FOCUS_COST.train} focus: ${either(big)}.`, missing]),
  ].filter(Boolean).join(" ");
}
