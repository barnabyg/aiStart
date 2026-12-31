import { CONFIG as C, FAMILIES, MODALITIES } from "../sim/config.ts";
import type { Family, Modality } from "../sim/config.ts";
import { climb, frontierAt, headquartersBoost, likelyScore, runsFurther, trueCapability } from "../sim/game.ts";
import type { Evidence, Game } from "../sim/game.ts";
import { compute, money, quarterName, score } from "./format.ts";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Each family has a colour and a shape, so neither carries identity alone. */
export function marker(family: Family, x: number, y: number, r = 5, hollow = false): string {
  const c = `class="${hollow ? `hollow s-${family}` : `m-${family}`}"`;
  if (family === "Recurrent") return `<circle ${c} cx="${x}" cy="${y}" r="${r}"/>`;
  if (family === "Convolutional") return `<rect ${c} x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}"/>`;
  return `<path ${c} d="M${x} ${y - r * 1.25}L${x + r * 1.2} ${y + r}L${x - r * 1.2} ${y + r}Z"/>`;
}

const ring = (kind: Evidence["kind"], x: number, y: number, r = 10) =>
  kind === "test" ? "" : `<circle class="run-ring${kind === "unfinished" ? " unfinished" : ""}" cx="${x}" cy="${y}" r="${r}"/>`;

/** An architecture's climb beside its name, so that they can be compared at a glance. */
const climbKey = (g: Game, family: Family, modality: Modality) => {
  const seen = climbOf(g, family, modality);
  return seen ? `<small>${score(seen.gain)} a doubling</small>` : "";
};

/** What the board's marks mean. Unfinished runs are explained once there's one to see. */
export function legend(g: Game, modality: Modality): string {
  const runKey = (kind: Evidence["kind"], name: string) =>
    `<li><svg width="18" height="14" aria-hidden="true">${ring(kind, 9, 7, 6)}</svg>${name}</li>`;
  return `<ul class="legend">${FAMILIES.map(
    (f) => `<li><svg width="14" height="14" aria-hidden="true">${marker(f, 7, 7, 4.5)}</svg>${f}${climbKey(g, f, modality)}</li>`,
  ).join("")}${runKey("run", KINDS.run)}${evidenceOn(g, modality).some((e) => e.kind === "unfinished") ? runKey("unfinished", KINDS.unfinished) : ""}</ul>`;
}

const KINDS: Record<Evidence["kind"], string> = { test: "Experiment", run: "Full run", unfinished: "Unfinished run" };

const describe = (e: Evidence) =>
  `${e.family}, ${KINDS[e.kind].toLowerCase()}${e.kind === "unfinished" ? ", last forecast" : ""} at a size of ${compute(e.size)}${compute(e.size) === compute(e.effective) ? "" : `, which counts as ${compute(e.effective)}`}: ${score(e.reading)} ±${e.margin} (${quarterName(e.quarter)})`;

/** How steeply an architecture climbs, once evidence at different sizes shows it. */
const climbOf = (g: Game, family: Family, modality: Modality) => {
  const seen = climb(g, family, modality);
  return seen?.measured ? seen : null;
};

/** Readings only compare within a modality, so evidence is shown for one at a time. */
const evidenceOn = (g: Game, modality: Modality) => g.evidence.filter((e) => e.modality === modality);

export interface BoardOptions {
  /** Drawn at its size on screen, so that text stays readable on a phone. */
  width: number;
  height: number;
  modality?: Modality;
  /** The size being considered. With an architecture it's a full run, which has a likely score to draw. */
  plan?: { effective: number; label: string; family?: Family } | null;
  /** Shows how each architecture really scales. Only for when the game is over. */
  reveal?: boolean;
  /** The state last on screen, to animate from. */
  from?: Game;
}

const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
interface Box { x0: number; x1: number; y0: number; y1: number }

/** The sizes with a line on the board. What a run on several data centres counts as can take most of them. */
const DOUBLINGS = Array.from({ length: 17 }, (_, i) => 12.5 * 2 ** i);

/** The evidence board: capability against size, on a doubling scale. */
export function evidenceBoard(g: Game, { width: W, height: H, modality = "text", plan = null, reveal = false, from = g }: BoardOptions): string {
  const evidence = evidenceOn(g, modality);
  const L = 34, R = 14, T = 24, B = 38;
  const likely = plan?.family ? likelyScore(g, plan.family, plan.effective, modality) : null;
  const ends = likely ? [likely.score + likely.margin, likely.score - likely.margin] as const : null;
  const top = Math.max(60, (ends?.[0] ?? 0) + 6, ...evidence.map((e) => e.reading + Math.max(6, e.margin + 1)), frontierAt(g.quarter, modality) + 6);
  const xMax = Math.max(3200, plan?.effective ?? 0, ...evidence.map((e) => e.effective)) * 1.1;
  // A small size counts as very little in a modality that takes more to get as far.
  const xMin = Math.min(25, 0.9 * (plan?.effective ?? 25), ...evidence.map((e) => 0.9 * e.effective));
  const [x0, x1, y0] = [Math.log2(xMin), Math.log2(xMax), -8];
  const x = (b: number) => L + ((Math.log2(b) - x0) / (x1 - x0)) * (W - L - R);
  const y = (c: number) => H - B - ((c - y0) / (top - y0)) * (H - T - B);

  const ticksX = DOUBLINGS.filter((b) => b >= xMin && b <= xMax);
  const everyX = (W - L - R) / ticksX.length < 40 ? 2 : 1;
  const ticksY = Array.from({ length: Math.floor(top / 10) + 1 }, (_, i) => i * 10);
  const everyY = (H - T - B) / ticksY.length < 18 ? 2 : 1;
  const grid =
    ticksX.map((b, i) => `<line class="grid" x1="${x(b)}" x2="${x(b)}" y1="${T}" y2="${H - B}"/>${i % everyX ? "" : `<text class="tick" x="${x(b)}" y="${H - B + 15}" text-anchor="middle">${b >= 1000 ? `${b / 1000}M` : `${b}k`}</text>`}`).join("") +
    ticksY.map((c, i) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(c)}" y2="${y(c)}"/>${i % everyY ? "" : `<text class="tick" x="${L - 7}" y="${y(c) + 4}" text-anchor="end">${c}</text>`}`).join("");

  // Readings that would land on top of each other step sideways, oldest nearest the true position and none off the edge.
  const placed: Box[] = [];
  const spots = evidence.map((e) => {
    const [cx, cy, r] = [x(e.effective), y(Math.max(y0 + 1, e.reading)), e.kind === "test" ? 6 : 10];
    const boxAt = (dx: number) => ({ x0: cx + dx - r, x1: cx + dx + r, y0: cy - r, y1: cy + r });
    const step = [0, 12, -12, 24, -24].find((dx) => cx + dx + 5 <= W && !placed.some((p) => overlaps(p, boxAt(dx)))) ?? 0;
    placed.push(boxAt(step));
    return { e, cx: cx + step, cy };
  });

  const f = frontierAt(g.quarter, modality);
  const bars = spots.map(({ e, cx }): Box => ({ x0: cx - 10, x1: cx + 10, y0: y(e.reading + e.margin) - 6, y1: y(e.reading - e.margin) + 6 }));
  if (plan && ends) bars.push({ x0: x(plan.effective) - 10, x1: x(plan.effective) + 10, y0: y(ends[0]) - 6, y1: y(ends[1]) + 6 });
  // What a planned run is called goes at the top, on whichever side of its line has room.
  const px = plan ? x(plan.effective) : 0, flip = px > W - 130;
  if (plan) bars.push({ x0: flip ? px - 106 : px, x1: flip ? px : px + 106, y0: T - 1, y1: T + 13 });
  const middle = (L + W - R) / 2;
  const blank = !evidence.length && !reveal;
  if (blank) bars.push({ x0: middle - 140, x1: middle + 140, y0: y(38) - 16, y1: y(38) + 26 });
  const label = [[1, -6], [0, -6], [1, 15], [0, 15], [0.5, -6], [0.5, 15]].map(([side, dy]) => {
    const lx = L + 6 + side! * (W - R - L - 12), start = lx - side! * 100;
    return { lx, ly: y(f) + dy!, anchor: ["start", "middle", "end"][side! * 2]!, box: { x0: start, x1: start + 100, y0: y(f) + dy! - 11, y1: y(f) + dy! + 3 } };
  });
  const free = label.find((l) => !bars.some((b) => overlaps(b, l.box))) ?? label[0]!;
  const climbed = y(frontierAt(from.quarter, modality)) - y(f);
  const frontier = `<g class="${climbed ? "rise" : ""}" style="--from:${climbed}px"><line class="frontier" x1="${L}" x2="${W - R}" y1="${y(f)}" y2="${y(f)}"/><text class="note" x="${free.lx}" y="${free.ly}" text-anchor="${free.anchor}">Best rival: ${score(f)}</text></g>`;

  let planned = "";
  if (plan) {
    planned = `<line class="plan" x1="${px}" x2="${px}" y1="${T}" y2="${H - B}"/><text class="note" x="${px + (flip ? -6 : 6)}" y="${T + 10}" text-anchor="${flip ? "end" : "start"}">${plan.label}</text>`;
    if (likely && ends) {
      const says = `Likely score of this run: ${score(likely.score)} ±${likely.margin.toFixed(1)}`;
      const [high, low, mid] = [...ends, likely.score].map((c) => y(Math.max(y0, c))) as [number, number, number];
      planned += `<g class="range" tabindex="0" role="img" aria-label="${says}" data-tip="${says}"><rect class="m-${plan.family}" x="${px - 9}" y="${high}" width="18" height="${low - high}"/><line class="s-${plan.family}" x1="${px - 9}" x2="${px + 9}" y1="${mid}" y2="${mid}"/></g>`;
    }
  }

  const truth = reveal
    ? `<defs><clipPath id="plot"><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/></clipPath></defs><g clip-path="url(#plot)">${FAMILIES.map((fam) => {
        const p = g.secret.profiles[modality][fam];
        const at = (b: number) => trueCapability(p, b);
        return `<line class="truth s-${fam}" x1="${x(xMin)}" y1="${y(at(xMin))}" x2="${x(xMax)}" y2="${y(at(xMax))}"/>`;
      }).join("")}</g>`
    : "";

  // A line through what's been seen of each architecture, once that shows how steeply it climbs. Past that, up to a planned run, it's dotted, as it is while the climb is a guess.
  const climbs = reveal ? "" : FAMILIES.map((family) => {
    const sizes = evidence.filter((e) => e.family === family).map((e) => e.effective);
    if (!sizes.length) return "";
    const [least, most] = [Math.min(...sizes), Math.max(...sizes)];
    const at = (b: number) => likelyScore(g, family, b, modality)!.score;
    const line = (cls: string, a: number, b: number, more = "") =>
      `<line class="${cls} s-${family}" x1="${x(a)}" y1="${y(Math.max(y0, at(a)))}" x2="${x(b)}" y2="${y(Math.max(y0, at(b)))}"${more}/>`;
    const seen = climbOf(g, family, modality);
    const says = seen && `${family} climbs ${score(seen.gain)} ±${seen.margin.toFixed(1)} points each time the size doubles`;
    const ahead = plan?.family === family && (plan.effective > most ? line("climb ahead", most, plan.effective) : plan.effective < least ? line("climb ahead", plan.effective, least) : "");
    // A second, wider line that can't be seen makes it easier to point at.
    return `${seen ? line("climb", least, most) + line("climb-hit", least, most, ` tabindex="0" role="img" aria-label="${says}" data-tip="${says}"`) : ""}${ahead || ""}`;
  }).join("");

  const known = evidenceOn(from, modality).length;
  const marks = spots.map(({ e, cx, cy }, i) => `<g class="mark ${i >= known ? "fresh" : ""}" tabindex="0" role="img" aria-label="${esc(describe(e))}" data-tip="${esc(describe(e))}">
      <line class="bar s-${e.family}" x1="${cx}" x2="${cx}" y1="${y(e.reading + e.margin)}" y2="${y(Math.max(y0, e.reading - e.margin))}"/>
      <g class="point">${ring(e.kind, cx, cy)}${marker(e.family, cx, cy, 5, e.kind === "unfinished")}</g>
      <circle class="hit" cx="${cx}" cy="${cy}" r="14"/></g>`).join("");

  const empty = !blank ? "" : `<text class="empty" x="${middle}" y="${y(38)}" text-anchor="middle">No evidence yet.<tspan x="${middle}" dy="20">Experiment to plot your first reading.</tspan></text>`;

  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="group" aria-label="Capability by size for each architecture">
    ${grid}${frontier}${planned}${climbs}${truth}${marks}${empty}
    <text class="axis" x="${W - R}" y="${H - 6}" text-anchor="end">${sizeWord(g, modality)}${countsApart(g, modality) ? "" : `, in ${quarterName(1)} dollars`} (each line doubles it)</text>
    <text class="axis" x="4" y="12">Capability</text></svg>`;
}

export function evidenceTable(g: Game, modality: Modality = "text"): string {
  const evidence = evidenceOn(g, modality);
  if (!evidence.length) return `<p class="quiet">No evidence yet.</p>`;
  const rows = evidence.sort((a, b) => a.family.localeCompare(b.family) || a.effective - b.effective);
  return `<div class="tablewrap"><table><thead><tr><th>Architecture</th><th>Kind</th><th>${sizeWord(g, modality)}</th><th>Capability</th><th>When</th></tr></thead><tbody>${rows
    .map((e) => `<tr><td>${e.family}</td><td>${KINDS[e.kind]}</td><td>${compute(e.effective)}</td><td>${score(e.reading)} ±${e.margin}</td><td>${quarterName(e.quarter)}</td></tr>`)
    .join("")}</tbody></table></div>`;
}

/** Whether sizes count as something other than what was chosen: less for a dear modality, or more once efficient training is finished or a headquarters is open. */
const countsApart = (g: Game, m: Modality) => MODALITIES[m].trainingCost !== 1 || runsFurther(g) > 0 || headquartersBoost(g) > 0;

/** What to call the sizes on show. */
const sizeWord = (g: Game, m: Modality) => (countsApart(g, m) ? "What the size counts as" : "Size");

/** Quarterly revenue bars, with what contracts paid on top, as the board counts both. */
export function revenueChart(g: Game, from = g, H = 74): string {
  const W = 340, B = 4;
  const max = Math.max(100, g.board?.target ?? 0, ...g.history.map((h) => h.revenue + (h.contracts?.fees ?? 0)));
  const slot = W / C.quarters;
  // A line where each year begins, to count the bars by.
  const years = Array.from({ length: Math.ceil(C.quarters / 4) - 1 }, (_, i) => (i + 1) * 4 * slot)
    .map((x) => `<line class="grid" x1="${x}" x2="${x}" y1="0" y2="${H - B}"/>`).join("");
  const bars = g.history.map((h, i) => {
    const fees = h.contracts?.fees ?? 0;
    const [height, above] = [h.revenue, fees].map((k) => (k / max) * (H - B - 6)) as [number, number];
    const bar = (kind: string, y: number, high: number) => `<rect class="${kind} ${i >= from.history.length ? "grow" : ""}" x="${(h.quarter - 1) * slot + 1.5}" y="${y}" width="${slot - 3}" height="${high}" rx="1.5"/>`;
    const tip = `${quarterName(h.quarter)}: revenue ${money(h.revenue)}${fees ? `, contracts ${money(fees)}` : ""}, cash ${money(h.cash)}`;
    return `<g class="mark" tabindex="0" role="img" aria-label="${tip}" data-tip="${tip}">${
      h.revenue > 0 ? bar("rev", H - B - height, height) : ""
    }${fees ? bar("rev fees", H - B - height - above, above) : ""}<rect class="hit" x="${(h.quarter - 1) * slot}" y="0" width="${slot}" height="${H}"/></g>`;
  }).join("");
  const line = H - B - ((g.board?.target ?? 0) / max) * (H - B - 6);
  const target = g.board
    ? `<line class="frontier" x1="0" x2="${W}" y1="${line}" y2="${line}"/><text class="note" x="${W}" y="${line > 18 ? line - 5 : line + 13}" text-anchor="end">Board's target</text>`
    : "";
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="group" aria-label="Revenue by quarter">
    ${years}<line class="base" x1="0" x2="${W}" y1="${H - B}" y2="${H - B}"/>${bars}${target}</svg>`;
}
