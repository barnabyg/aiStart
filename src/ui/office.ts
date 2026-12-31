/**
 * The live view of the company above the evidence board. `officeFor` decides what it shows and
 * `remarkFor` what people say; both use only what the player already knows, so the picture can't
 * hint at a hidden truth.
 */
import { CONFIG as C } from "../sim/config.ts";
import { arrivedCentres, arrivedClusters, bestModel, centresAtWork, chipsIn, clustersAtWork, comingCentres, everSold, frontierAt, isFinished, rentedFor, runway, stagesOpen, stagesPaid } from "../sim/game.ts";
import type { Game } from "../sim/game.ts";
import { listed, people, score } from "./format.ts";
import { clamp, ease, INK, Iso, LIME, noise, PAPER, spring, UNIT } from "./iso.ts";
import type { Look, Pose } from "./iso.ts";
import { Live, still } from "./motion.ts";
import { bicycle, BOARD, CARD, cat, desk, GOLD, GOSLING, network, NEWCOMER, OURS, ownChip, PINE, plant, rackFront, rect, RENTED, room, SNOWY, statue, STEEL, TABBY, table, TEAM, WARM, YOU } from "./props.ts";
import type { Scene } from "./props.ts";

export interface OfficeView {
  /** The company leaves the garage once it has customers or investors. */
  moved: boolean;
  staff: number;
  joining: number;
  /** Rented, for runs and experiments. */
  racks: number;
  /** Clusters the company owns now, how many of them have worked on a run or an experiment this quarter, and those it has paid for that arrive next quarter. */
  owned: number;
  busy: number;
  coming: number;
  /** Data centres that have arrived, and how far along each of those being built is, 0 to 1, in the order they were ordered. */
  centres: number;
  rising: number[];
  /** Stages of the headquarters that are open, and whether the builders are in for another. */
  stages: number;
  builders: boolean;
  /** Whether the rival you bought has moved in, cat and all. */
  merged: boolean;
  /** Whether its machines have chips of its own in them. */
  chips: boolean;
  hasModel: boolean;
  leading: boolean;
  /** Revenue each quarter, as a share of the best one. Null until something has gone on sale. */
  revenue: number[] | null;
  confidence: number | null;
  mood: "fine" | "low" | "critical";
}

/** One rack for a run of 200k, and another each time the size doubles, up to three. */
export const racksFor = (size: number) => clamp(Math.floor(Math.log2(size / 100)), 1, 3);

export function officeFor(g: Game): OfficeView {
  // What your own machines did needed no racks.
  const rented = Math.max(0, ...[...g.evidence, g.run, g.lastRun?.run].map((r) => (r ? rentedFor(r) : 0)));
  const best = Math.max(1, ...g.history.map((h) => h.revenue));
  const left = runway(g);
  const model = bestModel(g);
  const owned = arrivedClusters(g).length;
  const trading = g.products.length > 0 || everSold(g);
  return {
    moved: trading || g.rounds.length > 0,
    staff: g.researchers + g.engineers,
    joining: g.arriving.researcher + g.arriving.engineer,
    racks: rented ? racksFor(rented) : 0,
    owned, busy: clustersAtWork(g), coming: g.clusters.length - owned,
    centres: arrivedCentres(g).length, rising: comingCentres(g).map((c) => (g.quarter - c.ordered) / C.centreDelay),
    stages: stagesOpen(g), builders: stagesPaid(g).length > stagesOpen(g),
    merged: g.buyout?.adds !== undefined, chips: !!chipsIn(g),
    hasModel: !!model,
    leading: !!model && model.score > frontierAt(g.quarter, model.modality),
    revenue: trading ? g.history.map((h) => h.revenue / best) : null,
    confidence: g.board?.confidence ?? null,
    mood: left < 1 ? "critical" : left < 2.5 ? "low" : "fine",
  };
}

export function describeOffice(v: OfficeView): string {
  return [
    `Your ${v.stages ? "headquarters" : v.moved ? "office" : "garage"}: you and ${people(v.staff, "colleague")} at work.`,
    v.stages ? `It has ${listed(["a marble lobby with a gold statue of the cat", "laboratories next door", "a roof garden"].slice(0, v.stages))}.` : "",
    v.builders ? "The builders are in." : "",
    v.merged ? "A white cat has moved in from Gosling Labs." : "",
    v.racks ? `${people(v.racks, "rented server rack")} running.` : "",
    machinesOf(v),
    centresOf(v),
    v.chips && (v.owned || v.centres) ? "Your own chips are in your machines, with a paw print on every one." : "",
    v.confidence === null ? "" : v.confidence === 3 ? "The board is content." : `${people(3 - v.confidence, "board member")} out of patience.`,
    v.mood === "fine" ? "" : "The lights are dim: money is short.",
  ].filter(Boolean).join(" ");
}

/** The company's own machines, in words. */
function machinesOf({ owned, busy, coming }: OfficeView): string {
  const working = busy ? ` ${owned === 1 ? "" : `${busy === owned ? "all" : busy} `}working on a job,` : "";
  if (owned) return `${people(owned, "cluster")} of your own,${working} with the office cat asleep on ${owned === 1 ? "it" : "one"}${coming ? `, and ${coming} more on ${coming === 1 ? "its" : "their"} way` : ""}.`;
  if (coming) return `A space marked out for the ${coming === 1 ? "cluster on its" : `${coming} clusters on their`} way.`;
  return "";
}

/** Its data centres, in words. */
function centresOf({ centres, rising }: OfficeView): string {
  const some = (n: number) => (n === 1 ? "A data centre" : `${n} data centres`);
  if (centres) return `${some(centres)} of your own, lit up in the distance${rising.length ? `, and ${rising.length} more going up` : ""}.`;
  return rising.length ? `${some(rising.length)} going up in the distance.` : "";
}

export interface Remark { who: "you" | "team" | "new" | "board"; text: string; cheer?: boolean }

/** What someone says about what has just changed. */
export function remarkFor(from: Game, to: Game): Remark | null {
  if (to.history.length > from.history.length) {
    if (to.tookOff.length > from.tookOff.length) return { who: "you", text: from.tookOff.length ? "We've taken off again!" : "We've taken off!", cheer: true };
    if (from.board && to.board && to.board.confidence < from.board.confidence) return { who: "board", text: "We expected more." };
    if (from.arriving.researcher + from.arriving.engineer) return { who: "new", text: "Hello! Where do I sit?" };
    if (runway(to) < 2.5) return { who: "team", text: "Are we getting paid?" };
    if (!everSold(from) && to.revenue > 0) return { who: "you", text: "Our first sales!", cheer: true };
    if (to.buyout?.adds !== undefined && from.buyout?.adds === undefined) return { who: "team", text: "They have a cat too.", cheer: true };
    if (chipsIn(to) && !chipsIn(from)) return { who: "team", text: "There's a paw print on it.", cheer: true };
    if ((to.chips?.at(-1)?.works === false) && from.chips!.at(-1)!.works === undefined) return { who: "team", text: "They make nice coasters." };
    if (arrivedCentres(to).length > arrivedCentres(from).length) return { who: "you", text: "You can see it from here!", cheer: true };
    if (stagesOpen(to) > stagesOpen(from)) return { who: "team", text: ["Is that the cat?", "Don't touch the green one.", "The cat's up a tree."][stagesOpen(from)]!, cheer: true };
    if (from.clusters.some((c) => c.bought === from.quarter)) return { who: "you", text: "Mind the paint. They're ours." };
    return null;
  }
  if (to.lastRun && to.lastRun !== from.lastRun) {
    const { kind, score: s, run } = to.lastRun;
    if (kind === "lost") return { who: "team", text: "Nobody say anything." };
    if (kind === "killed") return { who: "you", text: "Better to know now." };
    return s! > frontierAt(to.quarter, run.modality) ? { who: "team", text: "We beat everyone!", cheer: true } : { who: "team", text: "We'll get them next time." };
  }
  if (to.evidence.length > from.evidence.length) return { who: "team", text: `It reads ${score(to.evidence.at(-1)!.reading)}.` };
  if (to.projects !== from.projects) {
    const step = to.projects.find((p) => !from.projects.includes(p));
    const latest = step?.readings.at(-1);
    if (step && isFinished(to, step.technique)) return { who: "team", text: "We wrote it all down." };
    if (latest) return { who: "team", text: `It reads ${score(latest.value)}.` };
  }
  if (to.models.some((m) => !from.models.includes(m))) return { who: "team", text: "It's picked up a thing or two." };
  if (to.products.some((p) => !from.products.some((q) => q.id === p.id))) return { who: "you", text: "We're live!", cheer: true };
  if (to.products.length < from.products.length) return { who: "you", text: "Take the page down." };
  if (to.rounds.length > from.rounds.length) return { who: "board", text: "Love it." };
  if (to.scouting.length > from.scouting.length) return { who: "team", text: `I'd bet on ${to.scouting.at(-1)!.market}.` };
  if (to.clusters.length > from.clusters.length) return { who: "team", text: "Will it fit through the door?" };
  if (to.clusters.length < from.clusters.length) return arrivedClusters(to).length ? { who: "team", text: "Mind the cat!" } : { who: "you", text: "Who's going to tell the cat?" };
  // It came with the field.
  if (to.centres.length > from.centres.length) return { who: "team", text: "There's a cow in it." };
  if (to.centres.length < from.centres.length) return { who: "team", text: arrivedCentres(to).length ? "Leave the cow." : "Who gets the cow?" };
  if (stagesPaid(to).length > stagesPaid(from).length) return { who: "you", text: ["Nothing too flashy.", "Can it have a slide?", "It'll need watering."][stagesPaid(from).length]! };
  if (to.books && !from.books) return { who: "team", text: "There's soup on this one." };
  if (to.buyout && !from.buyout) return { who: "you", text: "Be nice to them." };
  if ((to.chips?.length ?? 0) > (from.chips?.length ?? 0)) return { who: "you", text: "Keep the cat off it." };
  if (to.gigs > from.gigs) return { who: "you", text: "Invoice sent." };
  if (to.arriving.researcher + to.arriving.engineer > from.arriving.researcher + from.arriving.engineer) return { who: "you", text: "We need another desk." };
  return null;
}

// --- Drawing ----------------------------------------------------------------------------

const W = 7.2, D = 6, WALL = 2.5;
const SEATS = [[2.8, 1.1], [0.5, 1.1], [5.1, 1.1], [0.5, 3], [2.8, 3], [5.1, 3], [0.5, 4.9], [2.8, 4.9], [5.1, 4.9]] as const;
const CREW: Look[] = [
  YOU, ...TEAM, NEWCOMER,
  { shirt: "#3f9c86", hair: "#1b1a1a", skin: "#e3b48c" },
  { shirt: "#d98fb0", hair: "#5a3a22", skin: "#8a5a3c" },
  { shirt: "#5a78b8", hair: "#c9803a", skin: "#f0c9a4" },
  { shirt: "#c9873a", hair: "#3a2a4a", skin: "#b57a52" },
];

export class Office {
  readonly live: Live;
  private view: OfficeView;
  private remark: Remark | null = null;
  private saidAt = -99;
  private nightAt = -99;
  private joined = { at: -99, first: 99 };

  constructor(g: Game) {
    this.view = officeFor(g);
    this.live = new Live(() => this.scene());
    this.show(g);
  }

  show(g: Game) {
    this.view = officeFor(g);
    this.live.canvas.setAttribute("aria-label", describeOffice(this.view));
    this.live.paint();
  }

  /** Makes everyone respond to a change. Call before showing the new state. */
  react(from: Game, to: Game) {
    const now = this.live.time;
    this.remark = remarkFor(from, to);
    this.saidAt = now;
    if (to.quarter !== from.quarter) {
      this.nightAt = now;
      const staff = from.researchers + from.engineers;
      if (to.researchers + to.engineers > staff) this.joined = { at: now + 0.7, first: staff + 1 };
    }
  }

  reset(g: Game) {
    this.remark = null;
    this.nightAt = -99;
    this.joined = { at: -99, first: 99 };
    this.show(g);
  }

  private scene(): Scene {
    return { length: 0, night: false, sky: "#c4dbe2", centre: [3.9, 3.3, 1.55], size: [690, 262], alt: "", draw: (s, t) => this.draw(s, t) };
  }

  private draw(s: Iso, t: number) {
    const v = this.view;
    const frozen = still();
    const said = frozen ? 1 : t - this.saidAt;
    const cheering = !!this.remark?.cheer && said < 2.4;

    const aside = (x: number, y: number, draw: () => void) => {
      s.ctx.save();
      s.ctx.translate(x, y);
      draw();
      s.ctx.restore();
    };
    const LEFT = [-231, 44] as const, RIGHT = [257, 44] as const;
    // Those that have arrived come first, so one keeps its place as it's finished.
    const sites = [...Array<number>(v.centres).fill(1), ...v.rising].slice(0, SITES.length).map((built, i) => ({ built, i, at: SITES[i]! }));

    // The furthest away first, and all of them behind the office.
    for (const { built, i, at } of [...sites].sort((a, b) => a.at[1] - b.at[1])) aside(...at, () => dataCentre(s, t + i * 1.7, built, v.chips));
    if (v.stages > 1) aside(...LAB, () => laboratories(s, t));
    aside(...LEFT, () => (v.confidence === null ? vacant(s) : boardroom(s, v.confidence)));
    aside(...RIGHT, () => (v.racks || v.owned || v.coming ? serverRoom(s, t, v) : vacant(s)));
    this.mainRoom(s, t, cheering);

    const since = t - this.nightAt;
    const night = frozen || since > 1.5 ? 0 : Math.sin((since / 1.5) * Math.PI) * 0.62;
    const flicker = v.mood === "critical" && !frozen && noise(Math.floor(t * 9)) > 0.93 ? 0.18 : 0;
    const dark = Math.max(night, { fine: 0, low: 0.26, critical: 0.46 }[v.mood] + flicker);
    s.dim(dark);
    if (dark > 0.1) {
      for (const [x, y] of SEATS.slice(0, v.staff + 1)) s.glow(x + 1, y + 0.2, 1, 30, "#bfe0ff", dark * 0.7);
      if (v.racks || v.owned) aside(...RIGHT, () => s.glow(1.9, 1.2, 1.2, 75, LIME, dark * 0.7));
      for (const { built, at } of sites) if (built === 1) aside(...at, () => s.glow(0.7, 0.7, 0.2, 38, WARM, dark * 0.8));
    }

    if (!this.remark) return;
    const shown = frozen ? 1 : said > 3.4 ? 1 - ease(said, 3.4, 0.25) : spring(said, 0.15, 0.35);
    const size = 1.25;
    if (this.remark.who === "board") return aside(...LEFT, () => s.say(1.9, 0.9, this.remark!.text, shown, 1.8, size));
    const seat = { you: 0, team: 1, new: Math.min(this.joined.first, SEATS.length - 1) }[this.remark.who];
    const [x, y] = SEATS[seat]!;
    s.say(x + 1, y - 0.15, this.remark.text, shown, 1.85, size);
  }

  private mainRoom(s: Iso, t: number, cheering: boolean) {
    const v = this.view;
    if (v.stages) {
      room(s, W, D, WALL, "#3f7560", "#e4e0d6");
      // Gold along the top of the walls, for anyone who hadn't noticed.
      s.box(-0.2, 0, WALL, 0.2, D, 0.08, GOLD);
      s.box(-0.2, -0.2, WALL, W + 0.2, 0.2, 0.08, GOLD);
      if (v.stages > 2) garden(s, t);
    } else if (v.moved) room(s, W, D, WALL, "#f1ecdd", "#d8c29a");
    else room(s, W, D, WALL, "#c9c8b8", "#b3afa0");

    // Back wall: the whiteboard, then whatever there is to be proud of.
    s.on("left", 0.4, 0, 2.2, (c) => {
      rect(c, 0, 0, 60, 32, PAPER);
      if (v.hasModel) { c.save(); c.scale(0.75, 0.75); network(c, () => 1); c.restore(); }
    });
    if (v.leading) s.on("left", 3.05, 0, 2.2, (c) => {
      rect(c, 0, 0, 25, 24, "#f0d35c");
      c.fillStyle = INK; c.font = "800 9px Archivo, sans-serif"; c.textAlign = "center";
      c.fillText("No.", 12.5, 10); c.fillText("1", 12.5, 20);
    });
    if (v.revenue) s.on("left", 4.35, 0, 2.2, (c) => {
      rect(c, 0, 0, 66, 34, "#0c1a15");
      c.fillStyle = LIME;
      // The screen has room for four years, so it shows the latest.
      v.revenue!.slice(-16).forEach((r, i) => c.fillRect(4 + i * 3.7, 30 - r * 25, 2.7, r * 25));
    });
    if (v.moved) {
      for (const y of [5.5, 3]) s.on("right", 0, y, 2.1, (c) => {
        rect(c, 0, 0, 42, 28, "#a9d3e6");
        c.beginPath(); c.moveTo(21, 0); c.lineTo(21, 28); c.stroke();
      });
    } else {
      s.box(0.2, 0.1, 0, 0.6, 0.6, 0.5, CARD);
      bicycle(s, 5.3);
    }

    const crew = Math.min(v.staff + 1, SEATS.length);
    const taken = Math.min(crew + v.joining, SEATS.length);
    SEATS.slice(0, taken).map((seat, i) => ({ seat, i })).sort((a, b) => a.seat[1] - b.seat[1] || a.seat[0] - b.seat[0]).forEach(({ seat: [x, y], i }) => {
      if (i >= crew) {
        // Someone starts next quarter, and their desk is waiting.
        desk(s, x, y, null, {}, 0);
        s.box(x + 0.7, y + 0.3, 0.85, 0.6, 0.45, 0.4, CARD);
        return;
      }
      const look = CREW[i]!;
      const pose: Pose = {
        gaze: (noise(Math.floor(t / 2.4 + i * 0.37) + i * 17) - 0.5) * 1.8,
        hop: Math.abs(Math.sin(t * 5 + i * 2)) * 0.025,
      };
      const walk = i >= this.joined.first && !still() ? ease(t, this.joined.at, 1.6) : 1;
      if (walk < 1) {
        s.fade(walk * 6, () => s.person(W - 0.2 + (x + 1 - W + 0.2) * walk, y - 0.15, look, { walk: t * 9, carry: "box", gaze: -0.8 }));
        return desk(s, x, y, null);
      }
      if (cheering) s.person(x + 1, y - 0.15, look, { wave: t + i * 0.7, hop: Math.abs(Math.sin(t * 6 + i)) * 0.4 });
      desk(s, x, y, cheering ? null : look, pose);
    });
    if (v.merged) {
      // It brought its own box.
      s.box(6.35, 2.2, 0, 0.75, 0.7, 0.42, GOSLING);
      cat(s, 6.72, 2.6, SNOWY, t + 3, { size: 1.05, z: 0.42, gaze: Math.sin(t * 0.4) * 0.8, blink: noise(Math.floor(t * 3) + 5) > 0.88 });
    }
    if (v.builders) ladder(s, 6.55, 4.6);
    if (v.stages) statue(s, 6.75, 0.55, 1.25);
    else if (v.moved) plant(s, 6.8, 0.5);
  }
}

/** Trees along the tops of the walls, and a hedge to stop anyone falling off. */
function garden(s: Iso, t: number) {
  const top = WALL + 0.08;
  s.box(-0.2, -0.2, top, 0.2, D + 0.2, 0.2, "#4f9a5c");
  s.box(0, -0.2, top, W, 0.2, 0.2, "#4f9a5c");
  const { ctx } = s;
  for (const [x, y, size] of [[-0.1, 3.2, 0.75], [-0.1, 4.6, 0.95], [2.2, -0.1, 0.75], [3.6, -0.1, 0.95], [5, -0.1, 1.1], [6.4, -0.1, 0.95]] as const) {
    s.box(x - 0.05, y - 0.05, top + 0.2, 0.1, 0.1, 0.35 * size, "#7a5a3c");
    const [cx, cy] = s.at(x, y, top + 0.2 + 0.35 * size), sway = Math.sin(t * 1.2 + x + y) * 0.6;
    for (const outlined of [true, false]) for (const [dx, dy, r] of [[-5, -4, 6], [5, -4, 6], [0, -10, 7]] as const) {
      ctx.beginPath(); ctx.arc(cx + (dx + sway) * size, cy + dy * size, r * size, 0, 7);
      if (outlined) { ctx.strokeStyle = INK; ctx.stroke(); } else { ctx.fillStyle = "#6fae6a"; ctx.fill(); }
    }
  }
}

/** Where the laboratories stand, in the gap behind the boardroom. */
const LAB = [-128, -26] as const;

/** The laboratories, a little way off, with something on the boil. */
function laboratories(s: Iso, t: number) {
  const { ctx } = s, [w, d, h] = [1.9, 1.3, 1.1];
  ctx.save();
  ctx.scale(0.8, 0.8);
  s.box(-0.2, -0.2, -0.1, w + 0.4, d + 0.4, 0.1, "#a9c58c");
  s.box(0, 0, 0, w, d, h, "#e6ece8");
  const flask = (c: CanvasRenderingContext2D, x: number, colour: string, k: number) => {
    c.fillStyle = colour;
    c.beginPath(); c.moveTo(x + 3, 6); c.lineTo(x + 5, 6); c.lineTo(x + 8, 15); c.lineTo(x, 15); c.closePath(); c.fill(); c.stroke();
    const up = (t * 0.7 + k * 0.37) % 1;
    c.beginPath(); c.arc(x + 4 + Math.sin(up * 9 + k), 5 - up * 4, 1.1, 0, 7); c.fill();
  };
  s.on("left", 0, d, h, (c) => {
    rect(c, 4, 1.5, 41, 15, "#cfe9ee");
    ["#7ed07a", "#e9853a", "#8d6bb0", "#5aa7e0"].forEach((colour, k) => flask(c, 6.5 + k * 9.4, colour, k));
  });
  s.on("right", w, d, h, (c) => rect(c, 11, 10, 11, 18.6, PINE));
  // Whatever it is, it's meant to be that colour.
  s.box(1.3, 0.25, h, 0.22, 0.22, 0.45, STEEL);
  const [x, y] = s.at(1.41, 0.36, h + 0.45);
  for (let k = 0; k < 3; k++) {
    const up = (t * 0.35 + k / 3) % 1;
    s.fade((1 - up) * 0.8, () => { ctx.beginPath(); ctx.arc(x + Math.sin(up * 5 + k) * 3, y - 3 - up * 20, 2 + up * 4, 0, 7); ctx.fillStyle = "#a6dc8f"; ctx.fill(); });
  }
  ctx.restore();
}

/** A stepladder with a pot of paint on it. The builders are at lunch. */
function ladder(s: Iso, x: number, y: number) {
  const { ctx } = s, foot = s.at(x, y), top = s.at(x, y, 1.7);
  ctx.save();
  ctx.lineWidth *= 2;
  ctx.strokeStyle = "#8c6a43";
  ctx.beginPath();
  for (const side of [-1, 1]) { ctx.moveTo(foot[0] + side * 9, foot[1]); ctx.lineTo(top[0] + side * 4, top[1]); }
  for (let k = 1; k < 5; k++) { const wide = 9 - k; ctx.moveTo(foot[0] - wide, foot[1] - k * 8.8); ctx.lineTo(foot[0] + wide, foot[1] - k * 8.8); }
  ctx.stroke();
  ctx.restore();
  rect(ctx, top[0] - 4, top[1] - 7, 8, 7, PAPER);
  rect(ctx, top[0] - 4, top[1] - 7, 8, 2.5, OURS);
}

/** An empty lot, waiting for the company to need it. */
function vacant(s: Iso) {
  const { ctx } = s;
  ctx.save();
  ctx.globalAlpha *= 0.6;
  ctx.setLineDash([5, 5]);
  s.poly([[0, 0, 0], [3.8, 0, 0], [3.8, 3.6, 0], [0, 3.6, 0]], "#b9d2d6", "#6f9099");
  ctx.restore();
  s.box(1.8, 1.8, 0, 0.08, 0.08, 1.1, "#8c6a43");
  s.on("left", 1.05, 1.9, 1.5, (c) => {
    rect(c, 0, 0, 40, 15, PAPER);
    c.fillStyle = INK; c.font = "700 10px Archivo, sans-serif"; c.textAlign = "center";
    c.fillText("TO LET", 20, 11);
  });
}

/** Where data centres stand, in the sky above the server room. There's room for six, and any more go unseen. */
const SITES: readonly (readonly [number, number])[] = [[178.5, -9], [225.5, -45], [303.5, -59], [163.5, -52], [278, -29], [314, 4]];

/** A data centre a long way off, on the field it came with. `built` is how much of it is there, from 0 when it's ordered to 1, when its lights come on. */
function dataCentre(s: Iso, t: number, built: number, chips: boolean) {
  const { ctx } = s;
  const [w, d, h] = [2, 1.2, 0.85], lit = built === 1, FAR = 0.68;
  ctx.save();
  ctx.scale(FAR, FAR);
  s.box(-0.5, -0.4, -0.15, w + 1.2, d + 1.1, 0.15, "#a9c58c");
  if (built > 0) s.box(-0.1, -0.1, 0, w + 0.2, d + 0.2, 0.06, "#b4c0bd");
  else {
    // Tape round the grass, where it'll go.
    ctx.save();
    ctx.setLineDash([4, 3]);
    s.poly([[0, 0, 0], [w, 0, 0], [w, d, 0], [0, d, 0]], "rgb(255 226 160 / 0.45)", "#b8643c");
    ctx.restore();
  }
  // It goes up a floor's worth at a time, and only gets its colour and its lights at the end.
  const up = h * built;
  s.box(0, 0, 0.06, w, d, up, lit ? OURS : "#c3ccc8");
  if (built > 0) for (const [face, x, long, seed] of [["left", 0, w, 0], ["right", w, d, 40]] as const) s.on(face, x, d, up + 0.06, (c) => {
    const across = Math.round(long * 3), gap = (long * UNIT) / across;
    for (let i = 0; i < across; i++) for (let j = 0; j < 2; j++) {
      const y = up * UNIT - 9 - j * 8.5;
      if (y < 1.5) continue;
      c.fillStyle = !lit ? "#7f8f8a" : noise(seed + i * 7 + j * 3 + Math.floor(t * 0.8 + noise(i + j * 5 + seed) * 4) * 11) > 0.2 ? WARM : "#b98a52";
      c.fillRect(i * gap + gap * 0.22, y, gap * 0.56, 5);
    }
  });
  if (lit && chips) s.on("top", w / 2, d / 2, h + 0.06, (c) => ownChip(c, 0, 0, 20));
  if (!lit) {
    // The crane goes when the builders do.
    const [mx, my] = [w + 0.35, 0.1], [x, y] = s.at(mx, my, 1.75), swing = Math.sin(t * 0.5) * 4;
    s.box(mx - 0.06, my - 0.06, 0, 0.12, 0.12, 1.75, "#e3b53a");
    ctx.beginPath();
    ctx.moveTo(x + 9, y); ctx.lineTo(x - 34, y); ctx.moveTo(x, y - 7); ctx.lineTo(x - 34, y); ctx.moveTo(x, y - 7); ctx.lineTo(x + 9, y); ctx.moveTo(x, y); ctx.lineTo(x, y - 7);
    ctx.moveTo(x - 24 + swing, y); ctx.lineTo(x - 24 + swing, y + 9);
    ctx.stroke();
    rect(ctx, x - 27 + swing, y + 9, 6, 4, CARD);
  }
  // The cow, from here.
  const [cx, cy] = s.at(0.5, d + 0.4);
  rect(ctx, cx - 4, cy - 6, 8, 4.5, PAPER);
  rect(ctx, cx - 6.5, cy - 8, 3.5, 3.5, PAPER);
  ctx.fillStyle = INK;
  ctx.fillRect(cx - 1, cy - 6, 3, 2.5);
  for (const leg of [-3.5, 2.5]) ctx.fillRect(cx + leg, cy - 1.5, 1.2, 2.5);
  ctx.restore();
}

function boardroom(s: Iso, confidence: number) {
  room(s, 3.8, 3.6, 2.2, "#efe3d6", "#a9626a");
  s.on("left", 0.6, 0, 1.9, (c) => {
    rect(c, 0, 0, 68, 24, "#a9d3e6");
    for (let i = 0; i < 7; i++) { const h = 5 + noise(i + 3) * 14; rect(c, i * 10, 24 - h, 8, h, "#7fa3ad", false); }
  });
  // Whoever has lost patience turns their back.
  BOARD.forEach((who, i) => s.person(0.8 + i * 1.1, 0.9, who, i < confidence ? { gaze: 0.3 } : { back: true }));
  table(s, 0.4, 1.5, 3, 1.1, 0.75, PINE);
  if (confidence < 3) s.on("top", 1.2, 1.8, 0.86, (c) => {
    rect(c, 0, 0, 24, 14, PAPER);
    c.strokeStyle = "#b3261e";
    c.beginPath(); c.moveTo(3, 4); c.lineTo(10, 6); c.lineTo(21, 12); c.stroke();
  });
}

/** Where the company's own clusters stand, in the order they fill up. There's room for six, and any more go unseen. */
const SLOTS = [[0.25, 2.6], [1.4, 2.6], [2.55, 2.6], [0.25, 1.65], [1.4, 1.65], [2.55, 1.65]] as const;

function serverRoom(s: Iso, t: number, { racks, owned, busy, coming, chips }: OfficeView) {
  room(s, 3.8, 3.6, 2.2, "#8fa7ae", "#6e858d");
  drawRacks(s, t, racks, 0.25, LIME, () => 1);
  const [w, d, h] = CABINET;
  SLOTS.slice(0, owned + coming).map(([x, y], i) => ({ x, y, i })).sort((a, b) => a.y - b.y).forEach(({ x, y, i }) => {
    // Jobs use them up in this order, and the lights change on those that have had one.
    if (i < owned) return drawCabinet(s, t, i, x, y, i < busy ? WARM : LIME, () => 1, chips);
    s.ctx.save();
    // Tape on the floor, where one will go.
    s.ctx.setLineDash([4, 3]);
    s.poly([[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]], "rgb(255 226 160 / 0.25)", WARM);
    s.ctx.restore();
  });
  // Rented racks were never this comfortable.
  if (owned) cat(s, SLOTS[0][0] + w / 2, SLOTS[0][1] + d / 2 + 0.05, TABBY, t, { size: 1.05, z: h, asleep: true });
}

/** The width, depth and height of a cluster of the company's own. It's lower than a rented rack, so that both can be seen. */
const CABINET = [1, 0.75, 0.8] as const;

/** One of the company's own clusters, in its own colour, and with its own chip on the lid if there's one inside. */
function drawCabinet(s: Iso, t: number, i: number, x: number, y: number, led: string, lit: (row: number) => number, chips = false) {
  const [w, d, h] = CABINET;
  s.box(x, y, 0, w, d, h, OURS);
  if (chips) s.on("top", x + w / 2, y + d / 2, h, (c) => ownChip(c, 0, 0, 12));
  s.on("left", x, y + d, h, (c) => rackFront(c, w * UNIT, h * UNIT, 3, t + i, (row) => lit(row + i * 3), undefined, led));
}

function drawRacks(s: Iso, t: number, racks: number, x: number, led: string, lit: (row: number) => number) {
  for (let r = 0; r < racks; r++) {
    const at = x + r * 1.15;
    s.box(at, 0.3, 0, 1, 1.1, 1.95, RENTED);
    s.on("left", at, 1.4, 1.95, (c) => rackFront(c, UNIT, 1.95 * UNIT, 6, t + r, (row) => lit(row + r * 6), undefined, led));
  }
}

export type RunMood = "running" | "waiting" | "alarm" | "lost" | "won" | "behind";

/**
 * What's at work on a run: racks for the compute it rents, and as many of the company's own clusters and data centres as it
 * takes any from. `deal` says whether the racks are all the cloud giant's, or only some of them. It's missing if none are, and so is `chips` unless its own machines have its own chips in.
 */
export interface RunRoom { racks: number; owned: number; centres?: number; deal?: "all" | "some"; chips?: true }

export function roomFor(g: Game): RunRoom {
  const run = g.run!;
  // The cloud deal's racks look like any others that aren't the player's own.
  const others = rentedFor(run) + (run.byDeal ?? 0);
  const centres = run.byMachines ? centresAtWork(g, run.byMachines) : 0;
  return { racks: others ? racksFor(others) : 0, owned: run.byMachines ? clustersAtWork(g, run.byMachines) : 0, ...(centres && { centres }), ...(run.byDeal && { deal: run.rent ? "some" : "all" }), ...(run.byMachines && chipsIn(g) && { chips: true as const }) };
}

export function describeRoom({ racks, owned, centres = 0, deal }: RunRoom): string {
  const own = [owned && "machines", centres && `data centre${centres > 1 ? "s" : ""}`].filter((x) => x !== 0);
  const others = racks ? [...(deal ? ["the cloud giant's racks"] : []), ...(deal === "all" ? [] : ["rented racks"])] : [];
  const all = listed([...own, ...others]);
  return `${own.length ? `Your own ${all}` : all[0]!.toUpperCase() + all.slice(1)} at work on the run.`;
}

/** The machines doing the work, beside the training curve. */
export function machineRoom({ racks, owned, centres = 0, chips }: RunRoom, mood: () => RunMood): Scene {
  // The company's own stand in rows of three, in front of any racks. As in the office, there's room for six, which a data centre fills by itself.
  const own = Array.from({ length: Math.min(owned + centres * 6, 6) }, (_, i) => ({ x: 0.2 + (i % 3) * 1.15, y: (racks ? 1.65 : 0.6) + Math.floor(i / 3) * 0.95 }));
  const across = Math.max(racks, Math.min(own.length, 3)), width = across * 1.15 + 1.6;
  return {
    length: 0, night: true, sky: "transparent", centre: [width / 2, 1.6, 0.8], size: [250, 150], alt: "",
    draw(s, t) {
      const now = mood();
      const alarm = now === "alarm";
      s.box(-0.2, -0.1, -0.25, width + 0.2, 3.3, 0.25, alarm ? "#5a3030" : "#31473e");
      const lit = (row: number) =>
        now === "lost" ? 0 : alarm ? (noise(row * 7 + Math.floor(t * 12)) > 0.45 ? 1 : 0) : now === "waiting" ? 0.6 : 1;
      const led = alarm ? "#ff7a66" : now === "won" ? WARM : LIME;
      drawRacks(s, t, racks, 0.2, led, lit);
      own.forEach(({ x, y }, i) => drawCabinet(s, t, i, x, y, led, lit, chips));
      if (now !== "lost") s.glow(0.2 + across * 0.55, 1.4, 1, 90, alarm ? "#ff5a45" : LIME, alarm ? 0.35 + 0.25 * Math.sin(t * 11) : now === "running" ? 0.35 : 0.2);
      const you: Pose = now === "won" ? { wave: t, hop: Math.abs(Math.sin(t * 6)) * 0.4 } : now === "lost" ? { gaze: 0 } : { back: true, hop: alarm ? Math.abs(Math.sin(t * 14)) * 0.06 : 0 };
      s.person(width - 0.7, 2.2, YOU, you);
    },
  };
}
