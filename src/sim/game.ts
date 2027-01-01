/**
 * The rules. `apply(state, action)` returns a new state and touches nothing else, so a
 * seed plus a list of actions always replays to the same game.
 *
 * `state.secret` holds what the player must not see until the game is over.
 */
import { CONFIG as C, EARLY_TECHNIQUE_IDS, FAMILIES, MARKETS, MODALITIES, MODALITY_IDS, NEEDS, PRODUCT_IDS, PRODUCTS, PROFILES, STRENGTHS, TECHNIQUE_IDS, TECHNIQUES } from "./config.ts";
import type { ChipDesign, EarlyTechniqueId, Family, Market, Modality, ModalitySettings, ProductId, ProductSettings, Profile, Strength, TechniqueId, TechniqueSettings } from "./config.ts";
import { CUSTOMERS } from "./customers.ts";
import { Rng } from "./rng.ts";
import { adoptionHeadline, AGENTS_ARRIVE, headlineFor, limitHeadline, openingHeadline, SHARED_OPENS, SHORTAGE_ENDS, SHORTAGE_STARTS } from "./headlines.ts";
import { compute, either, inWords, modelOf, money, quarterName } from "./words.ts";

export type Role = "researcher" | "engineer";

/** Machines of the player's own, bought together. They arrive the quarter after. */
export interface Cluster {
  /** The quarter it was bought. */
  bought: number;
}

/** Compute from a cloud giant, paid for with a share of the company. It can't be sold or ended early. */
export interface Deal {
  /** The quarter it was signed. Its compute starts the quarter after. */
  signed: number;
  /** The last quarter in which it went into a run or an experiment, or null if it never has, and what they left of it for customers then. */
  used: number | null;
  left: number;
}

/** A data centre. It arrives a year after it's ordered, and until then gives nothing and costs nothing to run. */
export interface Centre {
  /** The compute it gives in its first quarter. */
  size: number;
  /** The quarter it was ordered. For one that came with a rival, a year before it became yours, as if you'd built it. */
  ordered: number;
  /** Whether it came with a rival. */
  theirs?: true;
}

/** Chips of your own that you've paid to have designed. */
export interface Chips {
  design: ChipDesign;
  /** The quarter they were ordered. */
  ordered: number;
  /** Whether they work, once that's known: when they're ready, or from the start if there was never any doubt. */
  works?: boolean;
}

/** What a big customer asks for and pays. */
export interface Offer {
  customer: string;
  /** The compute it wants each quarter, and what it pays each quarter for that. */
  size: number;
  fee: number;
  /** The least your best text model may score. It's checked only when you sign. */
  score: number;
  /** How many quarters it lasts, starting with the one it's signed in. */
  quarters: number;
}

/** An offer that was signed. */
export interface Contract extends Offer {
  signed: number;
  /** The quarter it was broken in. Missing if it never was. */
  broken?: number;
}

/** An offer as it's dealt, before anyone knows how much can be rented by then or how big the company will be. */
interface Dealt {
  customer: string;
  /** The compute it wants, as a share of what can be rented, and what it pays for each unit. */
  share: number;
  price: number;
  /** The score it wants, next to the best rival's. */
  gap: number;
  quarters: number;
}

export type Outcome = "finished" | "bankrupt" | "ousted";

export interface Evidence {
  /** An "unfinished" run was killed or lost. Its reading is its last forecast, so it includes the luck of the run just as a "run" does. */
  kind: "test" | "run" | "unfinished";
  modality: Modality;
  family: Family;
  /** Size after researcher and rollback effects: what the reading actually reflects. */
  effective: number;
  /** The compute it was given. */
  size: number;
  /** How much of that your own machines did, and how much the cloud deal. Each is missing if it did none. */
  byMachines?: number;
  byDeal?: number;
  /** The rent paid for the rest, even if a killed run got some of it back. */
  cost: number;
  reading: number;
  margin: number;
  quarter: number;
}

export interface Model {
  modality: Modality;
  family: Family;
  /** The benchmark score. True capability is in `secret.capabilities`. */
  score: number;
  margin: number;
  quarter: number;
  /** The techniques built into it. */
  techniques: TechniqueId[];
}

/** Work on a technique. It stays on the books, paused or finished, once it has begun. */
export interface Project {
  technique: TechniqueId;
  steps: number;
  /** Readings of its strength, oldest first. */
  readings: { value: number; margin: number; quarter: number }[];
  /** The last quarter it moved forward. */
  worked: number;
}

export type Effort = "normal" | "high";

export interface Product {
  id: ProductId;
  /** The quarter it launched. */
  since: number;
  /** How hard it thinks. High is only possible with the reasoning technique in its model. */
  effort: Effort;
}

export interface TrainingRun {
  modality: Modality;
  family: Family;
  /** The compute booked for it, how much of that your own machines and the cloud deal did if any, and the rent paid for the rest at that quarter's price. */
  size: number;
  byMachines?: number;
  byDeal?: number;
  rent: number;
  /** What that size came to when it began, before any rollback. Nothing learned since makes a difference to it. */
  effective: number;
  /** The techniques finished when it began, which are the ones the model will have. */
  techniques: TechniqueId[];
  /** Quarters of the run finished so far, 1 to 3. The run pauses after each. */
  stage: number;
  forecasts: { value: number; margin: number }[];
  spike: boolean;
  /** What has happened at each stage, for drawing the loss curve. */
  rolledBackAt: number | null;
  pushedOnAt: number | null;
}

export interface RunResult {
  kind: "finished" | "killed" | "lost";
  run: TrainingRun;
  score: number | null;
  refund: number;
  /** False when a finished model neither scored best nor suits any product better than those already held. */
  adopted: boolean;
}

/** What big customers' contracts come to in a quarter: the fees, what the compute for them would all cost to rent, and what breaking any costs. */
export interface ContractMoney {
  fees: number;
  cost: number;
  penalties: number;
}

export interface QuarterRecord {
  quarter: number;
  revenue: number;
  /** What each product on sale brought in. Adds up to `revenue`. */
  sales: Partial<Record<ProductId, number>>;
  /** What each would have brought in with compute for everyone, and the share of customers turned away. Neither is there if nobody was. */
  wanted?: Partial<Record<ProductId, number>>;
  turnedAway?: number;
  /** What your machines saved on serving customers, and what the cloud deal did. The second isn't there if it did nothing. */
  saved: number;
  savedByDeal?: number;
  /** The cash your machines brought in, before their upkeep: see `machinesBrought`. Missing if there were none. */
  brought?: number;
  /** The sales, and the big customers' fees, that would have been lost without your machines, as there'd have been too little compute. Each is missing if none would. */
  keptSales?: number;
  keptFees?: number;
  /** The compute its customers needed, turned away or not, and how much a dollar of serving cost took, for a product with the usual appetite. Neither is there if nobody wanted anything. */
  need?: number;
  usage?: number;
  /** The second payments made on data centres as it ended. Missing if there were none. */
  paidOnArrival?: number;
  /**
   * What big customers' contracts came to, none of which is in `revenue`. What your own compute spared of the rent on them is in
   * `saved` and `savedByDeal`. Missing if none was running.
   */
  contracts?: ContractMoney;
  cash: number;
}

export interface Game {
  seed: number;
  rng: number;
  quarter: number;
  cash: number;
  stake: number;
  focus: number;
  gigs: number;
  researchers: number;
  engineers: number;
  arriving: Record<Role, number>;
  /** Every cluster you have paid for, oldest first, including any still on its way. */
  clusters: Cluster[];
  /** Every data centre you have ordered and not sold, oldest first, including any still on its way. */
  centres: Centre[];
  /**
   * What all your machines have cost so far, to buy, build and run, and what they've brought in: see `machinesBrought`, and what any
   * sold for. It counts those that have gone. Missing if there have never been any.
   */
  machineBooks?: { cost: number; brought: number };
  /** The quarter in which each stage of your headquarters was paid for, in the order they're built. Missing until there's one. */
  headquarters?: number[];
  /** What the books of the rival for sale said its customers would add, and when you looked. Missing until you have. */
  books?: { adds: number; margin: number; quarter: number };
  /** The rival you bought: when, and what its customers added when they came over, which is missing until they have. */
  buyout?: { bought: number; adds?: number };
  /** Every design you've paid for, oldest first. Only the last can be unfinished, or work. Missing until there's one. */
  chips?: Chips[];
  /** The last quarter your machines worked on a run or an experiment, or null if they never have. `machinesWorked` says whether that's now. */
  machinesUsed: number | null;
  /** The compute they had left after it, which still served customers. It means nothing once that quarter is over: `freeCompute` says what they have now. */
  machinesLeft: number;
  /** The compute that runs and experiments have rented this quarter. */
  rented: number;
  /** The cloud deal, once it's signed. It stays here when it's over, as there's only ever one. */
  deal: Deal | null;
  /** Every contract signed with a big customer, oldest first, including any that's over or was broken. */
  contracts: Contract[];
  evidence: Evidence[];
  /** Every model you have finished, oldest first, including any that scored worse than the last. */
  models: Model[];
  projects: Project[];
  /** The techniques rivals are known to have, oldest first. */
  rivalTechniques: TechniqueId[];
  /** What is on sale now. */
  products: Product[];
  /** What products sold in the quarter that has just ended. What contracts paid is apart, as investors ignore it: see `boardSales`. */
  revenue: number;
  scouting: { market: Market; quarter: number }[];
  /** The markets that have taken off, once the player has sold in them and so seen it, oldest first. */
  tookOff: Market[];
  /** Every round you have raised, oldest first. */
  rounds: { amount: number; quarter: number }[];
  board: { target: number; due: number; confidence: number } | null;
  run: TrainingRun | null;
  lastRun: RunResult | null;
  headlines: { quarter: number; text: string }[];
  history: QuarterRecord[];
  outcome: Outcome | null;
  secret: {
    /** How each architecture scales, which is a separate truth for each modality. */
    profiles: Record<Modality, Record<Family, Profile>>;
    /** The market that takes off first, and when. */
    hotMarket: Market;
    takeoff: number;
    /** When the other one does. */
    secondTakeoff: number;
    strengths: Record<TechniqueId, Strength>;
    /** The quarter in which rivals adopt each technique. */
    adoptions: Record<EarlyTechniqueId, number>;
    /** The quarter in which compute runs short. */
    shortage: number;
    /** How much more compute the same sales take each quarter from Q1 2023 on. Only the end of a quarter may use it. */
    usageRate: number;
    /** What big customers will offer, a quarter at a time from Q1 2023. Only this quarter's may be shown. */
    offers: Dealt[];
    /** When the struggling rival comes up for sale, what its customers would add to your sales, and what its books say they would. */
    seller: { quarter: number; adds: number; books: number };
    /** How lucky each design you could order will be, 0 to 1, in turn. One works if this is less than its chance. */
    chips: number[];
    /** What each of `models` can really do, in the same order. */
    capabilities: number[];
    run: { final: number; variation: number; spikeAt: number | null } | null;
  };
}

/** What compute is booked for: an experiment or a run. */
export type Job = "test" | "train";

/** An experiment or a run is chosen by its size. Lists of actions from before size and price were separate call that a budget. */
type Sized = { size: number } | { budget: number };

export const sizeOf = (a: Sized) => ("size" in a ? a.size : a.budget);

export type Action =
  // Without a modality these mean text, so lists of actions from before there were others still replay.
  // Without `machines` they rent everything, for the same reason. With it, your own machines do all they can first.
  | ({ type: Job; modality?: Modality; family: Family; machines?: boolean } & Sized)
  | { type: "research"; technique: TechniqueId }
  | { type: "update" }
  | { type: "continue" }
  | { type: "kill" }
  | { type: "rollBack" }
  | { type: "pushOn" }
  | { type: "launch"; product: ProductId }
  | { type: "retire"; product: ProductId }
  | { type: "setEffort"; product: ProductId; effort: Effort }
  | { type: "scout" }
  | { type: "consult" }
  | { type: "hire"; role: Role }
  | { type: "buy" }
  // The oldest cluster that has arrived goes first.
  | { type: "sell" }
  | { type: "deal" }
  // There's only ever one offer, so it goes without saying which.
  | { type: "sign" }
  | { type: "build"; size: number }
  // The oldest data centre that has arrived goes first, too.
  | { type: "sellCentre" }
  | { type: "raise"; amount: number }
  // The next stage of it, as there's only one order to build them in.
  | { type: "headquarters" }
  // Looks through the books of the rival that's for sale, and buys it.
  | { type: "inspect" }
  | { type: "acquire" }
  | { type: "chips"; design: ChipDesign }
  | { type: "endQuarter" };

export const FOCUS_COST = {
  test: 1, train: 2, research: 1, update: 1, launch: 1, scout: 1, consult: 1, hire: 1, buy: 1, build: 2, deal: 2, sign: 1, headquarters: 1, inspect: 1, acquire: 2, chips: 2, raise: 2,
} as const;

const nothingToResearch = (g: Game) => openTechniques(g).every((t) => isFinished(g, t));

/**
 * Whether an action has had its day. Experiments stay legal after a launch; the others are over.
 * A modality that has opened brings experiments back, until you sell something in it too.
 */
export const pastItsUse = (g: Game, type: keyof typeof FOCUS_COST) =>
  (type === "test" && openModalities(g).every((m) => g.products.some((p) => modalityOf(p.id) === m))) || (type === "raise" && g.rounds.length >= C.rounds) || (type === "scout" && !!nothingToScout(g)) ||
  (type === "research" && nothingToResearch(g)) || (type === "update" && nothingToResearch(g) && g.models.length > 0 && !updateAdds(g).length);

export const FORECAST_STAGES = C.forecastMargins.length;

/** What killing a run would return now. The computers were booked up front, so it's only part of what's unspent. */
export const killRefund = (run: TrainingRun) => run.rent * (1 - run.stage / (FORECAST_STAGES + 1)) * C.killReturns;

// --- Derived values -------------------------------------------------------------------

/** Kept apart from the game's main dice, so that adding techniques left old seeds as they were. */
function dealStrengths(seed: number): Record<TechniqueId, Strength> {
  const deck = (Object.keys(STRENGTHS) as Strength[]).flatMap((s) => Array<Strength>(STRENGTHS[s].count).fill(s));
  const dealt = new Rng(seed ^ 0x7ec4a1d5).shuffle(deck);
  // One that comes later is as likely to be any of the three, whatever the others are.
  const shared = new Rng(seed ^ 0x51ab7e0d).pick(Object.keys(STRENGTHS) as Strength[]);
  return { ...Object.fromEntries(EARLY_TECHNIQUE_IDS.map((t, i) => [t, dealt[i]!])), shared } as Record<TechniqueId, Strength>;
}

/** Kept apart from the other dice for the same reason. */
function dateAdoptions(seed: number): Record<EarlyTechniqueId, number> {
  const rng = new Rng(seed ^ 0x3c6ef372);
  return Object.fromEntries(EARLY_TECHNIQUE_IDS.map((t) => [t, rng.int(C.adoptionEarliest, C.adoptionLatest)])) as Record<EarlyTechniqueId, number>;
}

/** A number for each modality's own dice. Text's profiles come from the main dice, as they always have. */
const PROFILE_DICE: Record<Exclude<Modality, "text">, number> = { image: 0x5be0cd19, audio: 0x510e527f, video: 0x9b05688c };

const dealProfiles = (rng: Rng) => {
  const roles = rng.shuffle(Object.keys(PROFILES) as Profile[]);
  return Object.fromEntries(FAMILIES.map((f, i) => [f, roles[i]!])) as Record<Family, Profile>;
};

/** Kept apart as well, so that a second takeoff left the first where it was. */
const dateSecondTakeoff = (seed: number) => new Rng(seed ^ 0x1f83d9ab).int(C.secondTakeoffEarliest, C.secondTakeoffLatest);

/** And once more, so that a shortage left everything else where it was. */
const dateShortage = (seed: number) => new Rng(seed ^ 0x2f3a9c61).int(C.shortageEarliest, C.shortageLatest);

/** The same again for how fast usage grows. */
const dealUsageRate = (seed: number) => new Rng(seed ^ 0x6a09e667).pick(C.usageRates);

/** And for what big customers will offer. It's all dealt at the start, so nothing the player does can change what comes, and there's one for every customer, however long the game is. */
function dealOffers(seed: number): Dealt[] {
  const rng = new Rng(seed ^ 0x3b1f5a27);
  const between = ([low, high]: number[]) => low! + rng.next() * (high! - low!);
  return rng.shuffle(Object.keys(CUSTOMERS)).map((customer) => (
    { customer, share: between(C.offerSize), price: between(C.offerPrice), gap: between(C.offerScore), quarters: rng.int(C.offerQuarters[0]!, C.offerQuarters[1]!) }));
}

/** And for the rival that comes up for sale. What its books say is dealt with it, so looking changes nothing else. */
function dealSeller(seed: number): Game["secret"]["seller"] {
  const rng = new Rng(seed ^ 0x4cf5ad43), [least, most] = C.sellerAdds as [number, number];
  const quarter = rng.int(C.sellerEarliest, C.sellerLatest), adds = least + rng.next() * (most - least);
  return { quarter, adds, books: Math.max(0, adds + rng.normal(C.booksMargin)) };
}

/** And for how any chips turn out: more than there's time to design, whatever the length of the game, so that it makes no difference to what's dealt. */
function dealChips(seed: number): number[] {
  const rng = new Rng(seed ^ 0x2b7e1516);
  return [rng.next(), rng.next(), rng.next()];
}

export function newGame(seed: number): Game {
  const rng = new Rng(seed);
  const text = dealProfiles(rng);
  const dealt = (m: keyof typeof PROFILE_DICE) => dealProfiles(new Rng(seed ^ PROFILE_DICE[m]));
  const hotMarket = rng.pick(MARKETS);
  const takeoff = rng.int(C.takeoffEarliest, C.takeoffLatest);
  return {
    seed,
    headlines: [{ quarter: 1, text: headlineFor(1, rng) }],
    rng: rng.state,
    quarter: 1,
    cash: C.startCash,
    stake: 1,
    focus: C.focus,
    gigs: 0,
    researchers: C.startResearchers,
    engineers: C.startEngineers,
    arriving: { researcher: 0, engineer: 0 },
    clusters: [],
    centres: [],
    machinesUsed: null,
    machinesLeft: 0,
    rented: 0,
    deal: null,
    contracts: [],
    evidence: [],
    models: [],
    projects: [],
    rivalTechniques: [],
    products: [],
    revenue: 0,
    scouting: [],
    tookOff: [],
    rounds: [],
    board: null,
    run: null,
    lastRun: null,
    history: [],
    outcome: null,
    secret: {
      profiles: { text, image: dealt("image"), audio: dealt("audio"), video: dealt("video") }, hotMarket, takeoff, secondTakeoff: dateSecondTakeoff(seed),
      strengths: dealStrengths(seed), adoptions: dateAdoptions(seed), shortage: dateShortage(seed), usageRate: dealUsageRate(seed), offers: dealOffers(seed), seller: dealSeller(seed), chips: dealChips(seed), capabilities: [], run: null,
    },
  };
}

const settingsOf = (modality: Modality): ModalitySettings => MODALITIES[modality];
const settingsFor = (id: ProductId): ProductSettings => PRODUCTS[id];

/** The modalities you can work on by now. */
export const openModalities = (g: Game) => MODALITY_IDS.filter((m) => settingsOf(m).opens <= g.quarter);

/** The products that anyone can sell by now, given a model for them. */
export const openProducts = (g: Game) =>
  openModalities(g).flatMap((m) => settingsOf(m).products).filter((id) => (settingsFor(id).opens ?? 1) <= g.quarter);

/** Why a modality can't be worked on yet, or null if it can. */
const notOpen = (g: Game, modality: Modality) =>
  openModalities(g).includes(modality) ? null : `Nobody can make ${modality} models yet.`;

/** The best rival's capability in a modality, before any techniques. */
export function frontierAt(quarter: number, modality: Modality = "text"): number {
  const { opens, frontierStart, frontierGrowth } = MODALITIES[modality];
  return frontierStart + frontierGrowth * (quarter - opens);
}

/** The clusters that have arrived. Any others neither cost nor do anything yet. */
export const arrivedClusters = (g: Game) => g.clusters.filter((c) => c.bought < g.quarter);

/** The quarter that chips are ready in, whether or not they work. */
export const chipsReady = (c: Chips) => c.ordered + C.chipsDelay;

/** The chips in your machines now, if you have any that work. */
export const chipsIn = (g: Game): Chips | undefined => g.chips?.find((c) => c.works && chipsReady(c) <= g.quarter);

/** The chips being designed now, if there are any. */
export const chipsComing = (g: Game): Chips | undefined => g.chips?.find((c) => chipsReady(c) > g.quarter);

/** How many times the usual compute every machine you own gives for having your own chips in it. */
export const chipsTimes = (g: Game) => { const c = chipsIn(g); return 1 + (c ? C.chipDesigns[c.design].boost : 0); };

/** The share of its first compute that anything still gives if it arrived in some quarter. */
const agedSince = (g: Game, arrived: number) => (1 - C.clusterAgeing) ** Math.max(0, g.quarter - arrived);

/** The same for a cluster. One on its way counts as it will be when it arrives. */
const ageing = (g: Game, c: Cluster) => agedSince(g, c.bought + 1);

/** The quarter a data centre arrives. */
export const arrivalOf = (c: Centre) => c.ordered + C.centreDelay;

export const arrivedCentres = (g: Game) => g.centres.filter((c) => arrivalOf(c) <= g.quarter);

/** The data centres you've ordered that are still being built. */
export const comingCentres = (g: Game) => g.centres.filter((c) => arrivalOf(c) > g.quarter);

/** The compute a data centre gives this quarter, once it's here. */
export const centreGives = (g: Game, c: Centre) => c.size * agedSince(g, arrivalOf(c)) * chipsTimes(g);

/** The compute one gives in its first quarter, going by what's known of any chips by then. */
export const centreWillGive = (g: Game, c: Centre) => centreGives({ ...g, quarter: arrivalOf(c) }, c);

/** The compute a cluster gives this quarter, once it's here. */
const clusterGives = (g: Game, c: Cluster) => C.clusterCompute * ageing(g, c) * chipsTimes(g);

export const centrePrice = (size: number) => size * C.centrePrice;

/** Half of that is paid when it's ordered, and the same again when it arrives. */
export const halfPrice = (size: number) => centrePrice(size) / 2;

type MachineKind = "cluster" | "centre";

/** The compute your clusters give this quarter between them. */
export const clusterCompute = (g: Game) => arrivedClusters(g).reduce((sum, c) => sum + clusterGives(g, c), 0);

/** What one bought now would give in its first quarter. */
export const newClusterGives = (g: Game) => clusterGives({ ...g, quarter: g.quarter + 1 }, { bought: g.quarter });

/** What each of your machines gives this quarter, clusters and then data centres, oldest first. Jobs use them up in that order. */
const machinesHere = (g: Game): { kind: MachineKind; gives: number }[] => [
  ...arrivedClusters(g).map((c) => ({ kind: "cluster" as const, gives: clusterGives(g, c) })),
  ...arrivedCentres(g).map((c) => ({ kind: "centre" as const, gives: centreGives(g, c) })),
];

/** The compute all your machines give this quarter, in clusters and in data centres. */
export const machineCompute = (g: Game) => machinesHere(g).reduce((sum, m) => sum + m.gives, 0);

/** What a cluster sells for now, or on arrival if it's still on its way. It falls with its compute, and a shortage makes no difference. */
export const resalePrice = (g: Game, c: Cluster) => C.clusterPrice * C.resaleShare * ageing(g, c);

/** The cluster that would be sold next: the oldest that has arrived. */
export const nextToSell = (g: Game): Cluster | undefined => arrivedClusters(g)[0];

/** The same two for data centres. */
export const centreResale = (g: Game, c: Centre) => centrePrice(c.size) * C.resaleShare * agedSince(g, arrivalOf(c));
export const nextCentreToSell = (g: Game): Centre | undefined => arrivedCentres(g)[0];

/** What everything you own would sell for, counting any cluster still on its way at what it will fetch on arrival. A data centre isn't yours to sell until it's here. */
export const machinesWorth = (g: Game) =>
  g.clusters.reduce((sum, c) => sum + resalePrice(g, c), 0) + arrivedCentres(g).reduce((sum, c) => sum + centreResale(g, c), 0);

/** Whether your machines have worked on a run or an experiment this quarter, even if only a little. */
export const machinesWorked = (g: Game) => g.machinesUsed === g.quarter;

/** The compute your machines still have to give this quarter. Whatever no run or experiment takes serves customers. */
export const freeCompute = (g: Game) => (machinesWorked(g) ? g.machinesLeft : machineCompute(g));

/** Whether runs and experiments have taken all your machines had, so that they can do nothing else until the next quarter. */
export const machinesBusy = (g: Game) => machinesWorked(g) && !freeCompute(g);

/** The compute that runs and experiments have taken from your machines this quarter. */
export const machinesGave = (g: Game) => machineCompute(g) - freeCompute(g);

/**
 * How many of your clusters or data centres the latest of that compute came from, or all of it unless told otherwise.
 * Jobs use up one at a time, and any that's only partly used counts.
 */
function atWork(g: Game, kind: MachineKind, compute = machinesGave(g)): number {
  const to = machinesGave(g);
  let end = 0;
  return machinesHere(g).filter((m) => {
    const start = end;
    end += m.gives;
    return m.kind === kind && start < to && end > to - compute;
  }).length;
}

export const clustersAtWork = (g: Game, compute?: number) => atWork(g, "cluster", compute);
export const centresAtWork = (g: Game, compute?: number) => atWork(g, "centre", compute);

/** What a data centre of this size costs to run each quarter, whether or not it's used and however old it is. */
export const centreUpkeep = (size: number) => size * C.centreUpkeep;

/** The last quarter in which the cloud deal gives any compute, if the game goes on that long. */
const lastOfDeal = (deal: Deal) => deal.signed + C.dealQuarters;

/** The compute the cloud deal gives this quarter. It starts the quarter after it's signed. */
export const dealCompute = (g: Game) => (g.deal && g.quarter > g.deal.signed && g.quarter <= lastOfDeal(g.deal) ? C.dealCompute : 0);

/** How much of that runs and experiments have taken. */
export const dealGave = (g: Game) => dealCompute(g) - dealLeft(g);

/** What it still has to give, which is whatever runs and experiments haven't taken. */
const dealLeft = (g: Game) => (g.deal?.used === g.quarter ? g.deal.left : dealCompute(g));

/**
 * How much of some compute comes without renting, from the cloud deal and from your own machines if they're to help. This is
 * the one place that puts them in order, for runs and customers alike. The deal goes first because it can't be sold: what your
 * machines do is then only what you'd lose without them, and any it leaves idle can still be sold.
 */
function unrented(g: Game, size: number, machines: boolean): { deal: number; own: number } {
  const deal = Math.min(size, dealLeft(g));
  return { deal, own: machines ? Math.min(size - deal, freeCompute(g)) : 0 };
}

/** The stages of your headquarters that have been paid for, and how many of those are open. */
export const stagesPaid = (g: Game) => C.headquarters.slice(0, g.headquarters?.length ?? 0);
export const stagesOpen = (g: Game) => g.headquarters?.filter((q) => q < g.quarter).length ?? 0;

/** The stage that would be paid for next, or undefined if they all have been. */
export const nextStage = (g: Game): (typeof C.headquarters)[number] | undefined => C.headquarters[stagesPaid(g).length];

/** What a headquarters has cost to build so far, and what it adds to the company's worth at the end. It can't be sold before that. */
export const headquartersCost = (g: Game) => stagesPaid(g).reduce((sum, { price }) => sum + price, 0);
export const headquartersWorth = (g: Game) => headquartersCost(g) * C.headquartersKeeps;

/** How much further every experiment and run goes for the people it attracts. */
export const headquartersBoost = (g: Game) => C.headquartersBoost * stagesOpen(g);

/** Whether a rival is for sale this quarter. Nothing before then may say that one will be. */
export const sellerWaiting = (g: Game) => !g.buyout && g.quarter >= g.secret.seller.quarter && g.quarter < g.secret.seller.quarter + C.sellerWaits;

/** The last quarter it can be bought in. It's only for showing while it's for sale. */
export const sellerUntil = (g: Game) => g.secret.seller.quarter + C.sellerWaits - 1;

/** The share that the customers of a rival you've bought add to what everything you sell could earn, which falls as they leave. Nothing until they've come over. */
export const boughtCustomers = (g: Game) =>
  (g.buyout?.adds === undefined ? 0 : g.buyout.adds * (1 - C.sellerLeaves) ** Math.max(0, g.quarter - g.buyout.bought - 1));

/** Your data centres and the one that comes with a rival bought in some quarter, oldest first. It's yours once that quarter ends, and has already been paid for. */
const withTheirs = (g: Game, bought: number): Centre[] =>
  [...g.centres, { size: C.sellerCentre, ordered: bought + 1 - C.centreDelay, theirs: true as const }].sort((a, b) => a.ordered - b.ordered);

/** Whether one has been bought this quarter, and so isn't yours yet. */
const closing = (g: Game) => g.buyout?.bought === g.quarter;

/** What your machines cost to run this quarter. */
export const upkeep = (g: Game) =>
  arrivedClusters(g).length * C.clusterUpkeep + arrivedCentres(g).reduce((sum, c) => sum + centreUpkeep(c.size), 0);

/** The second payments that fall due as this quarter ends, on data centres that arrive in the next. */
export const dueAtTheEnd = (g: Game) =>
  comingCentres(g).filter((c) => arrivalOf(c) === g.quarter + 1).reduce((sum, c) => sum + halfPrice(c.size), 0);

/** What a quarter costs before anything is sold: the team, the overhead, any machines and any headquarters. */
export const burn = (g: Game) =>
  g.researchers * C.researcherSalary + g.engineers * C.engineerSalary + C.overhead + upkeep(g) + stagesOpen(g) * C.headquartersUpkeep;

/** The share of revenue that serving customers takes for every product, before anything one adds of its own. */
export const baseServingCost = (g: Game): number =>
  isFinished(g, "serving") ? C.servingCostWith[g.secret.strengths.serving] : C.servingCost;

/** The share of a product's revenue that goes on serving its customers. */
export const servingCost = (g: Game, id: ProductId): number => baseServingCost(g) + (effortOf(g, id) === "high" ? C.highEffortCost : 0);

/** Whether there's only so much compute to go round yet. */
export const limited = (g: Game) => g.quarter >= C.usageFrom;

/** The most compute a company can rent in a quarter, for training and customers together. */
export const rentLimit = (quarter: number) => (quarter < C.usageFrom ? Infinity : C.rentLimit * (1 + C.rentLimitGrowth) ** (quarter - C.usageFrom));

/** What runs and experiments have left of that this quarter. */
export const rentLeft = (g: Game) => Math.max(0, rentLimit(g.quarter) - g.rented);

/** All the compute still to be had this quarter, rented, from the cloud deal or from your machines. What's left of it when the quarter ends serves customers. */
export const poolLeft = (g: Game) => rentLeft(g) + dealLeft(g) + freeCompute(g);

type Sales = Partial<Record<ProductId, number>>;

const total = (sales: Sales) => Object.values(sales).reduce((sum, sold) => sum + sold, 0);

/** What customers wanted last quarter, including any turned away. They come back once there's room, so this is what to expect of the next. The customers of a rival that has just been bought are counted too. */
function lastSales(g: Game): Sales {
  const last = g.history.at(-1), sales = last?.wanted ?? last?.sales ?? {};
  // A rival's customers come over once the quarter it was bought in has ended, so those sales were made without them.
  return last && g.buyout?.bought === last.quarter ? Object.fromEntries(Object.entries(sales).map(([id, sold]) => [id, sold * (1 + (g.buyout!.adds ?? 0))])) : sales;
}

/** Adds something up over the sales of the products still on sale. */
const overSales = (g: Game, sales: Sales, each: (sold: number, id: ProductId) => number) =>
  PRODUCT_IDS.filter((id) => onSale(g, id)).reduce((sum, id) => sum + each(sales[id] ?? 0, id), 0);

/** What it costs to serve the customers behind some sales, before your machines help. */
const servingBill = (g: Game, sales: Sales) => overSales(g, sales, (sold, id) => sold * servingCost(g, id));

/** The compute that a dollar of serving cost really takes this quarter, for a product with the usual appetite. Hidden until the quarter ends, so nothing on show may use it. */
const usageNow = (g: Game) => (1 + g.secret.usageRate) ** Math.max(0, g.quarter - C.usageFrom);

/** The same as the player last saw it, when a quarter in which they sold something ended. Everything shown before this one ends goes by it. */
export const usageSeen = (g: Game) => g.history.filter((h) => h.usage !== undefined).at(-1)?.usage ?? 1;

/** How many times the usual compute a product's customers take for the same sales. It makes no difference to the bill. */
export const appetite = (id: ProductId) => settingsFor(id).compute ?? 1;

/** The compute it takes to serve the customers behind some sales. */
export const needFor = (g: Game, sales = lastSales(g), usage = usageSeen(g)) =>
  overSales(g, sales, (sold, id) => sold * servingCost(g, id) * appetite(id)) * usage;

/** The share of the customers behind some sales that there's compute for, once contracts have been served. */
function servedShare(g: Game, sales = lastSales(g), usage = usageSeen(g)): number {
  const need = needFor(g, sales, usage), left = leftForOthers(g);
  return need > left ? left / need : 1;
}

/** The compute there is for customers without a contract, once those with one have been served. */
const leftForOthers = (g: Game) => poolLeft(keepPromises(g).then);

/** What would be left of that once they'd all been served too, going by last quarter's sales and usage. It's less than nothing if they can't be. */
export const toSpare = (g: Game) => leftForOthers(g) - needFor(g);

/** What it would mean to end the quarter with too little compute for everyone, going by last quarter's sales and usage. */
export interface Shortfall {
  /** The share of customers turned away, and the sales they'd have made. */
  share: number;
  sales: number;
  /** Whether what's left would miss the board's target, and whether that would be once too often. */
  missesTarget: boolean;
  ousts: boolean;
  /** What it would take off the company's final valuation, if this is the last quarter. */
  valuation: number;
}

/** What a run or an experiment of this size would do to customers without a contract, or what those there have been already will. It makes no difference whose machines do it. */
export function shortfall(g: Game, size = 0): Shortfall {
  const wants = overSales(g, lastSales(g), (sold) => sold);
  const after = size ? booked(g, size) : g;
  const share = 1 - servedShare(after);
  const sales = wants * share;
  const { broken, bring } = keepPromises(after);
  const missesTarget = (share > 0 || broken.length > 0) && !!g.board && g.quarter >= g.board.due && wants - sales + bring.fees < g.board.target;
  return { share, sales, missesTarget, ousts: missesTarget && g.board!.confidence === 1, valuation: g.quarter === C.quarters ? C.valuationPerRevenue * sales : 0 };
}

/** The share of all your customers that you've turned away since compute was limited, and the sales they'd have made. */
export function turnedAwayInAll(g: Game): { share: number; sales: number } {
  const since = g.history.filter((h) => h.quarter >= C.usageFrom);
  const wanted = since.reduce((sum, h) => sum + total(h.wanted ?? h.sales), 0);
  const sales = since.reduce((sum, h) => sum + (h.wanted ? total(h.wanted) - h.revenue : 0), 0);
  return { share: wanted ? sales / wanted : 0, sales };
}

/**
 * What your machines save on serving the customers behind some sales, or as many of them as there's compute for. They cover the same share of the bill as they
 * do of the compute it takes, whatever compute rents for, and any left over is lost. Contracts come first, and what machines do for those saves the rent on it. What runs and experiments have
 * taken this quarter can't be used here.
 */
export const savedOnServing = (g: Game, sales = lastSales(g), usage = usageSeen(g)): number => savings(g, sales, usage).own;

/** What the cloud deal saves on serving them, which comes before anything your machines do. */
export const savedByDeal = (g: Game, sales = lastSales(g), usage = usageSeen(g)): number => savings(g, sales, usage).deal;

function savings(g: Game, sales: Sales, usage: number): { deal: number; own: number } {
  const [bill, need] = [servingBill(g, sales), needFor(g, sales, usage)];
  const { then } = keepPromises(g), rent = computePrice(g);
  const { deal, own } = unrented(then, need, true);
  const worth = (compute: number) => (compute === need ? bill : compute * (bill / need));
  return { deal: worth(deal) + (dealLeft(g) - dealLeft(then)) * rent, own: worth(own) + (freeCompute(g) - freeCompute(then)) * rent };
}

/** The company in the quarter in which anything bought now arrives: nothing's been rented yet, and any promise that couldn't be kept even so is over. */
export function whenItArrives(g: Game): Game {
  const next = { ...g, rented: 0, quarter: g.quarter + 1 };
  return { ...next, contracts: keepPromises(next).kept };
}

/** What a cluster bought now would add to that in the quarter it arrives, if what's on sale sold as it did last quarter. */
export function anotherWouldSave(g: Game): number {
  const next = whenItArrives(g);
  return savedOnServing({ ...next, clusters: [...g.clusters, { bought: g.quarter }] }) - savedOnServing(next);
}

/** The sales it would add next quarter, by serving customers there'd be no compute for without it. */
export function anotherWouldServe(g: Game): number {
  const next = whenItArrives(g);
  return shortfall(next).sales - shortfall({ ...next, clusters: [...g.clusters, { bought: g.quarter }] }).sales;
}

/** What's left of some sales once the customers there's compute for have been served, by the cloud deal and your machines as far as they go. */
const afterServing = (g: Game, sales: Sales, usage = usageSeen(g)) =>
  overSales(g, sales, (sold, id) => sold * (1 - servingCost(g, id))) * servedShare(g, sales, usage) + savedByDeal(g, sales, usage) + savedOnServing(g, sales, usage);

/** The company as if it had none of its machines, and had to rent whatever they've done this quarter for runs and experiments. That can be past the limit, which then leaves nothing for customers. */
const withoutMachines = (g: Game): Game =>
  ({ ...g, clusters: g.clusters.filter((c) => c.bought >= g.quarter), centres: comingCentres(g), machinesUsed: null, machinesLeft: 0, rented: g.rented + machinesGave(g) });

/**
 * What your machines bring in over a quarter that ends with these customers: the cash there'd be less of without them, before upkeep. That's the rent they
 * spare on runs, what they save on serving, and what's left of the sales and fees that only they had the compute for. `sales` and `fees` are those in full.
 */
function machinesBrought(g: Game, wanted: Sales, usage: number): { cash: number; sales: number; fees: number } {
  const bare = withoutMachines(g);
  // Breaking a contract isn't counted against going without, as nobody would have signed what they couldn't serve.
  const makes = (x: Game) => afterServing(x, wanted, usage) + leftOfFees({ ...keepPromises(x).bring, penalties: 0 });
  return {
    cash: makes(g) - makes(bare) + machinesGave(g) * computePrice(g),
    sales: total(wanted) * (servedShare(g, wanted, usage) - servedShare(bare, wanted, usage)),
    fees: keepPromises(g).bring.fees - keepPromises(bare).bring.fees,
  };
}

/** Adds to what the player's machines have cost and brought in. */
function enter(g: Game, { cost = 0, brought = 0 }: { cost?: number; brought?: number }) {
  const { machineBooks: was = { cost: 0, brought: 0 } } = g;
  g.machineBooks = { cost: was.cost + cost, brought: was.brought + brought };
}

/**
 * What a data centre of this size would do if it were here next quarter, going by last quarter's sales and usage: what it would save, and
 * the sales there'd be no compute for without it.
 */
export function anotherCentreWould(g: Game, size: number): { save: number; serve: number } {
  const next = whenItArrives(g), then = { ...next, centres: [...g.centres, { size, ordered: next.quarter - C.centreDelay }] };
  return { save: savedOnServing(then) - savedOnServing(next), serve: shortfall(next).sales - shortfall(then).sales };
}

/**
 * The quarter a data centre ordered now would arrive in, or anything else that takes this long: the compute there'd be without it, and the least and most that last quarter's sales
 * would then need. Which of the rates usage grows at is hidden, so that covers them all.
 */
export function whenBuilt(g: Game, delay = C.centreDelay): { pool: number; least: number; most: number } {
  const quarter = g.quarter + delay, need = needFor(g);
  // Last quarter's figure has grown once by the end of this one. It doesn't grow until the quarter after it's first counted.
  const grows = quarter - Math.max(g.quarter - 1, C.usageFrom);
  const at = (rate: number) => need * (1 + rate) ** grows;
  return { pool: poolLeft({ ...g, quarter, rented: 0 }), least: at(Math.min(...C.usageRates)), most: at(Math.max(...C.usageRates)) };
}

/**
 * What a rival bought now would do in the quarter it comes over, if its customers added this share, going by last quarter's sales and usage: what
 * they'd buy, the compute they'd need, and what would be left once everyone had been served, its data centre included.
 */
export function ifBought(g: Game, adds: number): { sales: number; need: number; spare: number } {
  const then: Game = { ...whenItArrives(g), centres: withTheirs(g, g.quarter), buyout: { bought: g.quarter - 1, adds } };
  return { sales: overSales(g, lastSales(g), (sold) => sold) * adds, need: needFor(g) * adds, spare: toSpare(then) };
}

/**
 * What this design would do if it worked and were here next quarter, going by last quarter's sales and usage: the compute your machines would give, and what they'd
 * give without it, what it would save, and the sales there'd be no compute for without it. Machines you've ordered count, as they'll all be here before it is.
 */
export function chipsWould(g: Game, design: ChipDesign): { gives: number; without: number; save: number; serve: number } {
  const next = whenItArrives(g), plain = { ...next, centres: g.centres.map((c) => ({ ...c, ordered: Math.min(c.ordered, next.quarter - C.centreDelay) })) };
  const then = { ...plain, chips: [{ design, ordered: next.quarter - C.chipsDelay, works: true }] };
  return {
    gives: machineCompute(then), without: machineCompute(plain),
    save: savedOnServing(then) - savedOnServing(plain), serve: shortfall(plain).sales - shortfall(then).sales,
  };
}

/** What this quarter should bring in before burn, going by last quarter's sales and usage: what customers leave, and what contracts do. */
const bringsIn = (g: Game) => afterServing(g, lastSales(g)) + fromContracts(g);

/**
 * The company once everything that runs and experiments have taken is back, clusters on their way have arrived, a new stage of its headquarters has opened and the data centre of a rival it has just bought is its own, and data
 * centres and chips on theirs and the ends of the cloud deal and of contracts are a quarter closer. Any contract about to be broken is over. The rest is as it is now.
 */
function settled(g: Game): Game {
  const centres = g.centres.map((c) => (arrivalOf(c) > g.quarter ? { ...c, ordered: c.ordered - 1 } : c));
  return {
    ...g, ...(closing(g) && { buyout: { bought: g.quarter - 1 } }), ...(g.headquarters && { headquarters: g.headquarters.map((q) => Math.min(q, g.quarter - 1)) }), machinesUsed: null, rented: 0, clusters: g.clusters.map((c) => ({ bought: Math.min(c.bought, g.quarter - 1) })),
    centres: closing(g) ? withTheirs({ ...g, centres }, g.quarter - 1) : centres,
    ...(chipsComing(g) && { chips: g.chips!.map((c) => (chipsReady(c) > g.quarter ? { ...c, ordered: c.ordered - 1 } : c)) }),
    // As everything else stays as it is now, a quarter less to run is the same as having signed a quarter sooner.
    deal: g.deal && { ...g.deal, signed: g.deal.signed - 1, used: null },
    contracts: keepPromises(g).kept.map((c) => ({ ...c, signed: c.signed - 1 })),
  };
}

/**
 * Quarters of cash left at the current burn, if what's still on sale keeps selling as it did last quarter.
 * The rest of this quarter counts as it is. If machines have worked or are on their way, every quarter after it
 * counts with them all here and back with customers, both for what they cost and for what they save. Customers turned
 * away by a run or an experiment are back in the next quarter too. Data centres count from the quarter each arrives, and
 * the second payment on one in the quarter before, as that ends. The cloud deal counts until it's over, and so does each
 * contract, for its fees and for what serving it costs. One that would be broken as things stand costs its penalty instead.
 */
export function runway(g: Game, cash = g.cash): number {
  const net = burn(g) - bringsIn(g) + dueAtTheEnd(g);
  if (net > 0 && cash < net) return cash / net;
  const dealing = g.deal && g.quarter <= lastOfDeal(g.deal), coming = comingCentres(g).length || arrivedClusters(g).length < g.clusters.length || stagesOpen(g) < stagesPaid(g).length || closing(g) || chipsComing(g)?.works;
  if (dealing || coming || contractsIn(g).length || machinesWorked(g) || (g.rented && servedShare(g) < 1)) return 1 + runway(settled(g), cash - net);
  return net <= 0 ? Infinity : cash / net;
}

/**
 * When compute ran short, and the first quarter it was back to normal, or null while that's still to come.
 * This is all anyone may know of the date until the game is over.
 */
export const shortageSoFar = ({ quarter, secret: { shortage } }: Game) =>
  quarter < shortage ? null : { from: shortage, until: shortage + C.shortageQuarters };

/** Whether there's a shortage now, which everyone can see. */
export function inShortage(g: Game): boolean {
  const dates = shortageSoFar(g);
  return !!dates && g.quarter < dates.until;
}

/** What a unit of compute rents for this quarter. In Q1 2017 it was 1. */
export const computePrice = (g: Game) => (1 - C.computePriceFall) ** (g.quarter - 1) * (inShortage(g) ? C.shortagePrice : 1);

/**
 * Where the compute for an experiment or a run would come from: the cloud deal first, your machines if they're to help, and then
 * renting. What's past the limit on renting falls to your machines, even if you meant to leave them on customers.
 */
export function sources(g: Game, size: number, machines = false): { deal: number; own: number; rented: number } {
  const free = freeCompute(g), most = rentLeft(g);
  const { deal, own } = unrented(g, size, machines);
  const rest = size - deal;
  if (rest - own <= most) return { deal, own, rented: rest - own };
  // Taking nearly all of them counts as all, or rounding could leave a sliver that looks like a machine to spare.
  return { deal, own: rest - most > free - 1e-6 ? free : rest - most, rented: most };
}

/** What an experiment or a run of this size would cost to rent for now, using your machines for as little of it as possible or for all they can do. */
export const rentFor = (g: Game, size: number, machines = false) => sources(g, size, machines).rented * computePrice(g);

/** The biggest size that this much cash would pay for now, renting it all or with your machines as well. It's never more than there is. */
export function sizeFor(g: Game, cash: number, machines = false): number {
  const rented = cash / computePrice(g);
  return rented >= rentLeft(g) ? poolLeft(g) : rented + dealLeft(g) + (machines ? freeCompute(g) : 0);
}

/** What to note about an experiment or a run that your machines or the cloud deal are about to help with, or nothing if they aren't. */
function helpFor(g: Game, size: number, machines = false) {
  const { deal, own } = sources(g, size, machines);
  return { ...(own > 0 && { byMachines: own }), ...(deal > 0 && { byDeal: deal }) };
}

/** The company once its machines have given this much to an experiment or a run. */
const putToWork = (g: Game, size: number): Game =>
  ({ ...g, machinesUsed: g.quarter, machinesLeft: Math.max(0, freeCompute(g) - size) });

/** The same once this much of the cloud deal's compute has gone into one. */
const dealPutToWork = (g: Game, size: number): Game =>
  ({ ...g, deal: g.deal && { ...g.deal, used: g.quarter, left: dealLeft(g) - size } });

/** How much of an experiment or a run was rented. */
export const rentedFor = ({ size, byMachines = 0, byDeal = 0 }: Evidence | TrainingRun) => size - byMachines - byDeal;

/** The company once it has paid for an experiment or a run of this size, and put the cloud deal to work on it, and its machines if they're to help or have to. */
export function booked(g: Game, size: number, machines = false): Game {
  const { deal, own, rented } = sources(g, size, machines);
  const helped = deal > 0 ? dealPutToWork(g, deal) : g;
  return { ...(own > 0 ? putToWork(helped, own) : helped), rented: g.rented + rented, cash: g.cash - rentFor(g, size, machines) };
}

/** Why the cloud deal can't be signed, whatever the focus, or null if it can. */
function noDeal(g: Game): string | null {
  if (g.deal) return "You've already signed the only deal on offer.";
  if (g.quarter < C.dealFrom) return "Nobody has offered you a deal yet.";
  return g.quarter === C.quarters ? "Its compute would start after the game ends." : null;
}

/** Whether the cloud deal is there to be signed. It's only worth a mention while it is. */
export const dealOnOffer = (g: Game) => !noDeal(g);

/** The first and last quarters of the cloud deal's compute if it's signed in this one, and how many that is before the game ends. */
export function dealDates(signed: number): { first: number; last: number; quarters: number } {
  const last = Math.min(signed + C.dealQuarters, C.quarters);
  return { first: signed + 1, last, quarters: last - signed };
}

/** The share of the company the player would still own after signing it. */
export const stakeAfterDeal = (g: Game) => g.stake * (1 - C.dealShare);

// Big customers

/** What this quarter's big customer offers, whether or not your model is good enough, or null if nobody has or you've signed it. This is all anyone may know of what's to come. */
export function offerNow(g: Game): Offer | null {
  const dealt = g.secret.offers[g.quarter - C.offersFrom];
  if (!dealt || g.contracts.some((c) => c.signed === g.quarter)) return null;
  const { customer, share, price, gap, quarters } = dealt;
  const size = Math.round(share * rentLimit(g.quarter)), fee = Math.round(size * price);
  // Whoever asks looks at what your customers wanted, so turning them away for a big run doesn't put it off.
  const most = Math.floor(total(lastSales(g)) * C.offerCap), part = Math.min(1, most / fee);
  return most < 1 ? null : { customer, size: Math.round(size * part), fee: Math.min(fee, most), score: Math.round(frontierAt(g.quarter) + gap), quarters };
}

/** The last quarter of a contract, which the end of the game may cut short. */
export const lastOfContract = (c: Contract) => Math.min(c.signed + c.quarters - 1, C.quarters);

/** The contracts to be served this quarter, oldest first. */
export const contractsIn = (g: Game) => g.contracts.filter((c) => c.signed <= g.quarter && g.quarter <= lastOfContract(c) && !c.broken);

/** The compute promised to big customers this quarter. */
export const promised = (g: Game) => contractsIn(g).reduce((sum, c) => sum + c.size, 0);

/** What it costs to break some contracts. */
export const penaltyOn = (contracts: Contract[]) => contracts.reduce((sum, c) => sum + c.fee * C.breakFees, 0);

/**
 * What would become of contracts if the quarter ended now: which are kept, which are broken, what they bring in, and the
 * company once it has served them. They get whatever runs and experiments have left, the oldest first and before any other
 * customers, from your own compute before any that's rented. One that can't be served in full gets none, which leaves it for the rest.
 */
function keepPromises(g: Game): { kept: Contract[]; broken: Contract[]; bring: ContractMoney; then: Game } {
  const kept: Contract[] = [], broken: Contract[] = [];
  let then = g;
  for (const c of contractsIn(g)) {
    // Rounding could leave a sliver too little, which isn't worth breaking one over.
    if (c.size > poolLeft(then) + 1e-6) broken.push(c);
    else {
      kept.push(c);
      then = booked(then, c.size, true);
    }
  }
  const sum = (of: (c: Contract) => number) => kept.reduce((all, c) => all + of(c), 0);
  return { kept, broken, bring: { fees: sum((c) => c.fee), cost: sum((c) => c.size) * computePrice(g), penalties: penaltyOn(broken) }, then };
}

/** What contracts leave of their fees, before what your own compute saves on serving them. It's less than nothing if breaking some costs more. */
export const leftOfFees = ({ fees, cost, penalties }: ContractMoney) => fees - cost - penalties;

/** The same if this quarter ended now. */
const fromContracts = (g: Game) => leftOfFees(keepPromises(g).bring);

/** The contracts that a run or an experiment of this size would break, or that those there have been already will. */
export const wouldBreak = (g: Game, size = 0) => keepPromises(size ? booked(g, size) : g).broken;

/** The contracts that would be kept if the quarter ended now. */
export const wouldKeep = (g: Game) => keepPromises(g).kept;

/** The company once it has signed this quarter's offer. */
export const contracted = (g: Game): Game => ({ ...g, contracts: [...g.contracts, { ...offerNow(g)!, signed: g.quarter }] });

/**
 * What signing it would add to this quarter's cash, or take away if that's less than nothing, going by last quarter's sales and usage. Any of your own compute it
 * takes no longer serves other customers, whose bill can then grow by more than the rent on it, and any of them it leaves without compute are turned away.
 */
export const signingMakes = (g: Game) => bringsIn(contracted(g)) - bringsIn(g);

/** What contracts paid in the quarter that has just ended. */
export const feesPaid = (g: Game) => g.history.at(-1)?.contracts?.fees ?? 0;

/** What the board takes for sales in that quarter, which counts those too. Investors don't, as none of it lasts. */
export const boardSales = (g: Game) => g.revenue + feesPaid(g);

/** What a cluster of machines costs to buy now. A shortage doubles it, as it does rents, but it doesn't fall over the years as they do. */
export const clusterPrice = (g: Game) => C.clusterPrice * (inShortage(g) ? C.shortagePrice : 1);

/**
 * What your machines would save this quarter if a run or an experiment of this size used them, which is the rent avoided
 * and whatever the rest of them save on customers, and what they'd save if as many as possible stayed on customers. It goes by last quarter's sales.
 */
export function machinesWouldSave(g: Game, size: number): { run: number; customers: number } {
  const avoided = sources(g, size, true).own - sources(g, size).own;
  return { run: avoided * computePrice(g) + savedOnServing(booked(g, size, true)), customers: savedOnServing(booked(g, size)) };
}

/** Whether machines would do better on a run or an experiment of this size than on customers, or are the only way to pay for it. */
export function betterOnRun(g: Game, size: number): boolean {
  const { run, customers } = machinesWouldSave(g, size);
  return run > customers || rentFor(g, size) > g.cash;
}

/** How many quarters it is until the last data centre on its way is paid for: none if none is. */
export const untilPaid = (g: Game) => Math.max(0, ...comingCentres(g).map((c) => arrivalOf(c) - g.quarter));

/**
 * Whether spending this much is a bet: it takes enough of the cash, and leaves the company with too little runway. That's
 * counted from when its last data centre is paid for, or the money for one would look like money to spare.
 */
const isBet = (g: Game, cost: number, after: Game) => cost >= g.cash * C.betShare && runway(after) < C.betRunway + untilPaid(after);

/** Whether a run the company can pay for could finish it by going wrong. */
export function betsCompany(g: Game, size: number, machines = false): boolean {
  const rent = rentFor(g, size, machines);
  return rent > 0 && rent <= g.cash && isBet(g, rent, booked(g, size, machines));
}

/** The company once it has ordered a data centre of this size and made the first payment. */
export const ordered = (g: Game, size: number): Game =>
  ({ ...g, cash: g.cash - halfPrice(size), centres: [...g.centres, { size, ordered: g.quarter }] });

/** The same for ordering a data centre, which counts both payments. */
export const orderBetsCompany = (g: Game, size: number) => halfPrice(size) <= g.cash && isBet(g, centrePrice(size), ordered(g, size));

export const consultFee = (g: Game) => C.consultFee / 2 ** g.gigs;

/** What this quarter's gigs have paid so far. It's already in `cash`. */
export const consultIncome = (g: Game) =>
  Array.from({ length: g.gigs }, (_, i) => C.consultFee / 2 ** i).reduce((a, b) => a + b, 0);

/** How much further efficient training makes every experiment and run go: nothing until it's finished, which is also when the player is told. */
export const runsFurther = (g: Game): number => (isFinished(g, "training") ? C.runsFurtherWith[g.secret.strengths.training] : 0);

/** How much further the researchers beyond the starting ones make every experiment and run go. */
export const researchersFurther = (g: Game) => C.researcherBoost * (g.researchers - C.startResearchers);

/** What a size comes to once your researchers, your headquarters, efficient training and the modality have had their effect. Everything a run or an experiment shows goes by this. */
export const effectiveSize = (g: Game, size: number, modality: Modality = "text") =>
  (size * (1 + researchersFurther(g)) * (1 + headquartersBoost(g)) * (1 + runsFurther(g))) / MODALITIES[modality].trainingCost;

/**
 * The size of the biggest experiment or finished run of a modality so far, with any architecture. It's never less than
 * the smallest run would come to, so anyone can start small. Runs that were killed or lost don't count.
 */
const biggestSoFar = (g: Game, modality: Modality) =>
  Math.max(effectiveSize(g, C.trainMinSize, modality), ...g.evidence.filter((e) => e.modality === modality && e.kind !== "unfinished").map((e) => e.effective));

/** How many times the biggest size so far a run would be, and whether that's only the smallest run because nothing bigger has been tried. */
export function leap(g: Game, size: number, modality: Modality = "text"): { times: number; untried: boolean } {
  const biggest = biggestSoFar(g, modality);
  return { times: effectiveSize(g, size, modality) / biggest, untried: biggest === effectiveSize(g, C.trainMinSize, modality) };
}

/** How likely a run is to spike, which goes by how big a leap it is. */
export function spikeChance(g: Game, size: number, modality: Modality = "text"): number {
  const doublings = Math.log2(leap(g, size, modality).times / C.safeLeap) / Math.log2(C.wildLeap / C.safeLeap);
  return C.spikeChance + (C.spikeChanceMost - C.spikeChance) * Math.min(1, Math.max(0, doublings));
}

export function trueCapability(profile: Profile, effective: number): number {
  const p = PROFILES[profile];
  return p.base + p.slope * Math.log2(effective / 50);
}

/**
 * The straight line in doublings of size that best fits the player's own evidence for an architecture in a
 * modality, or null if there is none. How high it sits comes from the evidence alone; how steeply it climbs
 * starts as a guess and gives way to evidence at different sizes.
 */
function lineThrough(g: Game, family: Family, modality: Modality) {
  const seen = g.evidence.filter((e) => e.modality === modality && e.family === family).map((e) => ({
    x: Math.log2(e.effective),
    y: e.reading,
    // A run's own luck stands between its reading, finished or not, and what the architecture usually does.
    weight: 1 / (e.margin ** 2 + (e.kind === "test" ? 0 : C.runVariation ** 2)),
  }));
  if (!seen.length) return null;
  const sum = (of: (e: (typeof seen)[number]) => number) => seen.reduce((total, e) => total + e.weight * of(e), 0);
  const weight = sum(() => 1);
  const [x, y] = [sum((e) => e.x) / weight, sum((e) => e.y) / weight];
  const guess = 1 / C.likelyGainMargin ** 2;
  const shown = sum((e) => (e.x - x) ** 2);
  const certainty = guess + shown;
  const gain = (guess * C.likelyGain + sum((e) => (e.x - x) * (e.y - y))) / certainty;
  return { x, y, weight, gain, certainty, measured: shown > guess };
}

/**
 * How many points an architecture gains with each doubling of size, going by the same evidence as the likely
 * score. It's `measured` once that evidence, from sizes far enough apart, counts for more than the guess.
 */
export function climb(g: Game, family: Family, modality: Modality = "text"): { gain: number; margin: number; measured: boolean } | null {
  const line = lineThrough(g, family, modality);
  return line && { gain: line.gain, margin: Math.sqrt(1 / line.certainty), measured: line.measured };
}

/**
 * What a full run of this effective size would probably score, going only by the player's own evidence
 * for the architecture in that modality, or null if there is none. The margin covers the luck of the run
 * but not spikes.
 */
export function likelyScore(g: Game, family: Family, effective: number, modality: Modality = "text"): { score: number; margin: number } | null {
  const line = lineThrough(g, family, modality);
  if (!line) return null;
  const away = Math.log2(effective) - line.x;
  return {
    score: line.y + line.gain * away,
    margin: Math.sqrt(1 / line.weight + away ** 2 / line.certainty + C.runVariation ** 2 + C.finalMargin ** 2),
  };
}

/** The highest-rated of some models, or null if there are none. The oldest wins a tie. */
const topModel = (models: Model[], rate: (m: Model) => number): Model | null =>
  models.reduce<Model | null>((best, m) => (best && rate(best) >= rate(m) ? best : m), null);

/** The model of a modality with the highest benchmark score, which is the only score anyone can see. */
export const bestModel = (g: Game, modality: Modality = "text") => topModel(g.models.filter((m) => m.modality === modality), (m) => m.score);

/** Whether your best model of a modality is level with its best rival or better, going by the benchmark unless told otherwise. */
export function matchesRival(g: Game, modality: Modality, rate = (m: Model) => m.score): boolean {
  const model = bestModel(g, modality);
  return !!model && rate(model) >= frontierAt(g.quarter, modality);
}

/** What a model can really do. Hidden from the player until the game is over. */
const trueCapabilityOf = (g: Game, model: Model | null) => (model ? g.secret.capabilities[g.models.indexOf(model)]! : 0);

function valuationFor(g: Game, capability: number): number {
  const lead = Math.max(0, capability - frontierAt(g.quarter) + C.leadOffset);
  return C.valuationBase + C.valuationPerRevenue * g.revenue + C.valuationPerLead * lead;
}

// Research

/** The techniques anyone can research by now. */
export const openTechniques = (g: Game) => TECHNIQUE_IDS.filter((t) => t !== "shared" || g.quarter >= C.sharedFrom);

export const projectOf = (g: Game, technique: TechniqueId) => g.projects.find((p) => p.technique === technique) ?? null;

export const isFinished = (g: Game, technique: TechniqueId) => projectOf(g, technique)?.steps === C.researchSteps;

export const finishedTechniques = (g: Game) => TECHNIQUE_IDS.filter((t) => isFinished(g, t));

/** The finished techniques that go into a new model: those that could help something it can be sold as. */
export const modelTechniques = (g: Game, modality: Modality = "text") =>
  finishedTechniques(g).filter((t) => TECHNIQUES[t].inModels && settingsOf(modality).products.some((id) => fullShare(t, id) > 0));

/** The techniques an update would add to your best text model. */
export const updateAdds = (g: Game) => modelTechniques(g).filter((t) => !bestModel(g)?.techniques.includes(t));

/** How many projects can move forward in one quarter. */
export const projectLimit = (g: Game) => Math.floor(g.researchers / C.researchersPerProject);

/**
 * How many more researchers would allow another project at once, counting those still to join, and
 * how many projects that would make. Null if there are too few techniques left to need another.
 */
export function nextProject(g: Game): { hires: number; projects: number } | null {
  const researchers = g.researchers + g.arriving.researcher;
  const projects = Math.floor(researchers / C.researchersPerProject) + 1;
  const left = openTechniques(g).filter((t) => !isFinished(g, t)).length;
  return projects > left ? null : { hires: projects * C.researchersPerProject - researchers, projects };
}

const projectsThisQuarter = (g: Game) => g.projects.filter((p) => p.worked === g.quarter).length;

export const rivalsHave = (g: Game, technique: TechniqueId) => g.rivalTechniques.includes(technique);

/** What the next step of a project costs in cash. */
export const stepCost = (g: Game, technique: TechniqueId): number =>
  (technique === "shared" ? C.sharedCost : C.researchCost) * (rivalsHave(g, technique) ? C.adoptedStepCost : 1);

export const latestReading = (g: Game, technique: TechniqueId) => projectOf(g, technique)?.readings.at(-1);

/**
 * A technique's points as far as anyone can see: the latest reading, kept within what is possible.
 * Without a reading it counts as solid, and `margin` is null to say that this is a guess.
 */
export function estimate(g: Game, technique: TechniqueId): { points: number; margin: number | null } {
  const reading = latestReading(g, technique);
  if (!reading) return { points: STRENGTHS.solid.points, margin: null };
  const points = Math.min(STRENGTHS.breakthrough.points, Math.max(STRENGTHS.deadEnd.points, reading.value));
  return { points, margin: reading.margin };
}

/** What a strength in points stands for, given what each possible strength does, reading between them. */
function readBetween(does: Record<Strength, number>, points: number): number {
  const known = (Object.keys(STRENGTHS) as Strength[])
    .map((s) => ({ points: STRENGTHS[s].points, does: does[s] })).sort((a, b) => a.points - b.points);
  const next = known.findIndex((k) => k.points >= points);
  if (next < 1) return known.at(next)!.does;
  const [low, high] = [known[next - 1]!, known[next]!];
  return low.does + ((high.does - low.does) * (points - low.points)) / (high.points - low.points);
}

/** The serving cost that a strength in points stands for. */
export const servingCostAt = (points: number) => readBetween(C.servingCostWith, points);

/** How much further a strength in points would make every experiment and run go. */
export const runsFurtherAt = (points: number) => readBetween(C.runsFurtherWith, points);

/** The share of what text's techniques are worth that a strength in points would carry over to products of other modalities. */
export const carriesOverAt = (points: number) => readBetween(C.carriesOverWith, points);

/** The same once shared foundations is finished, which is also when the player is told. Nothing until then. */
export const carriesOver = (g: Game): number => (isFinished(g, "shared") ? C.carriesOverWith[g.secret.strengths.shared] : 0);

/** How many points a technique is worth: either as the player sees it or as it really is. */
type Points = (g: Game, technique: TechniqueId) => number;
const seenPoints: Points = (g, t) => estimate(g, t).points;
const truePoints: Points = (g, t) => STRENGTHS[g.secret.strengths[t]].points;

/** The share of a technique's points that a product can get. */
export const fullShare = (technique: TechniqueId, id: ProductId) => (TECHNIQUES[technique] as TechniqueSettings).helps[id] ?? 0;

/** The share that your version of a product gets, if its model has the technique. */
const yourShare = (g: Game, technique: TechniqueId, id: ProductId) =>
  TECHNIQUES[technique].highEffortOnly && effortOf(g, id) !== "high" ? 0 : fullShare(technique, id);

/** What a model's techniques add to a product. */
const gains = (g: Game, model: Model, id: ProductId, points: Points) =>
  model.techniques.reduce((sum, t) => sum + points(g, t) * yourShare(g, t, id), 0);

// Products

/** The modality whose models a product runs on. */
export const modalityOf = (id: ProductId): Modality => MODALITY_IDS.find((m) => (MODALITIES[m] as ModalitySettings).products.includes(id))!;

/**
 * Whether a model is of the right modality for a product and meets its needs. It goes by the benchmark
 * score, as the true capability is hidden. Models never lose any of these, so a product on sale always
 * has one to run on.
 */
const canRun = (model: Model, id: ProductId) => {
  const needs = NEEDS[id];
  return model.modality === modalityOf(id) && (!needs || (needs.techniques.every((t) => model.techniques.includes(t)) && model.score >= needs.score));
};

/** How good a product would be on a model, as far as anyone can see. */
const visibleQuality = (g: Game, model: Model, id: ProductId) => model.score + gains(g, model, id, seenPoints);

/** What your best models of other modalities add to a product, each only while it matches its best rival by the given rating. */
const lift = (g: Game, id: ProductId, rate: (model: Model) => number) =>
  MODALITY_IDS.reduce((sum, m) => {
    const points = settingsOf(m).lifts[id] ?? 0;
    return points && matchesRival(g, m, rate) ? sum + points : sum;
  }, 0);

/** The modalities you have something on sale in. */
export const soldModalities = (g: Game) => MODALITY_IDS.filter((m) => g.products.some((p) => modalityOf(p.id) === m));

/** The quality that everything you sell loses because the company is spread over too many modalities. */
export const spreadThin = (g: Game) => C.spreadCost * Math.max(0, soldModalities(g).length - C.easyModalities);

/** The model a product runs on: of those that meet its needs, the one with the best visible quality for it. */
export const modelFor = (g: Game, id: ProductId) =>
  topModel(g.models.filter((m) => canRun(m, id)), (m) => visibleQuality(g, m, id));

/** What to tell a company with no model of a modality. While it has none at all, text goes without saying. */
const trainFirst = (g: Game, modality: Modality) =>
  modality === "text" && !g.models.length ? "Train a model first." : `Train ${modelOf(modality)} first.`;

/** What has to happen before a product can be launched at all, in words for the player, or null if nothing does. */
export function missingFor(g: Game, id: ProductId): string | null {
  const { name, opens = 1 } = settingsFor(id);
  if (g.quarter < opens) return `Nobody can make ${name.toLowerCase()} yet.`;
  if (modelFor(g, id)) return null;
  const modality = modalityOf(id);
  const needs = NEEDS[id];
  if (!needs) return notOpen(g, modality) ?? trainFirst(g, modality);
  const { techniques, score } = needs;
  const models = g.models.filter((m) => m.modality === modality);
  const named = (ts: readonly TechniqueId[]) => ts.map((t) => TECHNIQUES[t].name.toLowerCase()).join(" and ");
  const held = techniques.filter((t) => models.some((m) => m.techniques.includes(t)));
  const lacking = techniques.filter((t) => !held.includes(t));
  const strong = models.some((m) => m.score >= score);
  const scores = `${techniques.length > 1 ? "," : ""} and scores at least ${score}.`;
  if (lacking.length) {
    // What no model has yet comes first, as that's what there is to work on.
    const has = held.length ? `${named(lacking)} as well as ${named(held)}` : named(lacking);
    return strong ? `Needs a model that has ${has}. Your score is high enough.` : `Needs a model that has ${has}${scores}`;
  }
  const skilled = models.some((m) => techniques.every((t) => m.techniques.includes(t)));
  if (skilled && !strong) return `Needs a score of at least ${score} from a model that has ${named(techniques)}.`;
  return `Needs one model that has ${named(techniques)}${scores} ${techniques.length > 1 ? "Yours each do only part of that." : "Yours do one each."}`;
}

/** What the techniques in your best text model are worth together, for shared foundations to carry over. Any that works only at high effort stays with text. */
const foundations = (g: Game, points: Points) =>
  (bestModel(g)?.techniques ?? []).filter((t) => !TECHNIQUES[t].highEffortOnly).reduce((sum, t) => sum + points(g, t), 0);

/** The same as far as the player can see. */
export const seenFoundations = (g: Game) => foundations(g, seenPoints);

/** What shared foundations adds to a product. Text's own have the techniques themselves. */
const carried = (g: Game, id: ProductId, points: Points) => (modalityOf(id) === "text" ? 0 : carriesOver(g) * foundations(g, points));

/** A product's quality as far as anyone can see, or null if you have no model for it. */
export function quality(g: Game, id: ProductId): number | null {
  const model = modelFor(g, id);
  return model && visibleQuality(g, model, id) + lift(g, id, (m) => m.score) + carried(g, id, seenPoints) - spreadThin(g);
}

/** What a product's quality really is, which decides what it sells. Hidden like true capability. */
function trueQuality(g: Game, id: ProductId): number {
  const model = modelFor(g, id);
  return model ? trueCapabilityOf(g, model) + gains(g, model, id, truePoints) + lift(g, id, (m) => trueCapabilityOf(g, m)) + carried(g, id, truePoints) - spreadThin(g) : 0;
}

/**
 * The quality of the best rival's version of a product, counting each technique at the given points.
 * It goes by `fullShare`, as what you've finished or how you run your products is nothing to them.
 */
const rivalQualityBy = (g: Game, id: ProductId, points: Points) =>
  g.rivalTechniques.reduce((sum, t) => sum + points(g, t) * fullShare(t, id) * C.rivalShare, frontierAt(g.quarter, modalityOf(id)));

/** The best rival's quality as far as anyone can see. */
export const rivalQuality = (g: Game, id: ProductId) => rivalQualityBy(g, id, seenPoints);

/** What the best rival's quality really is, which decides what you sell. */
const trueRivalQuality = (g: Game, id: ProductId) => rivalQualityBy(g, id, truePoints);

export const onSale = (g: Game, id: ProductId) => g.products.some((p) => p.id === id);

/** How hard a product thinks. One that isn't on sale would launch at normal effort. */
const effortOf = (g: Game, id: ProductId): Effort => g.products.find((p) => p.id === id)?.effort ?? "normal";

const withEffort = (g: Game, id: ProductId, effort: Effort): Game =>
  ({ ...g, products: g.products.map((p) => (p.id === id ? { ...p, effort } : p)) });

/** Engineers left over once every product on sale has one. */
export const spareEngineers = (g: Game) => g.engineers - g.products.length;

/** The same for next quarter, when everyone already hired will have started. */
export const spareNextQuarter = (g: Game) => spareEngineers(g) + g.arriving.engineer;

/** How much spare engineers add to the revenue of every product, as a share of it. */
export const engineerBoost = (spare: number) => Math.min(C.engineerBoostCap, C.engineerBoost * spare);

/** Whether anything you've sold has ever brought in money. */
export const everSold = (g: Game) => g.history.some((h) => h.revenue > 0);

/** What isn't on sale, of everything that could be by now. */
export const unsold = (g: Game) => openProducts(g).filter((id) => !onSale(g, id));

/** Whether there's anything left to launch. */
export const moreToLaunch = (g: Game) => unsold(g).length > 0;

/** One engineer for each product, one for the next launch if there is one, and as many to spare as still add revenue. */
const engineerLimit = (g: Game) => g.products.length + (moreToLaunch(g) ? 1 : 0) + C.engineerBoostCap / C.engineerBoost;

/** What investors would pay today. They only see the benchmark score, as you do, and they pay for the sales you made, not the ones you turned away, nor what contracts paid. */
export const valuation = (g: Game) => valuationFor(g, bestModel(g)?.score ?? 0);

export const maxRaise = (g: Game) => Math.floor(valuation(g) * C.maxRaiseShare);

export const stakeAfterRaise = (g: Game, amount: number) =>
  (g.stake * valuation(g)) / (valuation(g) + amount);

/** It goes by what customers wanted, or turning them all away for a quarter would buy an easy target. What contracts paid counts too, as it does towards meeting it. */
export const boardTargetIfRaised = (g: Game) => {
  const { wanted } = g.history.at(-1) ?? {};
  return Math.max(C.boardMinTarget, Math.round(((wanted ? total(wanted) : g.revenue) + feesPaid(g)) * C.boardGrowth));
};

/** The focus a quarter begins with. Managers start the quarter after the round that pays for them, as any hire would. */
export const quarterFocus = (g: Game) =>
  C.focus + (g.rounds.filter((r) => r.quarter < g.quarter).length >= C.managersRound ? C.managersFocus : 0);

/** Ownership x (valuation + cash + what the machines would sell for + what a headquarters keeps of its price), using true capability. Zero if the company failed. */
export const finalScore = (g: Game) =>
  g.outcome === "finished" ? g.stake * (valuationFor(g, trueCapabilityOf(g, bestModel(g))) + g.cash + machinesWorth(g) + headquartersWorth(g)) : 0;

// --- Legality -------------------------------------------------------------------------

/** Why no data centre of any size can be ordered now, or null if one can. */
export function noBuilding(g: Game): string | null {
  if (g.quarter < C.centreFrom) return `Nobody will build you a data centre until ${quarterName(C.centreFrom)}.`;
  return g.quarter + C.centreDelay > C.quarters ? "It would arrive after the game ends." : null;
}

/** Why no more of a headquarters can be built now, whatever the focus and the cash, or null if it can. */
export function noHeadquarters(g: Game): string | null {
  if (g.quarter < C.headquartersFrom) return `Nobody will build you a headquarters until ${quarterName(C.headquartersFrom)}.`;
  if (!nextStage(g)) return "There's nowhere left to build.";
  if (stagesOpen(g) < stagesPaid(g).length) return `The builders are busy with the ${stagesPaid(g).at(-1)!.name} until next quarter.`;
  return g.quarter === C.quarters ? "It would open after the game ends." : null;
}

/** Why there's no rival to buy, or no books to look through, whatever the focus and the cash. Null if there are. */
export const noSeller = (g: Game): string | null => (sellerWaiting(g) ? null : g.buyout ? `You've already bought ${C.sellerName}.` : "Nobody is for sale.");
const noBooks = (g: Game) => noSeller(g) ?? (g.books ? "You've already seen its books." : null);

/** Why no chips can be designed now, whatever the focus and the cash, or null if they can. */
export function noChips(g: Game): string | null {
  if (g.quarter < C.chipsFrom) return `Nobody can design you a chip until ${quarterName(C.chipsFrom)}.`;
  if (chipsComing(g)) return `Your chips are still being designed, until ${quarterName(chipsReady(chipsComing(g)!))}.`;
  if (chipsIn(g)) return "Your machines already have chips of your own.";
  return g.quarter + C.chipsDelay > C.quarters ? "They'd be ready after the game ends." : null;
}

/** Why there's no contract to sign, whatever the focus, or null if there is. */
export function noSigning(g: Game): string | null {
  if (g.quarter < C.offersFrom) return `Nobody will offer you a contract until ${quarterName(C.offersFrom)}.`;
  const offer = offerNow(g);
  if (!offer) {
    const next = g.quarter < C.quarters ? ` There'll be another in ${quarterName(g.quarter + 1)}.` : "";
    return g.contracts.some((c) => c.signed === g.quarter) ? `You've signed this quarter's offer.${next}` : "Nobody offers a contract to a company that sold nothing last quarter.";
  }
  const best = bestModel(g);
  return (best?.score ?? 0) >= offer.score ? null : `They want a text model that scores at least ${offer.score}. ${best ? `Your best scores ${best.score.toFixed(1)}.` : "You haven't one."}`;
}

/** Why investors won't hear of another round yet, whatever the amount, or null if they would. */
export function roundClosed(g: Game): string | null {
  const last = g.rounds.at(-1);
  if (!last) return null;
  if (g.rounds.length >= C.rounds) return `You've raised all ${inWords(C.rounds)} rounds.`;
  const opens = last.quarter + C.roundGap;
  const wait = `Investors want ${inWords(C.roundGap)} quarters between rounds`;
  if (opens > C.quarters) return `${wait}, and the game ends before then.`;
  if (g.quarter < opens) return `${wait}. You can raise again from ${quarterName(opens)}, if you're meeting the board's target.`;
  const { target } = g.board!;
  return boardSales(g) < target ? `Investors will only put in more after a quarter that meets the board's target: ${money(target)} of revenue.` : null;
}

/**
 * Why there's nothing left to scout, or null if there is. A scout says which market takes off first,
 * and the player's own sales settle that in the end: any made once the first takeoff is due either
 * show it or show that it was in the other market. It goes only by what the player can see.
 */
export function nothingToScout(g: Game): string | null {
  if (g.tookOff.length) return "You've seen a market take off, and scouts can't say when the other will.";
  if (g.quarter >= C.secondTakeoffLatest) return "Both markets have taken off by now.";
  return g.history.some((h) => h.quarter >= C.takeoffLatest && h.revenue > 0)
    ? `One market had taken off by ${quarterName(C.takeoffLatest)}, and your sales since show it wasn't the one you were in.` : null;
}

/** Why your machines can't work on a run or an experiment this quarter, or null if they can. */
export function machinesUnusable(g: Game): string | null {
  if (!machinesHere(g).length) {
    if (g.clusters.length) return "Your machines arrive next quarter.";
    return g.centres.length ? centreComing(g) : "You have no machines of your own.";
  }
  return machinesBusy(g) ? "Your machines are busy until next quarter." : null;
}

/** Why your machines can't be sold this quarter, or null if they can. */
function notForSale(g: Game): string | null {
  if (!g.clusters.length) return "You have no machines to sell.";
  if (!nextToSell(g)) return "Your machines can't be sold until they arrive next quarter.";
  return soldLater(g);
}

/** The same for a data centre. */
function centreNotForSale(g: Game): string | null {
  if (!g.centres.length) return "You have no data centre to sell.";
  return nextCentreToSell(g) ? soldLater(g) : `An order can't be cancelled or sold. ${centreComing(g)}`;
}

const centreComing = (g: Game) => `Your data centre arrives in ${quarterName(arrivalOf(g.centres[0]!))}.`;

/** Why machines that are here have to wait until next quarter to be sold, or null if they don't. */
function soldLater(g: Game): string | null {
  if (!machinesWorked(g)) return null;
  // Whichever did the work, they all wait. Otherwise it would matter which was which.
  return machinesBusy(g) ? "Your machines have worked on a job this quarter, so they can't be sold until the next."
    : "Some of your machines' compute has worked on a job this quarter, so none of them can be sold until the next.";
}

/** Why there isn't the compute for an experiment or a run of this size, or null if there is. */
function tooBig(g: Game, size: number): string | null {
  const left = poolLeft(g);
  if (size <= left) return null;
  return left ? `There's only ${compute(left)} of compute left to get this quarter.` : "Your runs and experiments have used all the compute there is until next quarter.";
}

/** Why an action isn't allowed right now, in words for the player, or null if it is. */
export function blocked(g: Game, a: Action): string | null {
  if (g.outcome) return "The game is over.";
  if (g.run) {
    if (a.type === "kill") return null;
    if (a.type === "continue") return g.run.spike ? "Deal with the spike first." : null;
    if (a.type === "rollBack" || a.type === "pushOn") return g.run.spike ? null : "Nothing has gone wrong.";
    return "A training run is in progress.";
  }
  switch (a.type) {
    case "continue": case "kill": case "rollBack": case "pushOn":
      return "No training run is in progress.";
    case "endQuarter":
      return null;
    case "retire":
      return onSale(g, a.product) ? null : `${PRODUCTS[a.product].name} isn't on sale.`;
    case "sell":
      return notForSale(g);
    case "sellCentre":
      return centreNotForSale(g);
    case "setEffort": {
      const { name } = PRODUCTS[a.product];
      if (!onSale(g, a.product)) return `${name} isn't on sale.`;
      if (effortOf(g, a.product) === a.effort) return `${name} is already at ${a.effort} effort.`;
      if (a.effort === "normal") return null;
      if (!fullShare("reasoning", a.product)) return `${name} gains nothing from ${TECHNIQUES.reasoning.name.toLowerCase()}.`;
      // Judged as if already switched, because a better answer can mean running on another model.
      const model = modelFor(withEffort(g, a.product, "high"), a.product);
      return model?.techniques.includes("reasoning") ? null : `${name}'s model doesn't have ${TECHNIQUES.reasoning.name.toLowerCase()} yet.`;
    }
  }
  // Ahead of focus, as more focus wouldn't change any of these.
  const closed = a.type === "raise" ? roundClosed(g) : a.type === "scout" ? nothingToScout(g)
    : a.type === "buy" ? (g.quarter === C.quarters ? "They'd arrive after the game ends." : null)
    : a.type === "deal" ? noDeal(g)
    : a.type === "sign" ? noSigning(g)
    : a.type === "build" ? noBuilding(g)
    : a.type === "headquarters" ? noHeadquarters(g)
    : a.type === "inspect" ? noBooks(g)
    : a.type === "acquire" ? noSeller(g)
    : a.type === "chips" ? noChips(g)
    : a.type === "test" || a.type === "train" ? notOpen(g, a.modality ?? "text") ?? (a.machines ? machinesUnusable(g) : null) : null;
  if (closed) return closed;
  const need = FOCUS_COST[a.type];
  if (g.focus < need) return `Needs ${need} focus.`;
  const afford = (cost: number) => (g.cash < cost ? "Not enough cash." : null);
  const rent = (a: { machines?: boolean } & Sized) => tooBig(g, sizeOf(a)) ?? afford(rentFor(g, sizeOf(a), a.machines));
  switch (a.type) {
    case "test":
      return !(sizeOf(a) >= C.testMinSize) ? `The smallest experiment is a size of ${C.testMinSize}k.` : rent(a);
    case "train":
      return !(sizeOf(a) >= C.trainMinSize) ? `The smallest run is a size of ${C.trainMinSize}k.` : rent(a);
    case "research": {
      const { name } = TECHNIQUES[a.technique];
      if (!openTechniques(g).includes(a.technique)) return `Nobody can research ${name.toLowerCase()} yet.`;
      if (isFinished(g, a.technique)) return `You've already finished ${name.toLowerCase()}.`;
      if (projectOf(g, a.technique)?.worked === g.quarter) return `One step a quarter. ${name} has had this quarter's.`;
      if (projectsThisQuarter(g) >= projectLimit(g)) return `Each project keeps ${inWords(C.researchersPerProject)} researchers busy for the quarter, and nobody is free.`;
      return afford(stepCost(g, a.technique));
    }
    case "update":
      if (!bestModel(g)) return trainFirst(g, "text");
      if (!modelTechniques(g).length) return "You haven't finished a technique to add.";
      return updateAdds(g).length ? afford(C.updateCost) : "Your best model already has everything you can add.";
    case "launch": {
      const missing = missingFor(g, a.product);
      if (missing) return missing;
      if (onSale(g, a.product)) return `${PRODUCTS[a.product].name} is already on sale.`;
      if (spareEngineers(g) < 1) {
        return `Every product needs an engineer, and yours are all busy. ${g.arriving.engineer ? "Your new one starts next quarter." : "Hire one or retire a product."}`;
      }
      return afford(C.launchCost);
    }
    case "scout":
      return afford(C.scoutCost);
    case "raise":
      if (!(a.amount > 0)) return "Choose an amount.";
      return a.amount > maxRaise(g) ? "Investors won't go above half your valuation." : null;
    case "hire":
      // Past the limit an engineer is only a salary, and nobody can be let go.
      return a.role === "engineer" && g.engineers + g.arriving.engineer >= engineerLimit(g) ? "More engineers won't add revenue." : null;
    case "headquarters":
      return afford(nextStage(g)!.price);
    case "inspect":
      return afford(C.booksCost);
    case "acquire":
      return afford(C.sellerPrice);
    case "chips":
      return afford(C.chipsPrice);
    case "buy":
      return afford(clusterPrice(g));
    case "build":
      return C.centreSizes.includes(a.size) ? afford(halfPrice(a.size))
        : `Data centres come in ${inWords(C.centreSizes.length)} sizes: ${either(C.centreSizes.map(compute))}.`;
    case "consult": case "deal": case "sign":
      return null;
  }
}

// --- Transitions ----------------------------------------------------------------------

export function apply(before: Game, a: Action): Game {
  const reason = blocked(before, a);
  if (reason) throw new Error(`${a.type}: ${reason}`);
  const g = copy(before);
  const rng = new Rng(g.rng);
  if (a.type in FOCUS_COST) g.focus -= FOCUS_COST[a.type as keyof typeof FOCUS_COST];

  switch (a.type) {
    case "test": {
      const { rent, ...job } = book(g, a);
      const reading = trueCapability(g.secret.profiles[job.modality][job.family], job.effective) + rng.normal(C.testMargin);
      g.evidence.push({ kind: "test", ...job, cost: rent, reading, margin: C.testMargin, quarter: g.quarter });
      break;
    }
    case "train": {
      const job = book(g, a);
      const { modality, family, size, effective } = job;
      const variation = rng.normal(C.runVariation);
      g.secret.run = {
        variation,
        final: trueCapability(g.secret.profiles[modality][family], effective) + variation,
        spikeAt: rng.chance(spikeChance(g, size, modality)) ? rng.int(1, FORECAST_STAGES) : null,
      };
      g.run = {
        ...job, techniques: modelTechniques(g, modality), stage: 0, forecasts: [], spike: false, rolledBackAt: null, pushedOnAt: null,
      };
      g.lastRun = null;
      advanceRun(g, rng);
      break;
    }
    case "research": {
      g.cash -= stepCost(g, a.technique);
      const { steps, readings } = projectOf(g, a.technique) ?? { steps: 0, readings: [] };
      const margin = C.researchMargins[steps];
      const reading = margin === undefined ? [] : [{ value: truePoints(g, a.technique) + rng.normal(margin), margin, quarter: g.quarter }];
      const project: Project = { technique: a.technique, steps: steps + 1, readings: [...readings, ...reading], worked: g.quarter };
      g.projects = [...g.projects.filter((p) => p.technique !== a.technique), project];
      break;
    }
    case "update": {
      g.cash -= C.updateCost;
      const model = bestModel(g)!;
      g.models[g.models.indexOf(model)] = { ...model, techniques: modelTechniques(g) };
      break;
    }
    case "continue":
      advanceRun(g, rng);
      break;
    case "rollBack": {
      const run = g.run!;
      run.spike = false;
      run.rolledBackAt = run.stage;
      g.secret.run!.final =
        trueCapability(g.secret.profiles[run.modality][run.family], run.effective * C.rollbackKeeps) +
        g.secret.run!.variation;
      run.forecasts[run.stage - 1] = forecast(g, rng, run.stage);
      break;
    }
    case "pushOn":
      g.run!.spike = false;
      g.run!.pushedOnAt = g.run!.stage;
      if (!rng.chance(C.pushOnSurvival)) abandonRun(g, "lost", 0);
      break;
    case "kill":
      abandonRun(g, "killed", killRefund(g.run!));
      break;
    case "launch":
      g.cash -= C.launchCost;
      g.products.push({ id: a.product, since: g.quarter, effort: "normal" });
      break;
    case "retire":
      g.products = g.products.filter((p) => p.id !== a.product);
      break;
    case "setEffort":
      g.products = withEffort(g, a.product, a.effort).products;
      break;
    case "scout": {
      g.cash -= C.scoutCost;
      const right = rng.chance(C.scoutAccuracy);
      const market = right ? g.secret.hotMarket : MARKETS.find((m) => m !== g.secret.hotMarket)!;
      g.scouting.push({ market, quarter: g.quarter });
      break;
    }
    case "consult":
      g.cash += consultFee(g);
      g.gigs += 1;
      break;
    case "hire":
      g.arriving[a.role] += 1;
      break;
    case "headquarters":
      g.cash -= nextStage(g)!.price;
      g.headquarters = [...(g.headquarters ?? []), g.quarter];
      break;
    case "inspect":
      g.cash -= C.booksCost;
      g.books = { adds: g.secret.seller.books, margin: C.booksMargin, quarter: g.quarter };
      break;
    case "acquire":
      g.cash -= C.sellerPrice;
      g.buyout = { bought: g.quarter };
      break;
    case "chips":
      g.cash -= C.chipsPrice;
      enter(g, { cost: C.chipsPrice });
      // A certain thing is as good as known, so every forecast can count on it.
      g.chips = [...(g.chips ?? []), { design: a.design, ordered: g.quarter, ...(C.chipDesigns[a.design].chance === 1 && { works: true }) }];
      break;
    case "buy":
      g.cash -= clusterPrice(g);
      enter(g, { cost: clusterPrice(g) });
      g.clusters.push({ bought: g.quarter });
      break;
    case "build":
      Object.assign(g, ordered(g, a.size));
      enter(g, { cost: halfPrice(a.size) });
      break;
    case "sell": {
      const sold = nextToSell(g)!;
      g.cash += resalePrice(g, sold);
      enter(g, { brought: resalePrice(g, sold) });
      g.clusters = g.clusters.filter((c) => c !== sold);
      break;
    }
    case "sellCentre": {
      const sold = nextCentreToSell(g)!;
      g.cash += centreResale(g, sold);
      enter(g, { brought: centreResale(g, sold) });
      g.centres = g.centres.filter((c) => c !== sold);
      break;
    }
    case "deal":
      // Everyone's share shrinks alike, as in a round, but no money comes in and nobody joins the board.
      g.stake = stakeAfterDeal(g);
      g.deal = { signed: g.quarter, used: null, left: 0 };
      break;
    case "sign":
      Object.assign(g, contracted(g));
      break;
    case "raise": {
      const target = boardTargetIfRaised(g);
      g.stake = stakeAfterRaise(g, a.amount);
      g.cash += a.amount;
      g.rounds.push({ amount: a.amount, quarter: g.quarter });
      g.board = { target, due: g.quarter + C.boardGrace, confidence: C.boardConfidence };
      break;
    }
    case "endQuarter":
      endQuarter(g, rng);
      break;
  }
  g.rng = rng.state;
  return g;
}

/** Pays for an experiment or a run and puts any machines to work on it. Returns what both of them note about it. */
function book(g: Game, a: Extract<Action, { type: Job }>) {
  const { modality = "text", family, machines } = a;
  const size = sizeOf(a), rent = rentFor(g, size, machines), help = helpFor(g, size, machines);
  Object.assign(g, booked(g, size, machines));
  return { modality, family, size, ...help, rent, effective: effectiveSize(g, size, modality) };
}

/** Copies everything `apply` may change. Entries in the lists are added or replaced, never edited. */
function copy(g: Game): Game {
  return {
    ...g,
    arriving: { ...g.arriving },
    clusters: [...g.clusters],
    centres: [...g.centres],
    contracts: [...g.contracts],
    evidence: [...g.evidence],
    models: [...g.models],
    projects: [...g.projects],
    rivalTechniques: [...g.rivalTechniques],
    products: [...g.products],
    scouting: [...g.scouting],
    tookOff: [...g.tookOff],
    rounds: [...g.rounds],
    headlines: [...g.headlines],
    history: [...g.history],
    board: g.board && { ...g.board },
    run: g.run && { ...g.run, forecasts: [...g.run.forecasts] },
    secret: { ...g.secret, capabilities: [...g.secret.capabilities], run: g.secret.run && { ...g.secret.run } },
  };
}

function forecast(g: Game, rng: Rng, stage: number) {
  const margin = C.forecastMargins[stage - 1]!;
  return { value: g.secret.run!.final + rng.normal(margin), margin };
}

/** Runs the next quarter of the training, then pauses, or finishes the model. */
function advanceRun(g: Game, rng: Rng) {
  const run = g.run!;
  if (run.stage === FORECAST_STAGES) return finishRun(g, rng);
  run.stage += 1;
  run.forecasts.push(forecast(g, rng, run.stage));
  run.spike = g.secret.run!.spikeAt === run.stage;
}

function finishRun(g: Game, rng: Rng) {
  const run = g.run!;
  const { final } = g.secret.run!;
  const score = final + rng.normal(C.finalMargin);
  learnFrom(g, run, "run", score, C.finalMargin);
  const model: Model = { modality: run.modality, family: run.family, score, margin: C.finalMargin, quarter: g.quarter, techniques: run.techniques };
  g.models.push(model);
  g.secret.capabilities.push(final);
  // Each product picks its own model, so a better one goes straight into them.
  const adopted = bestModel(g, run.modality) === model || openProducts(g).some((id) => modelFor(g, id) === model);
  endRun(g, { kind: "finished", score, refund: 0, adopted });
}

/** Adds what a run showed to the evidence, at the size it came to after any rollback. */
function learnFrom(g: Game, run: TrainingRun, kind: Evidence["kind"], reading: number, margin: number) {
  const effective = run.effective * (run.rolledBackAt ? C.rollbackKeeps : 1);
  g.evidence.push({ kind, modality: run.modality, family: run.family, effective, size: run.size, ...(run.byMachines && { byMachines: run.byMachines }), ...(run.byDeal && { byDeal: run.byDeal }), cost: run.rent, reading, margin, quarter: g.quarter });
}

/** Ends a run with no model. All that's left is its last forecast. */
function abandonRun(g: Game, kind: "killed" | "lost", refund: number) {
  const { value, margin } = g.run!.forecasts.at(-1)!;
  g.cash += refund;
  learnFrom(g, g.run!, "unfinished", value, margin);
  endRun(g, { kind, score: null, refund, adopted: false });
}

function endRun(g: Game, result: Omit<RunResult, "run">) {
  g.lastRun = { ...result, run: g.run! };
  g.run = null;
  g.secret.run = null;
}

const hasTakenOff = (g: Game, market: Market) => g.quarter >= (market === g.secret.hotMarket ? g.secret.takeoff : g.secret.secondTakeoff);

/** What there is to be earned from a product this quarter, by every company that sells one, and from any customers bought with a rival. */
export const marketSize = (g: Game, id: ProductId, takenOff: boolean) =>
  C.marketStart * C.marketGrowth ** (g.quarter - 1) * (takenOff ? C.takeoffMultiplier : 1) * PRODUCTS[id].demand * (1 + boughtCustomers(g));

/** The share of a market won by a product this many points ahead of its best rival. */
export const shareAt = (lead: number) => C.maxShare / (1 + Math.exp(-lead / C.shareWidth));

export function productRevenue(g: Game, { id }: Product): number {
  const size = marketSize(g, id, hasTakenOff(g, PRODUCTS[id].market));
  const share = shareAt(trueQuality(g, id) - trueRivalQuality(g, id));
  return size * share * (1 + engineerBoost(spareEngineers(g)));
}

export const quarterRevenue = (g: Game) => g.products.reduce((sum, p) => sum + productRevenue(g, p), 0);

function endQuarter(g: Game, rng: Rng) {
  const wanted: Sales = Object.fromEntries(g.products.map((p) => [p.id, productRevenue(g, p)]));
  const usage = usageNow(g);
  // With too little compute for everyone, each product turns away the same share of its customers. Nothing else comes of it.
  const served = servedShare(g, wanted, usage);
  const short = served < 1, dealSaved = savedByDeal(g, wanted, usage);
  const sales: Sales = short ? Object.fromEntries(g.products.map(({ id }) => [id, wanted[id]! * served])) : wanted;
  g.revenue = quarterRevenue(g) * served;
  // Nothing is said about a market the player isn't in, or scouting would lose its point.
  const selling = MARKETS.filter((m) => g.products.some((p) => PRODUCTS[p.id].market === m));
  g.tookOff.push(...selling.filter((m) => hasTakenOff(g, m) && !g.tookOff.includes(m)));
  // A data centre arrives as the next quarter begins, so whatever this one brought in can go towards it.
  const due = dueAtTheEnd(g);
  const { broken, bring } = keepPromises(g), promising = contractsIn(g).length > 0;
  const own = machineCompute(g) ? machinesBrought(g, wanted, usage) : null;
  if (own || due) enter(g, { cost: upkeep(g) + due, brought: own?.cash });
  g.cash += afterServing(g, wanted, usage) + fromContracts(g) - burn(g) - due;
  g.history.push({
    quarter: g.quarter, revenue: g.revenue, sales, ...(short && { wanted, turnedAway: 1 - served }), saved: savedOnServing(g, wanted, usage),
    ...(own && { brought: own.cash }), ...(own && own.sales > 1e-6 && { keptSales: own.sales }), ...(own && own.fees > 0 && { keptFees: own.fees }),
    ...(dealSaved > 0 && { savedByDeal: dealSaved }), ...(total(wanted) > 0 && { need: needFor(g, wanted, usage), usage }), ...(due && { paidOnArrival: due }), ...(promising && { contracts: bring }), cash: g.cash,
  });
  g.contracts = g.contracts.map((c) => (broken.includes(c) ? { ...c, broken: g.quarter } : c));

  if (g.board && g.quarter >= g.board.due) {
    const met = boardSales(g) >= g.board.target;
    g.board.confidence = Math.min(C.boardConfidence, g.board.confidence + (met ? 1 : -1));
  }
  if (g.cash < 0) g.outcome = "bankrupt";
  else if (g.board && g.board.confidence <= 0) g.outcome = "ousted";
  else if (g.quarter === C.quarters) g.outcome = "finished";
  if (g.outcome) return;

  if (closing(g)) {
    // Its customers and its data centre come over together. The machines' books take the data centre at what it would have cost to build.
    g.centres = withTheirs(g, g.quarter);
    g.buyout = { bought: g.quarter, adds: g.secret.seller.adds };
    enter(g, { cost: centrePrice(C.sellerCentre) });
  }
  // The first ones come back from the factory, and either work or don't.
  if (g.chips) g.chips = g.chips.map((c, i) => (chipsReady(c) === g.quarter + 1 ? { ...c, works: g.secret.chips[i]! < C.chipDesigns[c.design].chance } : c));
  g.quarter += 1;
  g.focus = quarterFocus(g);
  g.gigs = 0;
  g.rented = 0;
  g.researchers += g.arriving.researcher;
  g.engineers += g.arriving.engineer;
  g.arriving = { researcher: 0, engineer: 0 };
  g.headlines.unshift({ quarter: g.quarter, text: headlineFor(g.quarter, rng, g.headlines.map((h) => h.text)) });
  for (const t of EARLY_TECHNIQUE_IDS.filter((t) => g.secret.adoptions[t] === g.quarter)) {
    g.rivalTechniques.push(t);
    g.headlines.unshift({ quarter: g.quarter, text: adoptionHeadline(t) });
  }
  for (const m of openModalities(g)) {
    if (m !== "text" && settingsOf(m).opens === g.quarter) g.headlines.unshift({ quarter: g.quarter, text: openingHeadline(m) });
  }
  if (g.quarter === C.sharedFrom) g.headlines.unshift({ quarter: g.quarter, text: SHARED_OPENS });
  if (g.quarter === PRODUCTS.agents.opens) g.headlines.unshift({ quarter: g.quarter, text: AGENTS_ARRIVE });
  const shortage = shortageSoFar(g);
  if (shortage?.from === g.quarter) g.headlines.unshift({ quarter: g.quarter, text: SHORTAGE_STARTS });
  if (shortage?.until === g.quarter) g.headlines.unshift({ quarter: g.quarter, text: SHORTAGE_ENDS });
  if (g.quarter === C.limitNotice) g.headlines.unshift({ quarter: g.quarter, text: limitHeadline() });
}
