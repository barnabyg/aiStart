import "./styles.css";
import { CHIP_DESIGNS, CONFIG as C, FAMILIES, isCompanyWide, MARKETS, MODALITIES, NEEDS, PRODUCT_IDS, PRODUCTS, SCORES_TO_BEAT, TECHNIQUES } from "../sim/config.ts";
import type { ChipDesign, Family, Market, Modality, ProductId, TechniqueId } from "../sim/config.ts";
import {
  apply, arrivedCentres, baseServingCost, bestModel, blocked, boardTargetIfRaised, burn, clusterPrice, comingCentres, consultFee, consultIncome, dealOnOffer, effectiveSize, engineerBoost, everSold, feesPaid, finalScore,
  FOCUS_COST, frontierAt, fullShare, isFinished, machineCompute, machinesUnusable, matchesRival, missingFor, modalityOf, modelTechniques, moreToLaunch, newGame, nextProject, nothingToScout, offerNow, onSale, openTechniques, pastItsUse, projectLimit,
  projectOf, quality, quarterFocus, rentFor, rivalQuality, rivalsHave, roundClosed, runway, servingCost, spareEngineers, spareNextQuarter, stagesOpen, stakeAfterRaise,
  stepCost, unsold, updateAdds, valuation,
} from "../sim/game.ts";
import type { Action, Effort, Game, Job, Model, Product, Role } from "../sim/game.ts";
import { inWords, yearOf } from "../sim/words.ts";
import { acquireBlurb, acquiredNews, acquireLabel, acquireLine, booksNews, buyoutInClosing, canAcquire, canInspect, inspectBlurb, inspectLabel, inspectLine, sellerNews, sellerTruth, theirsNews } from "./buyout.ts";
import { canChips, chipsBlurb, chipsButton, chipsFailedNews, chipsInClosing, chipsLabel, chipsLine, chipsTruth, chipsWorkNews, designingNews } from "./chips.ts";
import { arrivedNews, buildLabel, buildLine, canBuild, centreInClosing, centreLabel, orderedNews, paidLine, soldCentreNews, whatOrderingLeaves } from "./centres.ts";
import { evidenceBoard, evidenceTable, legend, marker, revenueChart } from "./charts.ts";
import { Cinema } from "./cinema.ts";
import { compute, lastYear, listed, money, people, percent, pips, quarterName, quarters, score, yearsLong } from "./format.ts";
import { brokenNews, canSign, contractLine, contractNews, contractsTruth, feesInScore, feesLeft, feesLines, investorsIgnore, offerBlurb, offerTerms, promiseInClosing, servedNews } from "./contracts.ts";
import { engineersLine } from "./engineers.ts";
import { researchersLine } from "./researchers.ts";
import { canHeadquarters, headquartersBlurb, headquartersInClosing, headquartersInScore, headquartersLabel, headquartersLine, headquartersNews, openedNews, whatHeadquartersLeaves } from "./headquarters.ts";
import { likelyFigures, likelyWords } from "./likely.ts";
import { boughtNews, buyLine, keptNews, machinesInScore, machinesTruth, noNeed, onRun, savingOn, soldNews, whatBuyingLeaves, whyBusy } from "./machines.ts";
import { captionFor, cuesFor, GALLERY, schedule } from "./milestones.ts";
import type { Cue } from "./milestones.ts";
import { againstRivals, boardViews, choices, countsAsLine, experimentAdvice, liftLine, modelWord, onWhat, openingNews, profileTruths, rivalGains, spreadLine, spreadWarning } from "./modalities.ts";
import { dealOver, offerLine, signedNews } from "./deal.ts";
import { count, Live, still } from "./motion.ts";
import { describeRoom, machineRoom, Office, officeFor, roomFor } from "./office.ts";
import { biggestRaise, optionsAfterRun, sizeNear, sizesFor } from "./options.ts";
import { leaves, rentLine, rentWords, trainLabel, unfinishedNews, whatItLeaves } from "./runs.ts";
import { sceneFor } from "./scenes.ts";
import { clusterPriceNote, priceNote, shortageRule, shortageTruth } from "./shortage.ts";
import { takeoffBrief, takeoffNews, takeoffNote, takeoffRule, takeoffTruths } from "./takeoffs.ts";
import { companyNote, dealLine, effectLine, neededLine, readingMeans, rivalIsGuess, servingLine, techniqueBoard, techniqueChoice, techniqueTruths } from "./techniques.ts";
import { Theatre } from "./theatre.ts";
import { appetiteLine, computeView, signingTurnsAway, turnedAwayNews, turnedAwayTruth, turnsAway, turnsAwayWords, usageTruth } from "./usage.ts";

type Pick = keyof typeof FOCUS_COST;

const ACTIONS: { id: Pick; name: string; blurb: string }[] = [
  { id: "test", name: "Experiment", blurb: "Try an architecture small first" },
  { id: "train", name: "Train", blurb: "Commit to a full run for a model" },
  { id: "research", name: "Research", blurb: "Develop a technique for your models" },
  { id: "update", name: "Update", blurb: "Add techniques to your text model" },
  { id: "launch", name: "Launch", blurb: "Turn your models into something to sell" },
  { id: "scout", name: "Scout", blurb: "Ask which market takes off first" },
  { id: "consult", name: "Consult", blurb: "Rent out your time for quick cash" },
  { id: "hire", name: "Hire", blurb: "Add a researcher or an engineer" },
  { id: "buy", name: "Buy", blurb: "Own machines to train or serve" },
  { id: "build", name: "Build", blurb: "A data centre, a year from now" },
  { id: "deal", name: "Cloud deal", blurb: "Compute for part of the company" },
  { id: "sign", name: "Sign", blurb: "Promise compute to a big customer" },
  { id: "headquarters", name: "Office", blurb: "A headquarters, in three stages" },
  { id: "inspect", name: "Audit", blurb: inspectBlurb },
  { id: "acquire", name: "Buyout", blurb: "A rival that has run out of money" },
  { id: "chips", name: "Chips", blurb: "Make your machines do more" },
  { id: "raise", name: "Raise", blurb: "Sell part of the company for cash" },
];

/** The actions there are to choose from now. Most are always there, but an offer is only while it lasts. */
const actionsNow = () => ACTIONS.filter(({ id }) => (id === "deal" ? dealOnOffer(game) : id === "build" ? canBuild(game) : id === "sign" ? canSign(game) : id === "headquarters" ? canHeadquarters(game) : id === "inspect" ? canInspect(game) : id === "acquire" ? canAcquire(game) : id === "chips" ? canChips(game) : true));

document.title = `AI Start: ${yearOf(1)}–${lastYear()}`;

const app = document.querySelector<HTMLElement>("#app")!;
const modal = document.querySelector<HTMLDialogElement>("#modal")!;
const tip = document.querySelector<HTMLElement>("#tip")!;

const askedSeed = Number(new URLSearchParams(location.search).get("seed") || NaN);
const randomSeed = () => Math.floor(Math.random() * 1e9);

let game: Game;
let theatre: Theatre | null = null;
/** The state last drawn on the desk, so the next drawing can animate from it. */
let shown: Game | null = null;
let office: Office | null = null;
/** Where the keyboard returns to when the control it was on has gone. */
let place = "";
/** Cut-scenes already earned this game, those about to play, and those held back so that they don't pile up. */
let seen = new Set<Cue["id"]>();
let queue: Cue[] = [];
let waiting: Cue[] = [];
let ui: {
  open: Pick | null;
  /** What to experiment with or train, and what the evidence board and the details under the comparison with rivals are about. */
  modality: Modality;
  family: Family;
  test: number;
  train: number;
  /** Whether the player has put their machines on the next experiment or run, or left them on customers. Until they say, they go wherever saves more. */
  machines: Partial<Record<Job, boolean>>;
  technique: TechniqueId;
  product: ProductId;
  /** The product whose Retire button is open, waiting for a yes. */
  retiring: ProductId | null;
  /** The product whose reasoning effort is open. Only one of these two is open at a time. */
  tuning: ProductId | null;
  /** The product shown in full, once there are so many that each gets a single line. */
  managing: ProductId | null;
  /** Whether the control that sells machines is open, waiting for a yes. */
  selling: boolean;
  /** The same for the one that sells data centres. Only one of these two is open at a time. */
  sellingCentre: boolean;
  /** The size of data centre to order. */
  centre: number;
  /** The design of chips to pay for. */
  chips: ChipDesign;
  role: Role;
  raise: number;
  /** What the evidence board shows. */
  board: "architectures" | "techniques";
  table: boolean;
  /** Whether the group of actions that are past their use is unfolded. */
  past: boolean;
  notice: string;
  /** Keeps the notice above the list while the action that gave it is still open. Otherwise it scrolls with the list, to leave room for an open action. */
  pinned: boolean;
};

function start(seed: number) {
  game = newGame(seed);
  theatre = null;
  shown = null;
  place = "";
  if (office) office.reset(game);
  else office = new Office(game);
  seen = new Set();
  queue = [];
  waiting = [];
  ui = { open: null, modality: "text", family: "Recurrent", test: 50, train: 400, machines: {}, technique: "feedback", product: "api", retiring: null, tuning: null, managing: null, selling: false, sellingCentre: false, centre: C.centreSizes[0]!, chips: "safe", role: "engineer", raise: 1000, board: "architectures", table: false, past: false, notice: "", pinned: false };
  render();
}

// --- Choosing an action ---------------------------------------------------------------

/** Whether machines can help to pay for a size, which they can unless the player has kept them on customers. */
const helping = (kind: Job) => !machinesUnusable(game) && ui.machines[kind] !== false;

/** The sizes on the slider. They go as far as cash and machines will. */
const offered = (kind: Job) => {
  const list = sizesFor(game, kind, helping(kind));
  return list.length ? list : [kind === "test" ? C.testMinSize : C.trainMinSize];
};

const chosenSize = (kind: Job) => sizeNear(game, kind, helping(kind), ui[kind]);

/** Whether the player's machines will work on what's chosen. */
const usesMachines = (kind: Job, size = chosenSize(kind)) => onRun(game, size, ui.machines[kind]);

const chosenRent = (kind: Job) => rentFor(game, chosenSize(kind), usesMachines(kind));

const chosenRaise = () => Math.min(ui.raise, biggestRaise(game));

/** The product picked for launch, or the first that isn't on sale if that one already is. */
const chosenProduct = () => (onSale(game, ui.product) ? unsold(game)[0] ?? ui.product : ui.product);

function chosenAction(id: Pick): Action {
  switch (id) {
    case "test": case "train": return { type: id, modality: ui.modality, family: ui.family, size: chosenSize(id), ...(usesMachines(id) && { machines: true }) };
    case "research": return { type: id, technique: ui.technique };
    case "launch": return { type: id, product: chosenProduct() };
    case "hire": return { type: id, role: ui.role };
    case "raise": return { type: id, amount: chosenRaise() };
    case "build": return { type: id, size: ui.centre };
    case "chips": return { type: id, design: ui.chips };
    default: return { type: id };
  }
}

const radios = (name: string, options: readonly string[], value: string, label = (o: string) => o) =>
  `<div class="radios ${name}">${options.map((o) => `<label><input type="radio" name="${name}" value="${o}" id="${name}-${o}" ${o === value ? "checked" : ""}/><span>${label(o)}</span></label>`).join("")}</div>`;

const familyLabel = (f: string) => `<svg width="14" height="14" aria-hidden="true">${marker(f as Family, 7, 7, 4.5)}</svg>${f}`;

const productLabel = (id: string) => {
  const { name, market } = PRODUCTS[id as ProductId];
  const missing = missingFor(game, id as ProductId);
  return `<b>${name}</b> <small>for ${market}</small>${missing ? `<small class="missing">${missing}</small>` : ""}`;
};

/** How a slider's setting is read out. For a run that includes its likely score and chance of a spike, which change as it moves. */
function spoken(kind: Job, size: number) {
  const machines = usesMachines(kind, size);
  const rent = rentFor(game, size, machines);
  return `${compute(size)}, ${rent ? `${money(rent)} to rent` : "no rent"}${machines ? ", using your machines" : ""}${kind === "test" ? "" : `, ${likelyWords(game, ui.family, size, ui.modality)}`}${turnsAwayWords(game, size)}`;
}

/** The choice of what the player's machines do, with what each would save. It needs only a line, and isn't there for anyone without machines. */
function machineChoice(kind: Job) {
  if (machinesUnusable(game)) return whyBusy(game) && `<p class="quiet">${whyBusy(game)}</p>`;
  const size = chosenSize(kind), moot = noNeed(game, size);
  if (moot) return `<p class="quiet">${moot}</p>`;
  return `<div role="radiogroup" aria-label="Your machines">${radios("job", ["run", "customers"], usesMachines(kind) ? "run" : "customers", (job) => savingOn(game, size, job === "run"))}</div>`;
}

/** What a size costs, where the price is going, and what the size would do to customers, all close enough to the slider to be seen while it moves. */
const rentLines = (kind: Job) => {
  const starves = turnsAway(game, chosenSize(kind));
  return `<p>${rentLine(game, chosenSize(kind), usesMachines(kind))}</p><p class="quiet price">${priceNote(game, game.quarter > 1 && chosenRent(kind) > 0)}</p>${starves && `<p class="served">${starves}</p>`}`;
};

function sizeSlider(kind: Job) {
  const list = offered(kind);
  return `<label class="slider"><span>Size</span>
    <input type="range" id="size" data-slider="${kind}" min="0" max="${list.length - 1}" value="${list.indexOf(chosenSize(kind))}" aria-valuetext="${spoken(kind, chosenSize(kind))}"/>
    <output id="amount">${compute(chosenSize(kind))}</output></label><div id="job">${machineChoice(kind)}</div><div id="rent">${rentLines(kind)}</div>${kind === "train" ? `<div class="likely" id="likely">${likelyFigures(game, ui.family, chosenSize(kind), ui.modality)}</div>` : ""}`;
}

/** What the open action will do, in numbers. Refreshed as sliders move. */
function consequence(id: Pick): string {
  const after = (cost: number) => leaves(game, cost);
  switch (id) {
    case "test": return `Reads capability to about ±${C.testMargin}. ${countsAsLine(game, ui.modality, chosenSize("test"))} ${bestModel(game, ui.modality) ? "Your current model won't change. " : ""}${whatItLeaves(game, chosenSize("test"), usesMachines("test"), "test")}`;
    case "train": {
      const included = modelTechniques(game, ui.modality);
      const lifts = matchesRival(game, ui.modality) ? "" : liftLine(game, ui.modality);
      const size = chosenSize("train");
      return `${included.length ? `The model will include ${techniqueNames(included)}. ` : ""}${countsAsLine(game, ui.modality, size)} ${lifts && `${lifts} `}${whatItLeaves(game, size, usesMachines("train"))}`;
    }
    case "research": return isFinished(game, ui.technique) ? `Finished. ${finishedNote(ui.technique)}` : `${nextStep(ui.technique)} ${after(stepCost(game, ui.technique))}`;
    case "update": {
      const model = bestModel(game);
      if (!model) return "Techniques need a model to go into.";
      const adds = updateAdds(game);
      if (!adds.length) return modelTechniques(game).length ? `Your ${modelName(model)} has everything you can add so far.` : "Finish a technique that goes into models, and you can add it here.";
      return `Adds ${techniqueNames(adds)} to your ${modelName(model)}. ${updateGains(adds)} Its benchmark score won't change. ${after(C.updateCost)}`;
    }
    case "launch": {
      if (!unsold(game).length) return "Everything you can sell is on sale.";
      const spare = spareEngineers(game);
      const [now, then] = [engineerBoost(spare), engineerBoost(spare - 1)];
      const less = game.products.length && spare > 0 && then < now ? ` Using a spare engineer cuts the boost to all your revenue from ${percent(now)} to ${percent(then)}.` : "";
      const needs = NEEDS[chosenProduct()];
      return `Costs ${money(C.launchCost)} and needs an engineer of its own.${less} ${spreadWarning(game, chosenProduct())} ${appetiteLine(chosenProduct())} Better ${modelWord(game, modalityOf(chosenProduct()))}s go live automatically${needs ? `, if they have ${techniqueNames([...needs.techniques])} too` : ""}.`;
    }
    case "scout": return nothingToScout(game) ?? `Costs ${money(C.scoutCost)}. Says which market takes off first, and is right about three times in four.`;
    case "consult": return `Earns ${money(consultFee(game))} now. Another gig this quarter would pay half that.`;
    case "hire": return ui.role === "researcher"
      ? `${money(C.researcherSalary)} a quarter. Makes the compute for every experiment and run go ${percent(C.researcherBoost)} further.${researcherUse()}`
      : `${money(C.engineerSalary)} a quarter. ${engineerUse()}`;
    case "buy": return `${buyLine(game)} ${whatBuyingLeaves(game)}`;
    case "build": return `${buildLine(game, ui.centre)} ${whatOrderingLeaves(game, ui.centre)}`;
    case "headquarters": return `${headquartersLine(game)} ${whatHeadquartersLeaves(game)}`;
    case "inspect": return inspectLine(game);
    case "acquire": return acquireLine(game);
    case "chips": return chipsLine(game, ui.chips);
    case "deal": return offerLine(game);
    case "sign": return `${contractLine(game)} ${offerNow(game) ? signingTurnsAway(game) : ""}`;
    case "raise": {
      if (roundClosed(game)) {
        const past = listed(game.rounds.map((r) => `${money(r.amount)} in ${quarterName(r.quarter)}`));
        return `You raised ${past}, and own ${percent(game.stake)} of the company.${pastItsUse(game, "raise") ? ` ${roundClosed(game)}` : ""}`;
      }
      const amount = chosenRaise();
      const round = game.rounds.length + 1;
      const due = game.quarter + C.boardGrace;
      return `Round ${round} of ${C.rounds}. You'd keep ${percent(stakeAfterRaise(game, amount))} of the company.
        ${due > C.quarters ? "The game ends before the board would hold you to a new target." : `From ${quarterName(due)}, the board expects ${money(boardTargetIfRaised(game))} revenue a quarter. Three misses in a row and you're out.`}${game.history.at(-1)?.turnedAway ? " Investors go by the sales you made, so turning customers away last quarter means a lower price." : ""}${investorsIgnore(game)}${managersNote(round)}`;
    }
  }
}

/** What a round's managers will bring, for the round that pays for them. In the last quarter they'd never start. */
const managersNote = (round: number) => round !== C.managersRound || game.quarter === C.quarters ? ""
  : ` It also pays for managers: ${inWords(C.focus + C.managersFocus)} focus a quarter from ${quarterName(game.quarter + 1)}.`;

const techniqueNames = (ids: TechniqueId[]) => listed(ids.map((t) => TECHNIQUES[t].name.toLowerCase()));

const modelName = (m: Model) => `${m.family} ${modelWord(game, m.modality)} from ${quarterName(m.quarter)}`;

/** What an update would do for the products on sale and those still locked, as far as anyone can see. */
function updateGains(adds: TechniqueId[]): string {
  if (blocked(game, { type: "update" })) return "";
  const then = apply(game, { type: "update" });
  const better = game.products.flatMap(({ id }) => {
    const [now, next] = [quality(game, id)!, quality(then, id)!];
    return next > now ? [`${PRODUCTS[id].name} from ${score(now)} to ${score(next)}`] : [];
  });
  const opened = PRODUCT_IDS.filter((id) => missingFor(game, id) && !missingFor(then, id)).map((id) => PRODUCTS[id].name);
  // Reasoning effort does nothing by itself, but it's what lets a product be turned up.
  const effort = adds.includes("reasoning") && game.products.length > 0;
  return [
    better.length ? `Going by what you know, quality rises: ${listed(better)}.` : "",
    opened.length ? `You could then launch ${listed(opened)}.` : "",
    effort ? "You can then turn up the effort of what you sell." : "",
  ].filter(Boolean).join(" ") || (game.products.length ? "Nothing you sell would gain from it." : "");
}

/** What the next step on a technique brings. */
function nextStep(t: TechniqueId): string {
  const steps = projectOf(game, t)?.steps ?? 0;
  const margin = C.researchMargins[steps];
  return `Step ${steps + 1} of ${C.researchSteps} ${margin === undefined ? `finishes it. ${finishedNote(t)}` : `reads its strength to about ±${margin}.`}`;
}

function finishedNote(t: TechniqueId) {
  if (isCompanyWide(t)) return companyNote(game, t);
  return `Every new ${modelWord(game, "text")} you train will have it.${bestModel(game) ? " Update adds it to the one you have." : ""}${t === "reasoning" ? " Then you can turn effort up for each product." : ""}`;
}

/** How far off the next research project is, if there'd be anything for it to do. */
function researcherUse() {
  const next = nextProject(game);
  if (!next) return "";
  const many = `research ${inWords(next.projects)} techniques at once`;
  return next.hires === 1 ? ` With this one, you can ${many}.` : ` It takes ${inWords(next.hires)} more to ${many}.`;
}

/** What one more engineer would do, once everyone already hired has started. */
function engineerUse() {
  const spare = spareNextQuarter(game);
  if (engineerBoost(spare + 1) === engineerBoost(spare)) return "Only useful for another launch: more spare engineers won't add revenue.";
  if (!moreToLaunch(game)) return `Adds ${percent(C.engineerBoost)} to the revenue of everything you sell.`;
  return `Can staff another launch. Until then, adds ${percent(C.engineerBoost)} to the revenue of everything you sell.`;
}

function controls(id: Pick, from: Game): string {
  switch (id) {
    case "test": case "train": {
      const kinds = choices(game);
      // Anyone with machines has read the advice by now, and the choice of what they do needs its room.
      return (id === "test" && !machineCompute(game) ? `<p class="quiet">${experimentAdvice(game)}</p>` : "") + (kinds.length ? radios("modality", kinds, ui.modality, (m) => MODALITIES[m as Modality].name) : "") + radios("family", FAMILIES, ui.family, familyLabel) + sizeSlider(id);
    }
    case "launch": return (unsold(game).length ? radios("product", unsold(game), chosenProduct(), productLabel) : "") + `<p class="quiet">${takeoffNote(game)}</p>` + scoutNotes();
    case "research": return `<p class="quiet"><span class="deal">${dealLine(game)} </span>Every ${C.researchersPerProject} researchers can work on one a quarter, so you can do ${projectLimit(game)}.</p>`
      + radios("technique", openTechniques(game), ui.technique, (t) => techniqueChoice(game, t as TechniqueId))
      + `<p>${TECHNIQUES[ui.technique].blurb} ${effectLine(game, ui.technique)} ${neededLine(game, ui.technique)}${rivalsHave(game, ui.technique) && !isFinished(game, ui.technique) ? ` Rivals have it, so each step left costs only ${money(stepCost(game, ui.technique))}.` : ""}</p>`;
    case "scout": return scoutFinding(from) + scoutNotes();
    case "hire": return radios("role", ["engineer", "researcher"], ui.role, (r) => r[0]!.toUpperCase() + r.slice(1));
    case "buy": {
      const note = clusterPriceNote(game);
      return note && `<p class="quiet">${note}</p>`;
    }
    case "sign": return offerTerms(game);
    case "build": return `<div role="radiogroup" aria-label="Compute a quarter">${radios("centre", C.centreSizes.map(String), String(ui.centre), centreLabel)}</div>`;
    case "chips": return `<div role="radiogroup" aria-label="Design">${radios("chips", CHIP_DESIGNS, ui.chips, chipsLabel)}</div>`;
    case "raise": {
      return roundClosed(game) ? "" : `<label class="slider"><span>Amount</span><input type="range" id="raise" data-slider="raise" min="250" max="${biggestRaise(game)}" step="50" value="${chosenRaise()}" aria-valuetext="${money(chosenRaise())}"/><output id="amount">${money(chosenRaise())}</output></label>`;
    }
    default: return "";
  }
}

/** This quarter's latest answer, shown where it was asked for. */
function scoutFinding(from: Game) {
  const latest = game.scouting.at(-1);
  if (latest?.quarter !== game.quarter) return "";
  return `<p class="finding ${game.scouting.length > from.scouting.length ? "new" : ""}">Your scouting points to <b>${latest.market}</b>.</p>`;
}

function scoutNotes() {
  if (!game.scouting.length) return "";
  const n = (m: Market) => game.scouting.filter((s) => s.market === m).length;
  return `<p class="quiet">Scouting so far: ${MARKETS.map((m) => `${m} ${n(m)}`).join(", ")}.</p>`;
}

function confirmLabel(id: Pick): string {
  switch (id) {
    case "test": return `Experiment with ${ui.family}${onWhat(ui.modality)} for ${rentWords(chosenRent("test"))}`;
    case "train": return trainLabel(game, ui.modality, ui.family, chosenSize("train"), usesMachines("train"));
    case "research": return `Research ${TECHNIQUES[ui.technique].name.toLowerCase()} for ${money(stepCost(game, ui.technique))}`;
    case "update": return `Update for ${money(C.updateCost)}`;
    case "launch": return `Launch ${PRODUCTS[chosenProduct()].name}`;
    case "scout": return "Scout the markets";
    case "consult": return `Consult for ${money(consultFee(game))}`;
    case "hire": return `Hire ${ui.role === "engineer" ? "an engineer" : "a researcher"}`;
    case "buy": return `Buy a cluster for ${money(clusterPrice(game))}`;
    case "build": return buildLabel(game, ui.centre);
    case "headquarters": return headquartersLabel(game);
    case "inspect": return inspectLabel();
    case "acquire": return acquireLabel();
    case "chips": return chipsButton(ui.chips);
    case "deal": return `Sign for ${percent(C.dealShare)} of the company`;
    case "sign": return offerNow(game) ? `Sign for ${money(offerNow(game)!.fee)} a quarter` : "Sign";
    case "raise": return `Raise ${money(chosenRaise())}`;
  }
}

// --- Taking an action -----------------------------------------------------------------

/** Every change to the game goes through here, so no milestone is missed. */
function advance(a: Action) {
  const before = game;
  game = apply(game, a);
  const earned = cuesFor(before, a, game, seen);
  for (const cue of earned) seen.add(cue.id);
  const { now, later } = schedule(a, game, earned, waiting);
  queue.push(...now);
  waiting = later;
  return before;
}

function act(a: Action) {
  const before = advance(a);
  ui.notice = describe(a, before);
  ui.retiring = ui.tuning = null;
  ui.selling = ui.sellingCentre = false;
  // With the last machines gone, so is the control that sold them.
  // A signed deal is off the list of actions and into the view of compute.
  place = a.type === "setEffort" ? `effort-${a.product}` : { endQuarter: "end", retire: "products", deal: "compute", inspect: "act-acquire", acquire: "compute", chips: "compute", sell: game.clusters.length ? "sell" : "act-buy", sellCentre: arrivedCentres(game).length ? "sell-centre" : canBuild(game) ? "act-build" : "act-buy" }[a.type as string] ?? `act-${a.type}`;
  // What the books say belongs beside what they're about. Scouting has nowhere else to show its answer, so it stays open even when the focus is gone.
  if (a.type === "inspect") ui.open = "acquire";
  else if (a.type === "endQuarter" || a.type === "deal" || a.type === "acquire" || a.type === "chips" || a.type === "sign" || (!game.focus && a.type !== "scout")) ui.open = null;
  if (a.type === "endQuarter") {
    ui.managing = null;
    ui.machines = {};
  }
  // A new quarter can bring a technique for someone who had finished them all.
  if ((a.type === "research" || a.type === "endQuarter") && isFinished(game, ui.technique)) ui.technique = openTechniques(game).find((t) => !isFinished(game, t)) ?? ui.technique;
  if (a.type in FOCUS_COST && a.type !== "test" && pastItsUse(game, a.type as Pick) && !ui.past) {
    // It has just been folded away, so the keyboard goes to the group it's now in.
    ui.open = null;
    place = "past";
  }
  ui.pinned = !!ui.open;
  playScenes(() => {
    if (a.type === "train") theatre = new Theatre(game, before, paintTheatre);
    render();
    if (!ui.pinned) app.querySelector(".list")!.scrollTop = 0;
    // The notice above the list has just taken some of its room.
    else app.querySelector(".list .open")?.scrollIntoView({ block: "nearest" });
    if (a.type === "scout") app.querySelector(".finding")?.scrollIntoView({ block: "nearest" });
  });
}

/** How the last run ended and, if it came to nothing, what's open to the player now. */
function runNews(): string {
  const { score: s, run } = game.lastRun!;
  const options = optionsAfterRun(game);
  return `${s === null ? unfinishedNews(game) : `Your ${run.family} ${modelWord(game, run.modality)} scored ${score(s)} ±${C.finalMargin}.`}${options && ` <span class="options">${options}</span>`}`;
}

const signed = (k: number) => (k > 0 ? "+" : "") + money(k);

function describe(a: Action, before: Game): string {
  switch (a.type) {
    case "test": {
      const e = game.evidence.at(-1)!;
      return `${e.family} read ${score(e.reading)} ±${e.margin}${onWhat(e.modality)} at a size of ${compute(e.size)}, for ${rentWords(e.cost)}.`;
    }
    case "research": {
      const { name } = TECHNIQUES[a.technique];
      const { steps, readings } = projectOf(game, a.technique)!;
      if (isFinished(game, a.technique)) return `You've finished ${name.toLowerCase()}. ${finishedNote(a.technique)}`;
      const left = C.researchSteps - steps;
      return `${name} reads ${score(readings.at(-1)!.value)} ±${readings.at(-1)!.margin}${readingMeans(a.technique, readings.at(-1)!.value)}. ${people(left, "step")} to go.`;
    }
    case "update": return `Your ${modelName(bestModel(game)!)} now has ${techniqueNames(updateAdds(before))}.`;
    case "launch": return `${PRODUCTS[a.product].name} is live. Revenue arrives when the quarter ends.`;
    case "retire": return `${PRODUCTS[a.product].name} is off sale, and its engineer is free.`;
    case "setEffort": return `${PRODUCTS[a.product].name} now runs at ${a.effort} effort. Serving it costs ${percent(servingCost(game, a.product))} of its revenue.`;
    case "scout": return `Your scouting points to ${game.scouting.at(-1)!.market}.`;
    case "consult": return `You earned ${money(game.cash - before.cash)} consulting.`;
    case "hire": return `Your new ${a.role} starts next quarter.`;
    case "buy": return boughtNews(game);
    case "sell": return soldNews(before);
    case "build": return orderedNews(game);
    case "sellCentre": return soldCentreNews(before);
    case "headquarters": return headquartersNews(game);
    case "inspect": return booksNews(game);
    case "acquire": return acquiredNews(game);
    case "chips": return designingNews(game);
    case "deal": return signedNews(game);
    case "sign": return contractNews(game);
    case "raise": return `You raised ${money(a.amount)} and now own ${percent(game.stake)}.${managersNote(game.rounds.length)}`;
    case "kill": return runNews();
    case "endQuarter": {
      const h = game.history.at(-1)!;
      const board = game.board && before.board && game.board.confidence < before.board.confidence ? ` The board is unhappy: revenue missed its target${feesPaid(game) ? ", even with what contracts paid" : ""}.` : "";
      const news = takeoffNews(before, game);
      const takeoff = news && ` <b class="takeoff">${news}</b>`;
      const opening = openingNews(before, game);
      const opened = opening && ` <b class="takeoff">${opening}</b>`;
      const arrived = game.outcome ? "" : [arrivedNews(game), openedNews(game), sellerNews(before, game), chipsWorkNews(game)].filter(Boolean).join(" ");
      const failed = game.outcome ? "" : chipsFailedNews(game);
      const managers = quarterFocus(game) > quarterFocus(before) ? ` Your managers have started, so you now get ${inWords(quarterFocus(game))} focus a quarter.` : "";
      const over = dealOver(before, game);
      const deal = over && ` <b>${over}</b>`;
      const served = servedNews(game);
      const net = h.cash + (h.paidOnArrival ?? 0) - before.cash + burn(before);
      const gigs = consultIncome(before);
      // Running costs only: experiments, training, launches and scouting are one-off spending.
      // What machines saved is in `net` already, and shown on its own.
      const profit = net + gigs - burn(before);
      return `<b>${quarterName(h.quarter)} closed.</b> <span class="ledger"><span class="down">${signed(-burn(before))} costs</span>
        ${h.revenue ? `<span class="up">${signed(net - h.saved - (h.savedByDeal ?? 0) - feesLeft(game))} net sales</span>` : ""}
        ${feesLines(game)}
        ${h.savedByDeal ? `<span class="up">${signed(h.savedByDeal)} saved by the cloud deal</span>` : ""}
        ${h.saved ? `<span class="up">${signed(h.saved)} saved by machines</span>` : ""}
        ${gigs ? `<span class="up">${signed(gigs)} consulting</span>` : ""}
        <b class="${profit < 0 ? "down" : "up"}">${signed(profit)} operating ${profit < 0 ? "loss" : "profit"}</b>
        ${paidLine(game)}
        ${game.outcome ? "" : `<span>Best rival ${rivalGains(game)}</span>`}</span> ${[brokenNews(game), turnedAwayNews(game), keptNews(game), theirsNews(game)].filter(Boolean).join(" ")}${arrived && ` <b class="takeoff">${arrived}</b>`}${failed && ` <b class="bad">${failed}</b>`}${takeoff}${opened}${deal}${served && ` ${served}`}${managers}${board}`;
    }
    default: return "";
  }
}

// --- The page -------------------------------------------------------------------------

/** How many there are of a role, and how many are still to start. Anyone hired in the last quarter never would. */
const staff = (role: Role) => {
  const joining = game.quarter < C.quarters ? game.arriving[role] : 0;
  return `${people(role === "researcher" ? game.researchers : game.engineers, role)}${joining ? ` +${joining}<span class="sr"> joining</span>` : ""}`;
};

function header(from: Game) {
  const r = runway(game);
  const starved = !!game.history.at(-1)?.turnedAway;
  const retiredSales = PRODUCT_IDS.some((id) => game.history.at(-1)?.sales[id] && !onSale(game, id));
  const board = game.board
    ? `<div class="stat"><dt>Board confidence</dt><dd class="${game.board.confidence === 1 ? "bad" : ""}">${pips(game.board.confidence, C.boardConfidence, from.board?.confidence)}<span class="sr">${game.board.confidence} of 3</span></dd>
       <small>${game.board.due > C.quarters ? "No target before the end" : `Wants ${money(game.board.target)} ${game.quarter < game.board.due ? `from ${quarterName(game.board.due)}` : "a quarter"}`}</small></div>`
    : `<div class="stat"><dt>Board</dt><dd>None</dd><small>Nobody to answer to yet</small></div>`;
  return `<header>
    <div class="when"><h1>${quarterName(game.quarter)}</h1>
      <div class="ticks" aria-label="Quarter ${game.quarter} of ${C.quarters}">${Array.from({ length: C.quarters }, (_, i) => `<i class="${i + 1 < game.quarter ? "past" : i + 1 === game.quarter ? "now" : ""}"></i>`).join("")}</div></div>
    <dl>
      <div class="stat"><dt>Cash</dt><dd><span class="counter"><span id="cash">${money(game.cash)}</span></span></dd><small>Costs ${money(burn(game))} a quarter</small></div>
      <div class="stat"><dt>Runway</dt><dd class="${r < 2.5 ? "bad" : ""}">${quarters(r)}</dd><small>${r < 1 ? "You can't cover this quarter's costs" : comingCentres(game).length ? "Data centre still to pay for" : retiredSales ? "Without what you retired" : starved ? "If you'd served everyone" : "At last quarter's revenue"}</small></div>
      <div class="stat"><dt>You own</dt><dd>${percent(game.stake)}</dd><small>Company worth ${money(valuation(game))}</small></div>
      ${board}
      <div class="stat team"><dt>Team of ${game.researchers + game.engineers}</dt><dd>${staff("researcher")}, ${staff("engineer")}</dd><small>${researchersLine(game)}</small></div>
    </dl><button class="link" id="restart" data-restart="ask">Restart</button></header>`;
}

function plan() {
  if (ui.open !== "test" && ui.open !== "train") return null;
  const size = chosenSize(ui.open);
  return { effective: effectiveSize(game, size, ui.modality), label: `This ${ui.open === "test" ? "experiment" : "run"}`, family: ui.open === "train" ? ui.family : undefined };
}

function evidence() {
  const body = ui.board === "techniques" ? techniqueBoard(game)
    : ui.table ? evidenceTable(game, ui.modality) : `${legend(game, ui.modality)}<div class="board" data-board="desk"></div>`;
  // The heading and its button give way as modalities add views to switch between.
  const many = choices(game).length > 2;
  const other = ui.table ? "chart" : "table";
  return `<section class="sheet evidence"><div class="head"><h2>Evidence${many ? "" : " board"}</h2>
    ${boardViews(game, ui.board === "techniques" ? "techniques" : ui.modality, "view")}
    ${ui.board === "techniques" ? "" : `<button class="link" id="table" data-toggle="table" aria-label="Show as ${other}">${many ? `As ${other}` : `Show as ${other}`}</button>`}</div>
    ${body}</section>`;
}

/** Fills in every evidence board on the page, each at its own size. */
function drawBoards(from = game) {
  for (const el of document.querySelectorAll<HTMLElement>("[data-board]")) {
    const { clientWidth: width, clientHeight: height } = el;
    if (!width || !height) continue;
    const { modality } = ui;
    el.innerHTML = evidenceBoard(game, el.dataset.board === "reveal" ? { width, height, modality, reveal: true } : { width, height, modality, plan: plan(), from });
  }
}

function actions(from: Game) {
  const row = ({ id, name, blurb }: (typeof ACTIONS)[number]) => {
    if (id === "sign") blurb = offerBlurb(game) || blurb;
    if (id === "headquarters") blurb = headquartersBlurb(game);
    if (id === "acquire") blurb = acquireBlurb(game);
    if (id === "chips") blurb = chipsBlurb(game);
    const open = ui.open === id;
    const cost = FOCUS_COST[id];
    const nothingToSell = id === "launch" && !unsold(game).length;
    const dim = game.focus < cost
      || (id === "launch" && unsold(game).every((product) => blocked(game, { type: "launch", product })))
      || (id === "research" && openTechniques(game).every((technique) => blocked(game, { type: "research", technique })))
      || ((id === "update" || id === "buy" || id === "deal" || id === "sign" || id === "headquarters" || id === "inspect" || id === "acquire" || id === "chips" || id === "raise") && blocked(game, chosenAction(id)))
      || (id === "build" && C.centreSizes.every((size) => blocked(game, { type: "build", size })));
    const done = id !== "test" && pastItsUse(game, id);
    const why = open ? blocked(game, chosenAction(id)) : null;
    return `<li class="${open ? "open" : ""} ${dim ? "dim" : ""}">
      <button class="row" id="act-${id}" data-open="${id}" aria-expanded="${open}"><b>${name}</b><span>${blurb}</span>${done ? `<span>Done</span>` : `${pips(cost, cost)}<span class="sr">${cost} focus</span>`}</button>
      ${open ? `<div class="detail">${id === "test" || id === "train" ? `<div class="board inline" data-board="inline"></div>` : ""}${controls(id, from)}<p id="consequence">${consequence(id)}</p>
        ${done || nothingToSell || (id === "research" && isFinished(game, ui.technique)) ? "" : `<button class="primary" id="confirm" data-do="${id}" ${why ? "disabled" : ""}>${confirmLabel(id)}</button>${why && !(id === "launch" && why === missingFor(game, chosenProduct())) ? `<p class="why">${why}</p>` : ""}`}</div>` : ""}</li>`;
  };
  const now = actionsNow();
  const past = now.filter(({ id }) => pastItsUse(game, id));
  const group = !past.length ? "" : `<li class="past">
    <button class="row" id="past" data-toggle="past" aria-expanded="${ui.past}"><b>Less useful now</b><span>${past.map((a) => a.name).join(", ")}</span><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg></button>
    ${ui.past ? `<ul>${past.map(row).join("")}</ul>` : ""}</li>`;
  const rows = now.filter((a) => !past.includes(a)).map(row).join("") + group;
  const notice = `<div class="notice ${ui.notice ? "news-flash" : ""} ${from === game ? "" : "new"}" role="status"><p>${ui.notice || "Spend your focus, then end the quarter."}</p></div>`;
  return `<section class="sheet actions"><div class="head"><h2>This quarter</h2><span class="focus">${pips(game.focus, quarterFocus(game), from.focus)} ${game.focus} focus left</span></div>
    ${ui.pinned ? notice : ""}
    <div class="list">${ui.pinned ? "" : notice}<ul>${rows}</ul></div>
    <button class="end ${game.focus ? "" : "ready"}" id="end" data-do="end">End ${quarterName(game.quarter)}</button></section>`;
}

const effortName = (effort: Effort) => (effort === "high" ? "High effort" : "Normal effort");

/** What switching a product's reasoning effort would do, and the button that does it. */
function effortDetail(id: ProductId, effort: Effort): string {
  const switched: Action = { type: "setEffort", product: id, effort: effort === "high" ? "normal" : "high" };
  const why = blocked(game, switched);
  const then = why ? null : apply(game, switched);
  const change = then && `Quality ${score(quality(game, id) ?? 0)} to ${score(quality(then, id) ?? 0)}, by your latest reading. Serving cost ${percent(servingCost(game, id))} to ${percent(servingCost(then, id))} of its revenue.`;
  return `<div class="detail"><p class="${why ? "why" : ""}">${change ?? why}</p>
      <button class="primary" id="confirm-effort" data-do="effort" data-product="${id}" data-effort="${switched.effort}" ${why ? "disabled" : ""}>Switch to ${switched.effort}</button></div>`;
}

const earned = (id: ProductId, since: number) =>
  `<span class="earned">${since === game.quarter ? "<small>New</small>" : money(game.history.at(-1)?.sales[id] ?? 0)}</span>`;

/** Marks a comparison that rests on a rival's technique you have no reading of. */
const guessMark = (id: ProductId) => (rivalIsGuess(game, id) ? `<span aria-hidden="true">?</span><span class="sr">, a guess</span>` : "");

/** The most products that get two lines each. With more, each gets one until it's picked. */
const ROOMY = 4;

/** One product on a line of its own, which opens to show the rest. */
function productLine({ id, since, effort }: Product) {
  const { name } = PRODUCTS[id];
  const gap = (quality(game, id) ?? 0) - rivalQuality(game, id);
  return `<li><button class="product line" id="manage-${id}" data-manage="${id}" aria-expanded="false"><b>${name}${effort === "high" ? ` <small>high<span class="sr"> effort</span></small>` : ""}</b>
      <span class="${gap < 0 ? "bad" : ""}">${score(Math.abs(gap))} ${gap < 0 ? "behind" : "ahead"}${guessMark(id)}</span>${earned(id, since)}</button></li>`;
}

/** Everything on sale: in full while there's room, and otherwise by market with only the one picked in full. */
function productList() {
  if (game.products.length <= ROOMY) return `<ul class="products">${game.products.map(productRow).join("")}</ul>`;
  return MARKETS.map((market) => {
    const here = game.products.filter((p) => PRODUCTS[p.id].market === market);
    return !here.length ? "" : `<h3 class="market">${market}</h3><ul class="products">${here.map((p) => (p.id === ui.managing ? productRow(p) : productLine(p))).join("")}</ul>`;
  }).join("");
}

/** One product on sale. Quality uses benchmark scores, as the player can't see true capability. */
function productRow({ id, since, effort }: Product) {
  const { name, market } = PRODUCTS[id];
  const [ours, theirs] = [quality(game, id) ?? 0, rivalQuality(game, id)];
  const gap = ours - theirs;
  const open = ui.retiring === id;
  const tuning = ui.tuning === id;
  // The setting appears once there's something to set.
  const dial = !isFinished(game, "reasoning") || !fullShare("reasoning", id) ? "" : ` <button class="link" id="effort-${id}" data-tune="${id}" aria-expanded="${tuning}" aria-label="${effortName(effort)} for ${name}">${effortName(effort)}</button>`;
  return `<li class="${open || tuning ? "open" : ""}"><div class="product"><b>${game.products.length > ROOMY ? `<button id="manage-${id}" data-manage="${id}" aria-expanded="true">${name}</button>` : name} <small>for ${market}</small></b>
      ${earned(id, since)}
      <button class="link" id="retire-${id}" data-retire="${id}" aria-expanded="${open}" aria-label="Retire ${name}">Retire</button>
      <span class="quality"><span>Quality ${score(ours)}, rival ${score(theirs)}${guessMark(id)}</span> <b class="${gap < 0 ? "bad" : ""}">${score(Math.abs(gap))} ${gap < 0 ? "behind" : "ahead"}</b>${dial}</span></div>
    ${tuning ? effortDetail(id, effort) : ""}
    ${open ? `<div class="detail"><p>Frees its engineer. Relaunching costs ${money(C.launchCost)}.</p>
      <button class="primary" id="confirm-retire" data-do="retire" data-product="${id}">Retire<span class="sr"> ${name}</span></button></div>` : ""}</li>`;
}

/** What serving costs, with the figure for high effort while anything runs at it. */
const servingNote = () => {
  const high = game.products.find((p) => p.effort === "high");
  return high ? `Serving costs ${percent(baseServingCost(game))} of revenue, or ${percent(servingCost(game, high.id))} at high effort.` : servingLine(game);
};

function products() {
  if (!game.products.length) return `<p class="quiet">Nothing on sale${everSold(game) ? "" : " yet"}.</p>`;
  const full = game.products.length > ROOMY;
  // With a product's effort open, its own serving cost is on show and the room is needed. A long list needs all of it.
  if (ui.tuning && full) return productList();
  const serving = ui.tuning || (ui.retiring && full) ? "" : servingNote();
  return `${productList()}
    <p class="quiet">${spreadLine(game)} ${engineersLine(game)} ${serving}</p>`;
}

function side(from: Game) {
  const { modality } = ui;
  const rival = frontierAt(game.quarter, modality);
  const model = bestModel(game, modality);
  const growth = `+${MODALITIES[modality].frontierGrowth} a quarter`;
  const several = choices(game).length > 0;
  const lifts = liftLine(game, modality);
  // Every product on sale takes room from the rest of the column. The takeoff note goes first, as it's there
  // to help choose what to sell and is also beside Launch; then the chart, while a product's controls are open.
  const selling = game.products.length;
  const choosing = !!(ui.retiring || ui.tuning || (selling > ROOMY && ui.managing && onSale(game, ui.managing)));
  const crowded = selling > (several ? 2 : 3), full = selling > ROOMY;
  // The takeoff note also goes early once there's nothing left to wait for.
  const waiting = game.tookOff.length < MARKETS.length && game.quarter < C.secondTakeoffLatest;
  // What the model is gives way to what it adds when room is short, as the evidence board shows it too. With several, the table says which are missing.
  const about = model ? `${model.family}, ${quarterName(model.quarter)}, ±${model.margin}${model.techniques.length ? ", before techniques" : ""}.` : several ? "" : `You have no ${modelWord(game, modality)} yet.`;
  const max = Math.max(60, rival, model?.score ?? 0);
  const wide = (v: number) => `${(Math.max(0, v) / max) * 100}%`;
  const bar = (cls: string, v: number, was: number, label: string) =>
    `<div class="versus"><span>${label}</span><span class="track"><i class="${cls} ${was === v ? "" : "widen"}" style="width:${wide(v)};--from:${wide(was)}"></i></span><b>${score(v)}</b></div>`;
  return `<div class="side">
    <section class="sheet"><div class="head"><h2>Against the best rival</h2>${several ? "" : `<small>${growth}</small>`}</div>
      ${several ? againstRivals(game, from) : bar("theirs", rival, frontierAt(from.quarter, modality), "Rival") + (model ? bar("yours", model.score, bestModel(from, modality)?.score ?? 0, "You") : "")}
      <p class="quiet">${several ? `<b>${MODALITIES[modality].name}:</b> rival ${growth}. ` : ""}${several && crowded && lifts ? "" : about}${lifts && ` ${lifts}`}</p></section>
    <section class="sheet selling ${crowded ? "crowded" : ""}"><div class="head"><h2 id="products" tabindex="-1">Products</h2>${game.products.length ? `<p class="big">${money(game.revenue)} <small>${feesPaid(game) ? `plus ${money(feesPaid(game))} in fees` : "last quarter"}</small></p>` : ""}</div>
      ${products()}
      ${everSold(game) && !(choosing && full) ? revenueChart(game, from, selling === PRODUCT_IDS.length ? 44 : crowded ? 50 : undefined) : ""}
      ${choosing || full || (crowded && !waiting) ? "" : `<p class="quiet">${takeoffBrief(game)}</p>`}</section>
    <section class="sheet news"><div class="head"><h2>Headlines</h2><button class="link" id="scenes" data-toggle="scenes">Turn cut-scenes ${scenesOn ? "off" : "on"}</button></div><ol>${game.headlines.map((h) => `<li><time>${quarterName(h.quarter)}</time>${h.text}</li>`).join("")}</ol></section></div>`;
}

function render() {
  // Behind the training overlay the desk keeps its old state, so the change plays out on return.
  const from = !theatre && shown ? shown : game;
  if (!theatre) shown = game;
  const focused = document.activeElement?.id;
  const scrolls = [".news ol", ".list"].map((q) => [q, app.querySelector(q)?.scrollTop ?? 0] as const);
  tip.hidden = true;
  app.innerHTML = header(from) + `<div class="desk"><div class="left">
    <section class="sheet office"><h2>${stagesOpen(game) ? "Headquarters" : officeFor(game).moved ? "The office" : "The garage"}</h2></section>${computeView(game, ui.selling, ui.sellingCentre)}${evidence()}</div>${actions(from)}${side(from)}</div>`;
  app.querySelector(".office")!.append(office!.live.canvas);
  for (const [q, top] of scrolls) app.querySelector(q)!.scrollTop = top;
  drawBoards(from);
  if (from !== game) {
    office!.react(from, game);
    countCash(from);
  }
  office!.show(game);

  const usable = (id?: string) => (id ? app.querySelector<HTMLElement>(`#${id}:not(:disabled)`) : null);
  (usable(focused) ?? usable(place))?.focus({ preventScroll: true });
  if (theatre) openTheatre();
  else if (game.outcome) openEnding();
}

/** Runs the cash figure through what happened to it: at the end of a quarter, costs, then sales, then any second payment on a data centre. */
function countCash(from: Game) {
  const closed = game.history.length > from.history.length && (game.revenue > 0 || feesPaid(game) > 0);
  const paid = game.history.at(-1)?.paidOnArrival;
  const stops = [from.cash, ...(closed ? [from.cash - burn(from)] : []), ...(closed && paid ? [game.cash + paid] : []), game.cash];
  const el = app.querySelector<HTMLElement>("#cash")!;
  if (from.cash === game.cash || still()) return;
  count(el, stops, money);
  const changes = stops.slice(1).map((to, i) => to - stops[i]!);
  el.insertAdjacentHTML("afterend", `<span class="deltas" aria-hidden="true">${changes.map((k, i) => `<span class="delta ${k < 0 ? "down" : "up"}" style="--n:${i}">${signed(k)}</span>`).join("")}</span>`);
}

// --- Overlays -------------------------------------------------------------------------

function show(cls: string, html: string) {
  modal.className = cls;
  modal.innerHTML = html;
  if (!modal.open) modal.showModal();
}

let paintedPanel = "";
let machines: Live | null = null;
function openTheatre() {
  paintedPanel = "";
  machines?.stop();
  const atWork = roomFor(game);
  const room = machineRoom(atWork, () => theatre?.mood ?? "waiting");
  machines = new Live(() => room);
  show("theatre", `<div class="stage"><h2>Training ${theatre!.run.family}${onWhat(theatre!.run.modality)}</h2><div id="loss"></div></div><aside><div class="machines"></div><p class="meter"><small>Spent</small><b id="spent"></b><small>${theatre!.run.rent ? `of ${money(theatre!.run.rent)}` : "on rent"}</small></p><div id="panel" aria-live="polite"></div></aside>`);
  machines.canvas.setAttribute("aria-label", describeRoom(atWork));
  modal.querySelector(".machines")!.append(machines.canvas);
  paintTheatre();
}

/** Called every animation frame, so it touches only what moves. */
function paintTheatre() {
  if (!theatre || !modal.classList.contains("theatre")) return;
  const cls = `theatre ${theatre.mood}`;
  if (modal.className !== cls) {
    modal.className = cls;
    if (theatre.mood === "won") modal.querySelector(".stage")!.insertAdjacentHTML("beforeend", confetti());
    // Without a moving picture, the racks still need to show the latest mood.
    if (still()) machines?.paint();
  }
  modal.querySelector("#loss")!.innerHTML = theatre.chart();
  modal.querySelector("#spent")!.textContent = money(theatre.spent);
  const panel = theatre.panel();
  if (panel !== paintedPanel) {
    modal.querySelector("#panel")!.innerHTML = paintedPanel = panel;
    modal.querySelector<HTMLElement>("#panel button")?.focus();
    count(modal.querySelector("#reveal"), [0, theatre.result?.score ?? 0], score, 900);
  }
}

const confetti = () =>
  `<div class="confetti" aria-hidden="true">${Array.from({ length: 44 }, (_, i) =>
    `<i style="--x:${Math.random() * 100}vw;--drift:${(Math.random() - 0.5) * 160}px;--turn:${Math.random() * 900 - 450}deg;--wait:${Math.random() * 0.5}s;background:var(--c${i % 4})"></i>`).join("")}</div>`;

function runChoice(choice: string) {
  if (!theatre) return;
  if (choice === "skip") return theatre.skip();
  if (choice === "close" || choice === "kill") {
    if (choice === "kill") {
      const before = advance({ type: "kill" });
      ui.notice = describe({ type: "kill" }, before);
    } else {
      ui.notice = runNews();
    }
    theatre = null;
    machines?.stop();
    machines = null;
    modal.close();
    ui.open = null;
    ui.pinned = false;
    return playScenes(render);
  }
  advance({ type: choice as "continue" | "rollBack" | "pushOn" });
  theatre.update(game, choice as "continue" | "rollBack" | "pushOn");
  paintTheatre();
}

// --- Cut-scenes -----------------------------------------------------------------------

const SCENES = "aistart.cutscenes", SOUND = "aistart.sound";
let scenesOn = readSetting(SCENES), soundOn = readSetting(SOUND);

// Storage can be refused, for example in private windows. The choice then lasts until reload.
function readSetting(name: string) {
  try { return localStorage.getItem(name) !== "off"; } catch { return true; }
}
function keepSetting(name: string, on: boolean) {
  try { localStorage.setItem(name, on ? "on" : "off"); } catch { /* see above */ }
}
function setScenes(on: boolean) {
  scenesOn = on;
  keepSetting(SCENES, on);
}
function setSound(on: boolean) {
  soundOn = on;
  keepSetting(SOUND, on);
  cinema?.sound(on);
}
const soundLabel = () => `Turn sound ${soundOn ? "off" : "on"}`;

let cinema: Cinema | null = null;
let afterScenes = () => {};

/** Shows whatever is queued, one scene at a time, then carries on. */
function playScenes(then: () => void) {
  afterScenes = then;
  nextScene();
}

function nextScene() {
  cinema?.stop();
  cinema = null;
  if (!scenesOn) queue = waiting = [];
  const cue = queue.shift();
  if (!cue) {
    if (modal.classList.contains("scene")) {
      modal.className = "";
      modal.close();
    }
    return afterScenes();
  }
  const scene = sceneFor(cue);
  const { title, text } = captionFor(cue);
  show(`scene ${scene.night ? "night" : ""}`, `<canvas role="img" aria-label="${scene.alt.replaceAll('"', "&quot;")}"></canvas>
    <div class="caption"><div><h2>${title}</h2><p>${text}</p></div>
      <div class="scene-buttons"><button class="primary" id="next-scene" data-scene="next">Skip</button>${still() ? "" : `<button class="link" data-scene="sound">${soundLabel()}</button>`}<button class="link" data-scene="off">Turn cut-scenes off</button></div></div>`);
  const button = modal.querySelector<HTMLElement>("#next-scene")!;
  button.focus();
  cinema = new Cinema(modal.querySelector("canvas")!, modal.querySelector(".caption")!, scene, soundOn, () => (button.textContent = "Continue"));
}

function openIntro() {
  show("letter", `<h2>It's January 2017. You've just quit your job.</h2>
    <p>You have $1M, three employees and a belief that machines are about to get much smarter. You have ${inWords(yearsLong())} years to prove it.</p>
    <ul>
      <li><b>Find what works.</b> Three architectures compete. Each improves with size at its own rate, and nobody knows which goes furthest. History won't help: it's different every game.</li>
      <li><b>Bet on it.</b> A training run costs real money and can go wrong halfway through. The compute for it gets ${percent(C.computePriceFall)} cheaper every quarter, but ${shortageRule()}. Meanwhile, rivals get better.</li>
      <li><b>Learn new tricks.</b> Techniques make your models better at some products. One is a breakthrough, one is a dead end, and nobody will tell you which.</li>
      <li><b>Sell it.</b> Early sales are small, but ${takeoffRule()}. Rivals improve every quarter and pick up techniques too, so any lead fades.</li>
      <li><b>Stay alive.</b> Run out of cash, or lose your board's confidence, and it's over.</li>
    </ul>
    <p>You get three focus a quarter. At the end, your score is what your share of the company is worth.</p>
    <button class="primary" data-close="intro">Start the company</button>`);
}

/** Asks first, as there's no way back to the company being left. */
function openRestart() {
  show("letter restart", `<h2>Start again from January 2017?</h2>
    <p>You'll lose this company for good. The new game will be different, so what you've learned about architectures, markets and techniques won't carry over.</p>
    <div class="answers"><button class="primary" data-restart="yes">Start again</button><button class="ghost" data-restart="no" autofocus>Keep playing</button></div>`);
}

/** Asks first, as focus that isn't used by the end of a quarter is gone. */
function openLeftover() {
  show("letter leftover", `<h2>End ${quarterName(game.quarter)} with ${game.focus} focus left?</h2>
    <p>Focus you don't use is lost. If nothing else, a consulting gig would bring in ${money(consultFee(game))}.</p>
    <div class="answers"><button class="primary" data-end="yes">End the quarter</button><button class="ghost" data-end="no" autofocus>Keep playing</button></div>`);
}

/** Money to two figures, as in "$3.8M" and "$29M". */
const roughly = (k: number) => `$${Number((k / 1000).toPrecision(2))}M`;

function openEnding() {
  const title = { finished: `You made it to the end of ${lastYear()}`, bankrupt: "You've run out of money", ousted: "The board has replaced you" }[game.outcome!];
  const total = finalScore(game);
  const summary = {
    finished: `Your ${percent(game.stake)} share is worth <b>${money(total)}</b>.${machinesInScore(game)}${headquartersInScore(game)}${feesInScore(game)} For scale, a company that only ever consults ends on about ${roughly(SCORES_TO_BEAT.safe)}, and one that sticks to text and does it well reaches about ${roughly(SCORES_TO_BEAT.careful)}. Knowing the answers about text from the start is worth about ${roughly(SCORES_TO_BEAT.knowing)}.`,
    bankrupt: `The company closed in ${quarterName(game.quarter)}, owing ${money(-game.cash)} it didn't have.${centreInClosing(game)}${headquartersInClosing(game)}${buyoutInClosing(game)}${chipsInClosing(game)}${promiseInClosing(game)} Your share is worth nothing.`,
    ousted: `Revenue missed the board's ${money(game.board?.target ?? 0)} target too often. In ${quarterName(game.quarter)} they thanked you for your vision and changed the locks.`,
  }[game.outcome!];
  // The keyboard starts at the title. Starting at the button would scroll past the score to reach it.
  show("letter ending", `<div class="cols"><div><h2 id="ending" tabindex="-1" autofocus>${title}</h2><p>${summary}</p>
    <h3>What was true all along</h3>
    ${profileTruths(game, familyLabel)}<dl class="truths brief">${takeoffTruths(game).map(({ market, quarter }, i) => `<div><dt>${market}</dt><dd>${i ? "Took off second" : "Took off first"}, in ${quarterName(quarter)}</dd></div>`).join("")}${shortageTruth(game)}${usageTruth(game)}${turnedAwayTruth(game)}${machinesTruth(game)}${chipsTruth(game)}${contractsTruth(game)}${sellerTruth(game)}</dl>
    <h3>What each technique was worth</h3><dl class="truths brief">${techniqueTruths(game)}</dl>
    <button class="primary" data-close="again">Start another company</button><p class="quiet">Game ${game.seed}</p></div>
    <div>${boardViews(game, ui.modality, "reveal")}<p class="quiet">Lines show how each architecture really scaled. Marks are what you measured.</p><div class="board truth" data-board="reveal"></div></div></div>`);
  drawBoards();
}

// --- Events ---------------------------------------------------------------------------

document.addEventListener("click", (e) => {
  const el = (e.target as Element).closest<HTMLElement>("[data-open],[data-board-view],[data-retire],[data-tune],[data-manage],[data-do],[data-toggle],[data-run],[data-close],[data-scene],[data-restart],[data-end]");
  if (!el) return;
  const d = el.dataset;
  if (d.open) {
    ui.open = ui.open === d.open ? null : (d.open as Pick);
    ui.pinned = false;
    // The board turns to whatever bears on the choice.
    if (ui.open === "research" || ui.open === "update") ui.board = "techniques";
    else if (ui.open === "test" || ui.open === "train") ui.board = "architectures";
    render();
    app.querySelector(".open")?.scrollIntoView({ block: "nearest" });
  } else if (d.boardView) {
    if (d.boardView === "techniques") ui.board = "techniques";
    else {
      ui.board = "architectures";
      ui.modality = d.boardView as Modality;
    }
    render();
    // The ending is drawn afresh, which would otherwise lose the keyboard's place.
    if (game.outcome) modal.querySelector<HTMLElement>(`#${el.id}`)?.focus();
  } else if (d.manage) {
    ui.managing = ui.managing === d.manage ? null : (d.manage as ProductId);
    ui.retiring = ui.tuning = null;
    render();
  } else if (d.retire) {
    ui.retiring = ui.retiring === d.retire ? null : (d.retire as ProductId);
    ui.tuning = null;
    render();
  } else if (d.tune) {
    ui.tuning = ui.tuning === d.tune ? null : (d.tune as ProductId);
    ui.retiring = null;
    render();
  } else if (d.do === "end") {
    if (game.focus) openLeftover();
    else act({ type: "endQuarter" });
  } else if (d.end) {
    modal.close();
    if (d.end === "yes") act({ type: "endQuarter" });
  } else if (d.do === "retire") act({ type: "retire", product: d.product as ProductId });
  else if (d.do === "effort") act({ type: "setEffort", product: d.product as ProductId, effort: d.effort as Effort });
  else if (d.do === "sell" || d.do === "sellCentre") act({ type: d.do });
  else if (d.do) act(chosenAction(d.do as Pick));
  else if (d.toggle) {
    if (d.toggle === "scenes") setScenes(!scenesOn);
    else if (d.toggle === "past") {
      ui.past = !ui.past;
      if (ui.open && pastItsUse(game, ui.open)) ui.open = null;
    } else if (d.toggle === "sell" || d.toggle === "sell-centre") {
      [ui.selling, ui.sellingCentre] = [d.toggle === "sell" && !ui.selling, d.toggle === "sell-centre" && !ui.sellingCentre];
    }
    else ui.table = !ui.table;
    render();
    if (d.toggle === "past") app.querySelector(".past")?.scrollIntoView({ block: "nearest" });
  } else if (d.scene === "sound") {
    setSound(!soundOn);
    el.textContent = soundLabel();
  } else if (d.scene) {
    if (d.scene === "off") setScenes(false);
    nextScene();
  } else if (d.restart === "ask") openRestart();
  else if (d.restart) {
    modal.close();
    if (d.restart === "yes") {
      start(randomSeed());
      openIntro();
    }
  } else if (d.run) runChoice(d.run);
  else if (d.close) {
    modal.close();
    if (d.close === "again") start(randomSeed());
    if (d.close === "intro") {
      queue = [{ id: "garage" }];
      playScenes(render);
    }
  }
});

app.addEventListener("change", (e) => {
  const el = e.target as HTMLInputElement;
  if (el.type !== "radio") return;
  if (el.name === "job") ui.machines[ui.open as Job] = el.value === "run";
  else if (el.name === "centre") ui.centre = Number(el.value);
  else Object.assign(ui, { [el.name]: el.value });
  render();
  // A choice can make the panel taller.
  app.querySelector(".open")?.scrollIntoView({ block: "nearest" });
});

app.addEventListener("input", (e) => {
  const el = e.target as HTMLInputElement;
  const kind = el.dataset.slider as Job | "raise" | undefined;
  if (!kind || !ui.open) return;
  ui[kind] = kind === "raise" ? Number(el.value) : offered(kind)[Number(el.value)]!;
  // Redraw around the slider, not the slider itself, or the drag would be lost.
  el.setAttribute("aria-valuetext", kind === "raise" ? money(ui.raise) : spoken(kind, ui[kind]));
  if (kind !== "raise") {
    app.querySelector("#job")!.innerHTML = machineChoice(kind);
    app.querySelector("#rent")!.innerHTML = rentLines(kind);
  }
  if (kind === "train") app.querySelector("#likely")!.innerHTML = likelyFigures(game, ui.family, ui.train, ui.modality);
  app.querySelector("#amount")!.textContent = kind === "raise" ? money(ui.raise) : compute(ui[kind]);
  app.querySelector("#consequence")!.innerHTML = consequence(ui.open);
  app.querySelector("#confirm")!.textContent = confirmLabel(ui.open);
  drawBoards();
});

// Overlays are decisions, not notices, so Escape doesn't dismiss them. It does skip a scene, and back out of a restart or of ending a quarter early.
// Browsers ignore `cancel` being prevented twice running, so the key itself is caught too.
modal.addEventListener("cancel", (e) => e.preventDefault());
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !modal.open) return;
  e.preventDefault();
  if (cinema && !e.repeat) nextScene();
  else if (modal.matches(".restart, .leftover")) modal.close();
});

function showTip(e: Event) {
  const mark = (e.target as Element).closest?.<SVGElement>("[data-tip]");
  tip.hidden = !mark;
  if (!mark) return;
  tip.textContent = mark.getAttribute("data-tip");
  (modal.open ? modal : document.body).append(tip);
  const box = mark.getBoundingClientRect();
  tip.style.left = `${Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, box.x + box.width / 2 - tip.offsetWidth / 2))}px`;
  tip.style.top = `${Math.max(8, box.y - tip.offsetHeight - 6)}px`;
}
addEventListener("resize", () => drawBoards());
document.addEventListener("pointerover", showTip);
document.addEventListener("focusin", showTip);

start(Number.isFinite(askedSeed) ? askedSeed : randomSeed());
if (new URLSearchParams(location.search).has("scenes")) {
  // ?scenes shows every cut-scene in turn, for working on them.
  scenesOn = true;
  queue = [...GALLERY];
  playScenes(openIntro);
} else openIntro();
