/**
 * Which moments earn a cut-scene, and what each one says. Kept free of drawing so it can be
 * tested, and fed only things the player already knows: a scene must never hint at a hidden
 * truth. (`finalScore` is safe because it is zero until the game is over.)
 */
import { CODING, FAMILIES, PRODUCT_IDS, TECHNIQUES } from "../sim/config.ts";
import { arrivedCentres, arrivedClusters, bestModel, chipsIn, finalScore, frontierAt, isFinished, quarterFocus, rentFor, sizeOf, stagesOpen } from "../sim/game.ts";
import type { Action, Game, Role } from "../sim/game.ts";
import type { Family, Market, Modality, ProductId, TechniqueId } from "../sim/config.ts";
import { inWords } from "../sim/words.ts";
import { lastYear, money, quarterName, yearsLong } from "./format.ts";

export type Cue =
  | { id: "garage" }
  | { id: "rack" }
  | { id: "training"; family: Family; size: number }
  | { id: "words"; score: number }
  | { id: "picture"; score: number }
  | { id: "voice"; score: number }
  | { id: "film"; score: number }
  | { id: "ahead"; score: number; rival: number }
  | { id: "lost"; rent: number; deal?: boolean }
  | { id: "technique"; technique: TechniqueId }
  | { id: "launch"; product: ProductId }
  | { id: "coding"; product: ProductId }
  | { id: "agents" }
  | { id: "takeoff"; market: Market }
  | { id: "profit" }
  | { id: "board"; amount: number }
  | { id: "managers" }
  | { id: "hire"; role: Role }
  | { id: "machines" }
  | { id: "centre" }
  | { id: "headquarters" }
  | { id: "buyout" }
  | { id: "chips" }
  | { id: "waitlist" }
  | { id: "deal" }
  | { id: "contract" }
  | { id: "finished"; worth: number }
  | { id: "bankrupt"; quarter: number }
  | { id: "ousted"; quarter: number };

/** The first market the player was told has taken off, if any. */
const toldOf = (g: Game): Market | null => g.tookOff[0] ?? null;

/**
 * Whether sales, after serving costs, covered the running costs of the quarter that has just closed.
 * Consulting was paid into `before.cash`, so cash that hasn't fallen since then means they did. Paying for a data centre
 * isn't a running cost.
 */
function paidItsWay(before: Game, after: Game): boolean {
  const { cash, paidOnArrival = 0 } = after.history.at(-1)!;
  return cash + paidOnArrival >= before.cash;
}

/** The scene for the first finished model of each modality but text, whose first words come with others of their own. */
const FIRST_OF_ITS_KIND = [["image", "picture"], ["audio", "voice"], ["video", "film"]] as const satisfies [Modality, Cue["id"]][];

/** The scenes an action has just earned, in order, leaving out any already shown this game. */
export function cuesFor(before: Game, a: Action, after: Game, seen: ReadonlySet<Cue["id"]>): Cue[] {
  const cues: Cue[] = [];
  // The rack is a rented one, which work done wholly on your own machines doesn't need.
  if ((a.type === "test" || a.type === "train") && rentFor(before, sizeOf(a), a.machines)) cues.push({ id: "rack" });
  // It shows a model learning to read, so it's only for text.
  if (a.type === "train" && (a.modality ?? "text") === "text") cues.push({ id: "training", family: a.family, size: sizeOf(a) });
  const speaks = bestModel(after);
  if (!bestModel(before) && speaks) cues.push({ id: "words", score: speaks.score });
  for (const [modality, id] of FIRST_OF_ITS_KIND) {
    const made = bestModel(after, modality);
    if (!bestModel(before, modality) && made) cues.push({ id, score: made.score });
  }
  const ended = after.lastRun !== before.lastRun ? after.lastRun : null;
  if (ended?.kind === "finished" && ended.run.modality === "text") {
    const rival = frontierAt(after.quarter);
    if (ended.score! > rival) cues.push({ id: "ahead", score: ended.score!, rival });
  }
  if (ended?.kind === "lost") cues.push({ id: "lost", rent: ended.run.rent, ...(ended.run.byDeal && { deal: true }) });
  if (a.type === "research" && isFinished(after, a.technique)) cues.push({ id: "technique", technique: a.technique });
  if (a.type === "launch") cues.push({ id: "launch", product: a.product });
  if (a.type === "launch" && CODING.includes(a.product)) cues.push({ id: "coding", product: a.product });
  if (a.type === "launch" && a.product === "agents") cues.push({ id: "agents" });
  if (a.type === "deal") cues.push({ id: "deal" });
  if (a.type === "sign") cues.push({ id: "contract" });
  if (a.type === "raise") cues.push({ id: "board", amount: a.amount });
  if (after.outcome === "finished") return [{ id: "finished", worth: finalScore(after) }];
  if (after.outcome) return [{ id: after.outcome, quarter: after.quarter }];
  if (a.type === "endQuarter") {
    // The most telling first, as the later ones may have to wait. See `schedule`.
    const market = toldOf(after);
    if (market && !toldOf(before)) cues.push({ id: "takeoff", market });
    // These never wait, as by a later quarter they might have been sold. If both come at once, even a takeoff gives way.
    const arrivals: Cue[] = [];
    // It shows one going up in a field, so one that came with a rival doesn't count.
    const built = (g: Game) => arrivedCentres(g).filter((c) => !c.theirs).length;
    if (!built(before) && built(after)) arrivals.push({ id: "centre" });
    if (!arrivedClusters(before).length && arrivedClusters(after).length) arrivals.push({ id: "machines" });
    const fresh = arrivals.filter((c) => !seen.has(c.id));
    if (fresh.length < MOST_AT_ONCE) cues.push(...fresh);
    else cues.unshift(...fresh);
    if (!stagesOpen(before) && stagesOpen(after)) cues.push({ id: "headquarters" });
    if (before.buyout?.adds === undefined && after.buyout?.adds !== undefined) cues.push({ id: "buyout" });
    if (!chipsIn(before) && chipsIn(after)) cues.push({ id: "chips" });
    if (after.history.at(-1)!.turnedAway) cues.push({ id: "waitlist" });
    if (paidItsWay(before, after)) cues.push({ id: "profit" });
    if (quarterFocus(after) > quarterFocus(before)) cues.push({ id: "managers" });
    if (before.arriving.researcher + before.arriving.engineer > 0) {
      cues.push({ id: "hire", role: before.arriving.researcher ? "researcher" : "engineer" });
    }
  }
  return cues.filter((c) => !seen.has(c.id));
}

/** No action is followed by more scenes than this. */
export const MOST_AT_ONCE = 2;

/**
 * Splits what has been earned into what plays now and what waits. Only the end of a quarter can earn
 * too many, so that is also when the ones left over get their turn, after anything newer. Nothing plays
 * alongside an ending, and nothing waits beyond one.
 */
export function schedule(a: Action, after: Game, earned: Cue[], waiting: Cue[]): { now: Cue[]; later: Cue[] } {
  if (after.outcome) return { now: earned, later: [] };
  const due = a.type === "endQuarter" ? [...earned, ...waiting] : earned;
  const now = due.slice(0, MOST_AT_ONCE);
  return { now, later: [...due, ...waiting].filter((c, i, all) => !now.includes(c) && all.indexOf(c) === i) };
}

/** What the first model says. It depends only on the benchmark score the player has just seen. */
export function firstWords(score: number): string {
  if (score < 15) return "hello hello the the of cat";
  if (score < 25) return "Hello. I am a cat of business.";
  if (score < 35) return "Hello! How can I help you to help?";
  return "Hello. What shall we build?";
}

/** What the first picture of the cat looks like. It depends only on the benchmark score the player has just seen. */
export const firstPicture = (score: number): "smear" | "legs" | "likeness" => (score < 20 ? "smear" : score < 35 ? "legs" : "likeness");

const PICTURE_CAPTIONS = {
  smear: "You asked for the cat. The cat would like it taken down.",
  legs: "It's the cat, more or less. Mostly more.",
  likeness: "It's the cat to the whisker. The cat is asking about royalties.",
};

/** What the first voice sounds like. It depends only on the benchmark score, as do the rest of these. */
export const firstVoice = (score: number): "cat" | "muddle" | "you" => (score < 20 ? "cat" : score < 35 ? "muddle" : "you");

const VOICE_CAPTIONS = {
  cat: "It learned from recordings of the office. Only one member of staff had been speaking up.",
  muddle: "It sounds just like a person, on a train, going into a tunnel.",
  you: "It does a perfect impression of you calling the cat to dinner. The cat would now like dinner.",
};

/** What happens to the cat in the first film. */
export const firstFilm = (score: number): "rug" | "glide" | "ride" => (score < 20 ? "rug" : score < 35 ? "glide" : "ride");

const FILM_CAPTIONS = {
  rug: "You asked for the cat crossing a room. It arrives, has a think and leaves as two.",
  glide: "The cat is perfect. Its legs were told about the walking and declined.",
  ride: "None of it happened. It would explain the bicycle, though.",
};

const FIRST_CUSTOMERS: Record<ProductId, string> = {
  api: "Somewhere across town, a procurement department opens a ticket about you.",
  chat: "Total strangers are using it. Several are trying to make it swear.",
  cli: "Somewhere across town, a security team asks who installed you.",
  gui: "Total strangers are using it. Most of them are making to-do lists.",
  image: "Total strangers are using it. Nearly all of them have asked for their dog, as a king.",
  voice: "Total strangers are talking to it. Most of them want an egg timer.",
  studio: "Somewhere across town, a marketing team loves it and asks if the logo could be bigger.",
  agents: "Somewhere across town, somebody has asked it to do their job, and is wondering whether to say so.",
};

const capital = (words: string) => words[0]!.toUpperCase() + words.slice(1);

export function captionFor(cue: Cue): { title: string; text: string } {
  switch (cue.id) {
    case "garage": return {
      title: "Day one", text: "Three employees, one table and a bicycle nobody will own up to. You're the one in the orange jumper." };
    case "rack": return {
      title: "Your first GPU rack", text: "Eight trays of graphics cards built for video games. The neighbours have noticed." };
    case "training": return {
      title: "Your first model starts training", text: "It reads everything you could find and guesses the next word. The cat knows the answer." };
    case "words": return {
      title: "Your first model says hello", text: cue.score < 15 ? "It isn't much of a conversation. Nobody in the room cares." : "Nobody in the room typed that." };
    case "picture": return { title: "Your first picture", text: PICTURE_CAPTIONS[firstPicture(cue.score)] };
    case "voice": return { title: "Your first voice", text: VOICE_CAPTIONS[firstVoice(cue.score)] };
    case "film": return { title: "Your first film", text: FILM_CAPTIONS[firstFilm(cue.score)] };
    case "ahead": return {
      title: "Ahead of everyone", text: "Somewhere across town, a much bigger team has just cancelled its weekend." };
    case "lost": return {
      title: "The run is lost", text: `${cue.rent ? `All ${money(cue.rent)} of it.` : cue.deal ? "Along with all the compute that went into it." : "Along with all the work your machines did on it."} On the bright side, nothing was actually on fire.` };
    case "technique": return {
      title: "Your first finished technique", text: `Everything you know about ${TECHNIQUES[cue.technique].name.toLowerCase()} is now in one binder. How much it helps isn't in there.` };
    case "launch": return { title: "Your first launch", text: FIRST_CUSTOMERS[cue.product] };
    case "coding": return {
      title: "Your first coding product", text: cue.product === "cli"
        ? "It fixed the bug, then wrote a longer apology than you would have."
        : "Someone who has never written a line of code has shipped an app. It's for their cat." };
    case "agents": return {
      title: "Your first agents", text: "You asked for lunch. It compared 212 caterers, hired a van and booked ten years of it. The cat has started on Thursday." };
    case "takeoff": return {
      title: `${cue.market} takes off`, text: cue.market === "Enterprise"
        ? "Last quarter nobody returned your calls. This quarter there's a queue, and it has brought its own lawyers."
        : "Last quarter you knew every customer by name. This quarter there's a queue, and somebody has brought their cat." };
    case "profit": return {
      title: "In the black", text: "Customers now pay for all of this, including the cat." };
    case "managers": return {
      title: "The managers arrive", text: "They've taken things off your plate, and booked a meeting about the plate." };
    case "board": return {
      title: `${money(cue.amount)} in the bank`, text: "The money comes with three new colleagues. You can't fire them." };
    case "hire": return {
      title: "Your first new hire", text: cue.role === "engineer"
        ? "They've just opened the codebase. They've gone very quiet."
        : "They've read every paper on the subject. They have notes on yours." };
    case "machines": return {
      title: "Your first machines", text: "All yours, and ready to serve. The first six customers have let themselves in." };
    case "centre": return {
      title: "Your first data centre", text: "This used to be a field. The cow was told, and is thinking about it. The cat has already found the warmest rack." };
    case "headquarters": return {
      title: "Your headquarters opens", text: "The sculptor asked who was really in charge, and somebody told the truth." };
    case "buyout": return {
      title: "Gosling Labs moves in", text: "The lawyers took a month over who's in charge now. The cats took about four seconds." };
    case "chips": return {
      title: "Your own chips work", text: "Nobody knows what the part in the middle does. It stops working if you take it out." };
    case "waitlist": return {
      title: "Your first waiting list", text: "There isn't enough compute for everyone, so they've all taken a number. The cat didn't, and has been seen." };
    case "deal": return {
      title: "The cloud giant signs", text: "Compute in return for a slice of the company. The cat has helped itself to another." };
    case "contract": return {
      title: "Your first big customer", text: "The contract is six metres long, and you've read the bit with the number on it. The cat has initialled every clause." };
    case "finished": return {
      title: `The last night of ${lastYear()}`, text: `${capital(inWords(yearsLong()))} years ago this was four people in a garage.` };
    case "bankrupt": return {
      title: `The lights go out, ${quarterName(cue.quarter)}`, text: "The rack went first. They let you keep the plant." };
    case "ousted": return {
      title: `Your last day, ${quarterName(cue.quarter)}`, text: "The board thanks you for your vision and asks for your keycard. The bicycle, it turns out, was yours. So was the cat." };
  }
}

/** One of everything, for watching them all in turn. Scenes that depend on something appear once for each kind. */
export const GALLERY: Cue[] = [
  { id: "garage" }, { id: "rack" },
  ...FAMILIES.map((family, i): Cue => ({ id: "training", family, size: 200 * 4 ** i })),
  { id: "words", score: 10 }, { id: "words", score: 20 }, { id: "words", score: 40 },
  { id: "picture", score: 12 }, { id: "picture", score: 28 }, { id: "picture", score: 45 },
  ...[12, 28, 45].map((score): Cue => ({ id: "voice", score })), ...[12, 28, 45].map((score): Cue => ({ id: "film", score })),
  { id: "ahead", score: 27.4, rival: 25 }, { id: "lost", rent: 400 },
  { id: "technique", technique: "feedback" },
  ...PRODUCT_IDS.map((product): Cue => ({ id: "launch", product })), ...CODING.map((product): Cue => ({ id: "coding", product })), { id: "agents" },
  { id: "takeoff", market: "Enterprise" }, { id: "takeoff", market: "Consumer" }, { id: "profit" },
  { id: "board", amount: 2000 }, { id: "managers" }, { id: "hire", role: "engineer" }, { id: "hire", role: "researcher" },
  { id: "machines" }, { id: "centre" }, { id: "headquarters" }, { id: "buyout" }, { id: "chips" }, { id: "waitlist" }, { id: "deal" }, { id: "contract" }, { id: "finished", worth: 6000 }, { id: "bankrupt", quarter: 6 }, { id: "ousted", quarter: 12 },
];
