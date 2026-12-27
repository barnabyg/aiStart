/** Every tunable number in the prototype. Money is in thousands of dollars. */

export const FAMILIES = ["Recurrent", "Convolutional", "Attention"] as const;
export type Family = (typeof FAMILIES)[number];

export const MARKETS = ["Enterprise", "Consumer"] as const;
export type Market = (typeof MARKETS)[number];

/** `base` is capability at a $50k run; `slope` is the gain per doubling of budget. */
export const PROFILES = {
  scaler: { base: 5, slope: 9 },
  steady: { base: 14, slope: 6 },
  plateau: { base: 22, slope: 3 },
} as const;
export type Profile = keyof typeof PROFILES;

/** What you can sell. `demand` is relative to the API. */
export const PRODUCTS = {
  api: { name: "API", market: "Enterprise", demand: 1 },
  chat: { name: "Chat", market: "Consumer", demand: 1 },
} as const satisfies Record<string, { name: string; market: Market; demand: number }>;
export type ProductId = keyof typeof PRODUCTS;
export const PRODUCT_IDS = Object.keys(PRODUCTS) as ProductId[];

export const CONFIG = {
  quarters: 16,
  focus: 3,
  startCash: 1000,
  startResearchers: 2,
  startEngineers: 1,

  researcherSalary: 45,
  engineerSalary: 40,
  overhead: 20,
  /** Extra budget effect from each researcher beyond the starting two. */
  researcherBoost: 0.1,
  /** Extra revenue from each engineer beyond one per product, up to `engineerBoostCap`. */
  engineerBoost: 0.25,
  engineerBoostCap: 0.5,

  // Every margin is a typical error: about two readings in three land inside it.
  testMinBudget: 30,
  testMargin: 2,

  trainMinBudget: 200,
  runVariation: 3,
  forecastMargins: [8, 5, 3],
  finalMargin: 2,
  spikeChance: 0.25,
  rollbackKeeps: 0.6,
  pushOnSurvival: 0.5,

  launchCost: 60,
  scoutCost: 20,
  scoutAccuracy: 0.75,
  consultFee: 90,

  frontierStart: 16,
  frontierGrowth: 2.3,
  marketStart: 350,
  marketGrowth: 1.05,
  maxShare: 0.5,
  shareWidth: 6,
  servingCost: 0.25,
  takeoffMultiplier: 4,
  takeoffEarliest: 8,
  takeoffLatest: 14,

  valuationBase: 3000,
  valuationPerRevenue: 12,
  valuationPerLead: 250,
  leadOffset: 8,
  maxRaiseShare: 0.5,

  boardGrace: 4,
  boardMinTarget: 150,
  boardConfidence: 3,
};
