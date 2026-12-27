/**
 * What the player is told about markets taking off: the rule and its dates, so nobody takes early
 * sales for the ceiling, but which market has taken off only once they've sold there and seen it.
 */
import { CONFIG as C, MARKETS } from "../sim/config.ts";
import type { Market } from "../sim/config.ts";
import type { Game } from "../sim/game.ts";
import { listed, quarterName } from "./format.ts";

const first = [quarterName(C.takeoffEarliest), quarterName(C.takeoffLatest)] as const;
const second = [quarterName(C.secondTakeoffEarliest), quarterName(C.secondTakeoffLatest)] as const;
const size = `${C.takeoffMultiplier} times`;

const otherThan = (market: Market) => MARKETS.find((m) => m !== market)!;

/** The whole rule, for the opening letter. */
export const takeoffRule = () =>
  `demand in one of two markets will jump to ${size} its size between ${first[0]} and ${first[1]}. The other follows between ${second[0]} and ${second[1]}`;

/** Everything the player may know about takeoffs so far, for when they choose what to sell. */
export function takeoffNote({ quarter, tookOff }: Game): string {
  if (tookOff.length === MARKETS.length) return `Both markets have taken off, with demand at ${size} its old size.`;
  if (quarter >= C.secondTakeoffLatest) return `Both markets have now taken off, with demand at ${size} its old size.`;
  // Once its dates have begun to pass, the other may already have gone. If it went first, that's true too.
  const due = quarter < C.secondTakeoffEarliest ? `between ${second[0]} and ${second[1]}` : `by ${second[1]}, and may have already`;
  if (tookOff.length) return `${tookOff[0]} has taken off, with demand at ${size} its old size. ${otherThan(tookOff[0]!)} will do the same ${due}.`;
  const rest = `The other will do the same ${due}.`;
  if (quarter < C.takeoffEarliest) return `Early markets are small. Between ${first[0]} and ${first[1]}, demand in one of the two will jump to ${size} its size. ${rest}`;
  if (quarter < C.takeoffLatest) return `By ${first[1]}, demand in one of the two markets will have jumped to ${size} its size. It may have happened already. ${rest}`;
  return `One of the two markets has now taken off, with demand at ${size} its old size. ${rest}`;
}

/** The same in two lines, as beside revenue there's little room once four products are on sale. */
export function takeoffBrief({ quarter, tookOff }: Game): string {
  if (tookOff.length === MARKETS.length || quarter >= C.secondTakeoffLatest) return `Both markets have taken off, to ${size} their old size.`;
  const early = quarter < C.secondTakeoffEarliest;
  if (tookOff.length) return `${tookOff[0]} has taken off. ${otherThan(tookOff[0]!)} ${early ? `will between ${second[0]} and ${second[1]}` : `will have by ${second[1]}`}.`;
  if (quarter < C.takeoffEarliest) return `One market will jump to ${size} its size between ${first[0]} and ${first[1]}, and the other between ${second[0]} and ${second[1]}.`;
  if (quarter < C.takeoffLatest) return `One market will be ${size} its size by ${first[1]}, and the other by ${second[1]}.`;
  return `One market is now ${size} its old size. The other will be by ${second[1]}.`;
}

/** What to announce when a quarter's sales show a takeoff, or an empty string if they don't. */
export function takeoffNews(before: Game, after: Game): string {
  const fresh: Market[] = after.tookOff.slice(before.tookOff.length);
  return fresh.length ? `${listed(fresh)} ${fresh.length > 1 ? "have" : "has"} taken off! Demand there is now ${size} higher.` : "";
}

/** When each market really took off. Only for when the game is over. */
export const takeoffTruths = ({ secret: { hotMarket, takeoff, secondTakeoff } }: Game) => [
  { market: hotMarket, quarter: takeoff },
  { market: otherThan(hotMarket), quarter: secondTakeoff },
];
