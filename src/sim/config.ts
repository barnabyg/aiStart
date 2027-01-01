/** Every tunable number in the prototype. Money is in thousands of dollars, and compute in what a thousand dollars rented in Q1 2017. */

export const FAMILIES = ["Recurrent", "Convolutional", "Attention"] as const;
export type Family = (typeof FAMILIES)[number];

export const MARKETS = ["Enterprise", "Consumer"] as const;
export type Market = (typeof MARKETS)[number];

/** `base` is capability at a size of 50; `slope` is the gain per doubling of size. */
export const PROFILES = {
  scaler: { base: 5, slope: 9 },
  steady: { base: 15, slope: 5 },
  plateau: { base: 22, slope: 3 },
} as const;
export type Profile = keyof typeof PROFILES;

export interface ProductSettings {
  name: string;
  market: Market;
  /** Relative to the API. */
  demand: number;
  /** The first quarter anyone can sell it, if that's later than its modality opens. */
  opens?: number;
  /** How many times the usual compute its customers take for the same sales. What serving them costs in money is as usual. */
  compute?: number;
}

/** What you can sell. */
export const PRODUCTS = {
  api: { name: "API", market: "Enterprise", demand: 1 },
  chat: { name: "Chat", market: "Consumer", demand: 1 },
  cli: { name: "Command line coding", market: "Enterprise", demand: 0.4 },
  gui: { name: "GUI coding", market: "Consumer", demand: 0.4 },
  image: { name: "Image generator", market: "Consumer", demand: 0.7 },
  voice: { name: "Voice assistant", market: "Consumer", demand: 0.5 },
  studio: { name: "Video studio", market: "Enterprise", demand: 1.5 },
  agents: { name: "Agents", market: "Enterprise", demand: 1.2, opens: 29, compute: 3 },
} as const satisfies Record<string, ProductSettings>;
export type ProductId = keyof typeof PRODUCTS;
export const PRODUCT_IDS = Object.keys(PRODUCTS) as ProductId[];

export interface ModalitySettings {
  name: string;
  /** The first quarter you can work on it. */
  opens: number;
  /** The best rival's capability in that quarter, and what it gains each quarter after. */
  frontierStart: number;
  frontierGrowth: number;
  /** How many times text's compute it takes to get as far. */
  trainingCost: number;
  /** What its models can be sold as. Every product belongs to one modality. */
  products: readonly ProductId[];
  /** Points that its best model adds to products of other modalities while it's level with the best rival or better. */
  lifts: Partial<Record<ProductId, number>>;
}

/** The kinds of thing a model can make. The keys also serve as adjectives, as in "an image model". */
export const MODALITIES = {
  text: { name: "Text", opens: 1, frontierStart: 16, frontierGrowth: 1.5, trainingCost: 1, products: ["api", "chat", "cli", "gui", "agents"], lifts: {} },
  image: { name: "Images", opens: 17, frontierStart: 10, frontierGrowth: 3, trainingCost: 1, products: ["image"], lifts: { chat: 3, gui: 3 } },
  audio: { name: "Audio", opens: 21, frontierStart: 10, frontierGrowth: 3, trainingCost: 1, products: ["voice"], lifts: { chat: 3 } },
  video: { name: "Video", opens: 25, frontierStart: 10, frontierGrowth: 3, trainingCost: 3, products: ["studio"], lifts: {} },
} as const satisfies Record<string, ModalitySettings>;
export type Modality = keyof typeof MODALITIES;
export const MODALITY_IDS = Object.keys(MODALITIES) as Modality[];

/** How strong a technique can be, in capability points at full effect, and how many of the techniques are dealt it. */
export const STRENGTHS = {
  breakthrough: { points: 10, count: 1 },
  solid: { points: 5, count: 4 },
  deadEnd: { points: 1, count: 1 },
} as const;
export type Strength = keyof typeof STRENGTHS;

export interface TechniqueSettings {
  name: string;
  /** The share of its points each product gets. A product left out gets none. */
  helps: Partial<Record<ProductId, number>>;
  blurb: string;
  /** Whether your products get its points only while they run at high reasoning effort. */
  highEffortOnly: boolean;
  /** Whether it has to be trained into a model, or works for the whole company once it's finished. */
  inModels: boolean;
}

/**
 * What you can research. The order decides how strengths are dealt, so moving or adding a
 * technique changes what a seed produces.
 */
export const TECHNIQUES = {
  feedback: {
    name: "Learning from feedback",
    helps: { api: 0.5, chat: 1, gui: 0.5 },
    blurb: "People mark its answers. It learns to want the marks.",
    highEffortOnly: false,
    inModels: true,
  },
  context: {
    name: "Longer context",
    helps: { api: 0.5, cli: 1, gui: 0.5, agents: 0.5 },
    blurb: "It remembers the start of the document by the time it reaches the end.",
    highEffortOnly: false,
    inModels: true,
  },
  reasoning: {
    name: "Reasoning effort",
    helps: { api: 0.5, chat: 0.5, cli: 1, gui: 0.5, agents: 0.5 },
    blurb: "It thinks before it speaks. Few of us can say the same.",
    highEffortOnly: true,
    inModels: true,
  },
  tools: {
    name: "Tool use",
    helps: { cli: 0.5, gui: 1, agents: 1 },
    blurb: "It can press the buttons itself.",
    highEffortOnly: false,
    inModels: true,
  },
  serving: {
    name: "Efficient serving",
    helps: {},
    blurb: "The same answers from fewer machines.",
    highEffortOnly: false,
    inModels: false,
  },
  training: {
    name: "Efficient training",
    helps: {},
    blurb: "It learns as much from less homework.",
    highEffortOnly: false,
    inModels: false,
  },
  shared: {
    name: "Shared foundations",
    helps: {},
    blurb: "Having read about cats, it can nearly draw one.",
    highEffortOnly: false,
    inModels: false,
  },
} as const satisfies Record<string, TechniqueSettings>;
export type TechniqueId = keyof typeof TECHNIQUES;
export const TECHNIQUE_IDS = Object.keys(TECHNIQUES) as TechniqueId[];

/** The techniques there are from the start. Their strengths are dealt between them, and rivals adopt them all. Shared foundations comes later, and its strength is dealt by itself. */
export type EarlyTechniqueId = Exclude<TechniqueId, "shared">;
export const EARLY_TECHNIQUE_IDS = TECHNIQUE_IDS.filter((t): t is EarlyTechniqueId => t !== "shared");

/** The techniques that work for the whole company instead of going into models. Each does something of its own, so what differs is kept in maps by these. */
export type CompanyWide = { [T in TechniqueId]: (typeof TECHNIQUES)[T]["inModels"] extends false ? T : never }[TechniqueId];
export const isCompanyWide = (t: TechniqueId): t is CompanyWide => !TECHNIQUES[t].inModels;

/** The products that write software. */
export const CODING: ProductId[] = ["cli", "gui"];

/** What one model must have before a product can run on it. A product left out runs on any model. */
export const NEEDS: Partial<Record<ProductId, { techniques: readonly TechniqueId[]; score: number }>> = {
  cli: { techniques: ["tools"], score: 25 },
  gui: { techniques: ["tools"], score: 30 },
  agents: { techniques: ["tools", "reasoning"], score: 55 },
};

export const CONFIG = {
  /** How long the game lasts. Everything that names the last year or the number of years follows this. */
  quarters: 40,
  focus: 3,
  startCash: 1000,
  startResearchers: 2,
  startEngineers: 1,

  researcherSalary: 45,
  engineerSalary: 40,
  overhead: 20,
  /** How much further each researcher makes compute go, beyond the starting two. */
  researcherBoost: 0.1,
  /** Extra revenue from each engineer beyond one per product, up to `engineerBoostCap`. */
  engineerBoost: 0.25,
  engineerBoostCap: 0.5,

  // Every margin is a typical error: about two readings in three land inside it.
  /** The smallest experiment. */
  testMinSize: 30,
  testMargin: 2,

  /** The smallest run. */
  trainMinSize: 200,
  runVariation: 3,
  forecastMargins: [8, 5, 3],
  finalMargin: 2,
  /** How likely a run is to spike when it's up to `safeLeap` times the biggest size so far. */
  spikeChance: 0.3,
  safeLeap: 2,
  /** The same at `wildLeap` times or more. In between it rises evenly with each doubling. */
  spikeChanceMost: 0.5,
  wildLeap: 16,
  rollbackKeeps: 0.5,
  pushOnSurvival: 0.5,
  /** The share of a run's unspent rent that comes back if it's killed. What the player reads says "half". */
  killReturns: 0.5,
  /** A run bets the company when it takes at least this share of the cash and leaves less than this many quarters of runway. */
  betShare: 0.5,
  betRunway: 2,
  /** What the likely score takes a doubling of size to gain until evidence says otherwise, and the margin on that. */
  likelyGain: 6,
  likelyGainMargin: 3,

  /** How much cheaper compute gets each quarter, as a share of its price. It starts at 1. */
  computePriceFall: 0.02,
  /** How many times its usual price compute costs in the one shortage of the game, and how many quarters that lasts. What the player reads says "double". */
  shortagePrice: 2,
  shortageQuarters: 4,
  /** The quarters in which it can start: Q1 2020 to Q4 2022. */
  shortageEarliest: 13,
  shortageLatest: 24,

  /** What a cluster of machines costs to buy, which a shortage raises as it does rents, and to run each quarter from when it arrives. */
  clusterPrice: 1000,
  clusterUpkeep: 50,
  /** The compute it gives in its first quarter, and the share of that it loses each quarter after. */
  clusterCompute: 250,
  clusterAgeing: 0.05,
  /** The share of the normal price that a new cluster sells for. It falls with the cluster's compute, and a shortage doesn't raise it. */
  resaleShare: 0.4,

  /** The sizes a data centre comes in, which is the compute it gives in its first quarter. It ages as a cluster does, and sells for the same share of its price. */
  centreSizes: [2500, 5000, 10000],
  /** What each unit of that costs to build, half when it's ordered and half when it arrives, and to run each quarter from then on. */
  centrePrice: 4.5,
  centreUpkeep: 0.1,
  /** The first quarter in which one can be ordered, Q1 2023, and how many quarters it takes to arrive. */
  centreFrom: 25,
  centreDelay: 4,

  /** The stages a headquarters is built in and what each costs, and the first quarter in which one can be started, Q1 2024. Each opens the quarter after it's paid for. */
  headquarters: [{ name: "lobby", price: 6000 }, { name: "laboratories", price: 9000 }, { name: "roof garden", price: 12000 }],
  headquartersFrom: 29,
  /** How much further every experiment and run goes for each stage that's open, whoever and whatever else helps, and what each costs to run a quarter. */
  headquartersBoost: 0.3,
  headquartersUpkeep: 200,
  /** The share of its price that it counts for in the final score. What the player reads says "half". */
  headquartersKeeps: 0.5,

  /** The one struggling rival that comes up for sale, and the first and last quarters it can: Q3 2024 to Q4 2025. It stays on offer for so many. */
  sellerName: "Gosling Labs",
  sellerEarliest: 31,
  sellerLatest: 36,
  sellerWaits: 2,
  sellerPrice: 45000,
  /** The compute its data centre gives, which is one of the sizes you could build. */
  sellerCentre: 2500,
  /** The least and most that its customers can add to what everything you sell could earn, and the share of them that leaves each quarter after the first. */
  sellerAdds: [0, 0.6],
  sellerLeaves: 0.1,
  /** What it costs to look through its books, and how far out what they say of that can be. */
  booksCost: 1000,
  booksMargin: 0.08,

  /** What designing chips of your own costs, the first quarter in which you can, Q1 2024, and how many quarters it takes. */
  chipsPrice: 20000,
  chipsFrom: 29,
  chipsDelay: 4,
  /** How likely each design is to work, and how much more compute every machine you own then gives. */
  chipDesigns: { safe: { chance: 1, boost: 0.6 }, bold: { chance: 0.5, boost: 1.5 } },

  /** The first quarter in which there's only so much compute to go round: Q1 2023. What customers use is counted from then on, and grows. */
  usageFrom: 25,
  /** How much more compute the same sales take each quarter after that. Each game is dealt one of these. */
  usageRates: [0.06, 0.1, 0.14],
  /** The most compute a company can rent in that first quarter, for training and customers together, and how much that grows each quarter after. */
  rentLimit: 8000,
  rentLimitGrowth: 0.03,
  /** The quarter in which the news says so: Q1 2022. */
  limitNotice: 21,

  /** The one deal a cloud giant offers, and the first quarter it does: Q1 2024. This much compute a quarter for this many quarters, starting the quarter after, for this share of the company. */
  dealFrom: 29,
  dealCompute: 4000,
  dealQuarters: 6,
  dealShare: 0.08,

  /** The first quarter in which a big customer offers a contract, Q1 2023. There's one in every quarter from then on. */
  offersFrom: 25,
  /** The least and most of what each can be: the compute it wants, as a share of what can be rented; what it pays a quarter for each unit of that, however cheap renting gets; the score it wants, next to the best rival's; and the quarters it lasts. */
  offerSize: [0.15, 0.45],
  offerPrice: [0.62, 1.85],
  offerScore: [-15, 5],
  offerQuarters: [2, 4],
  /** No fee is more than this share of what the company's products could have sold last quarter. A bigger offer comes in smaller, at the same price. */
  offerCap: 0.25,
  /** How many quarters' fees it costs to break one. */
  breakFees: 2,

  /** One step of a project. */
  researchCost: 50,
  researchSteps: 3,
  /** The reading after each step. The last step gives none. */
  researchMargins: [1.5, 1],
  /** The first quarter in which shared foundations can be researched, Q1 2022, and what one step of it costs. */
  sharedFrom: 21,
  sharedCost: 2000,
  researchersPerProject: 2,
  updateCost: 100,

  /** The quarters in which rivals can adopt a technique: Q2 2018 to Q4 2020. */
  adoptionEarliest: 6,
  adoptionLatest: 16,
  /** How much of a product's share of a technique rivals get, next to what yours could. */
  rivalShare: 0.5,
  /** How much of the usual price a step costs once rivals have the technique. */
  adoptedStepCost: 0.5,

  /** How many modalities a company can sell in before it's spread thin, and the quality that each one beyond them costs everything it sells. */
  easyModalities: 2,
  spreadCost: 6,

  launchCost: 60,
  scoutCost: 20,
  scoutAccuracy: 0.75,
  consultFee: 90,

  marketStart: 350,
  marketGrowth: 1.05,
  maxShare: 0.5,
  shareWidth: 10,
  servingCost: 0.25,
  /** What efficient serving cuts it to, by how strong the technique is. */
  servingCostWith: { breakthrough: 0.1, solid: 0.15, deadEnd: 0.23 } satisfies Record<Strength, number>,
  /** How much further efficient training makes every experiment and run go, by how strong the technique is. */
  runsFurtherWith: { breakthrough: 0.75, solid: 0.35, deadEnd: 0.05 } satisfies Record<Strength, number>,
  /** The share of what text's techniques are worth that shared foundations gives products of other modalities, by how strong it is. */
  carriesOverWith: { breakthrough: 0.8, solid: 0.4, deadEnd: 0.05 } satisfies Record<Strength, number>,
  /** Added to a product's serving cost while it runs at high reasoning effort. */
  highEffortCost: 0.1,
  takeoffMultiplier: 3,
  /** The quarters in which the first market can take off: Q4 2018 to Q2 2020. */
  takeoffEarliest: 8,
  takeoffLatest: 14,
  /** The same for the other market: Q1 2022 to Q4 2023. */
  secondTakeoffEarliest: 21,
  secondTakeoffLatest: 28,

  valuationBase: 3000,
  valuationPerRevenue: 12,
  valuationPerLead: 250,
  leadOffset: 8,
  maxRaiseShare: 0.5,
  rounds: 3,
  /** The fewest quarters from one round to the next. */
  roundGap: 6,
  /** The round that pays for managers, and the focus they add from the quarter after it. */
  managersRound: 2,
  managersFocus: 1,

  boardGrace: 4,
  boardMinTarget: 150,
  /** How many times its revenue at the raise the board expects once the grace is over. */
  boardGrowth: 1.5,
  boardConfidence: 3,
};

/** The designs there are for chips of your own, the surest first. */
export type ChipDesign = keyof typeof CONFIG.chipDesigns;
export const CHIP_DESIGNS = Object.keys(CONFIG.chipDesigns) as ChipDesign[];

/**
 * Median scores that the end screen measures the player against, from `npm run balance`.
 * Refresh them after any tuning; the balance tests fail if they drift.
 */
export const SCORES_TO_BEAT = {
  /** "Only consults" */
  safe: 3400,
  /** "Experiments at two sizes" */
  careful: 179652,
  /** "Knows the answer" */
  knowing: 242768,
};
