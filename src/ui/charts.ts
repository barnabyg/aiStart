import { FAMILIES } from "../sim/config.ts";
import type { Family } from "../sim/config.ts";
import { frontierAt, trueCapability } from "../sim/game.ts";
import type { Evidence, Game } from "../sim/game.ts";
import { money, quarterName, score } from "./format.ts";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Each family has a colour and a shape, so neither carries identity alone. */
export function marker(family: Family, x: number, y: number, r = 5): string {
  const c = `class="m-${family}"`;
  if (family === "Recurrent") return `<circle ${c} cx="${x}" cy="${y}" r="${r}"/>`;
  if (family === "Convolutional") return `<rect ${c} x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}"/>`;
  return `<path ${c} d="M${x} ${y - r * 1.25}L${x + r * 1.2} ${y + r}L${x - r * 1.2} ${y + r}Z"/>`;
}

export const legend = () =>
  `<ul class="legend">${FAMILIES.map(
    (f) => `<li><svg width="14" height="14" aria-hidden="true">${marker(f, 7, 7, 4.5)}</svg>${f}</li>`,
  ).join("")}<li><svg width="18" height="14" aria-hidden="true"><circle class="run-ring" cx="9" cy="7" r="6"/></svg>Full run</li></ul>`;

const describe = (e: Evidence) =>
  `${e.family}, ${e.kind === "run" ? "full run" : "test"} at ${money(e.effective)}: ${score(e.reading)} ±${e.margin} (${quarterName(e.quarter)})`;

/** The evidence board: capability against budget, on a doubling scale. */
export function evidenceBoard(g: Game, plan: { effective: number; label: string } | null, reveal = false): string {
  const W = 560, H = 560, L = 38, R = 14, T = 26, B = 40;
  const top = Math.max(60, ...g.evidence.map((e) => e.reading + 6), frontierAt(g.quarter) + 6);
  const xMax = Math.max(3200, plan?.effective ?? 0, ...g.evidence.map((e) => e.effective)) * 1.1;
  const [x0, x1, y0] = [Math.log2(25), Math.log2(xMax), -8];
  const x = (b: number) => L + ((Math.log2(b) - x0) / (x1 - x0)) * (W - L - R);
  const y = (c: number) => H - B - ((c - y0) / (top - y0)) * (H - T - B);

  const ticksX = [25, 50, 100, 200, 400, 800, 1600, 3200, 6400, 12800].filter((b) => b <= xMax);
  const ticksY = Array.from({ length: Math.floor(top / 10) + 1 }, (_, i) => i * 10);
  const grid =
    ticksX.map((b) => `<line class="grid" x1="${x(b)}" x2="${x(b)}" y1="${T}" y2="${H - B}"/><text class="tick" x="${x(b)}" y="${H - B + 15}" text-anchor="middle">${b >= 1000 ? `$${b / 1000}M` : `$${b}k`}</text>`).join("") +
    ticksY.map((c) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(c)}" y2="${y(c)}"/><text class="tick" x="${L - 7}" y="${y(c) + 4}" text-anchor="end">${c}</text>`).join("");

  const f = frontierAt(g.quarter);
  const frontier = `<line class="frontier" x1="${L}" x2="${W - R}" y1="${y(f)}" y2="${y(f)}"/><text class="note" x="${L + 6}" y="${y(f) - 6}">Best rival: ${score(f)}</text>`;

  let planned = "";
  if (plan) {
    const px = x(Math.max(25, plan.effective));
    const flip = px > W - 130;
    planned = `<line class="plan" x1="${px}" x2="${px}" y1="${T}" y2="${H - B}"/><text class="note" x="${px + (flip ? -6 : 6)}" y="${T + 10}" text-anchor="${flip ? "end" : "start"}">${plan.label}</text>`;
  }

  const truth = reveal
    ? FAMILIES.map((fam) => {
        const p = g.secret.profiles[fam];
        const at = (b: number) => trueCapability(p, b);
        return `<line class="truth s-${fam}" x1="${x(25)}" y1="${y(at(25))}" x2="${x(xMax)}" y2="${y(at(xMax))}"/>`;
      }).join("")
    : "";

  const marks = g.evidence.map((e) => {
    const [cx, cy] = [x(e.effective), y(Math.max(y0 + 1, e.reading))];
    return `<g class="mark" tabindex="0" role="img" aria-label="${esc(describe(e))}" data-tip="${esc(describe(e))}">
      <line class="bar s-${e.family}" x1="${cx}" x2="${cx}" y1="${y(e.reading + e.margin)}" y2="${y(e.reading - e.margin)}"/>
      ${e.kind === "run" ? `<circle class="run-ring" cx="${cx}" cy="${cy}" r="10"/>` : ""}${marker(e.family, cx, cy)}
      <circle class="hit" cx="${cx}" cy="${cy}" r="14"/></g>`;
  }).join("");

  const empty = g.evidence.length || reveal ? "" : `<text class="empty" x="${(L + W - R) / 2}" y="${y(38)}" text-anchor="middle">No evidence yet. Run a test to plot your first reading.</text>`;

  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="group" aria-label="Capability by budget for each architecture">
    <defs><clipPath id="plot${reveal ? "R" : ""}"><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/></clipPath></defs>
    ${grid}${frontier}${planned}<g clip-path="url(#plot${reveal ? "R" : ""})">${truth}</g>${marks}${empty}
    <text class="axis" x="${W - R}" y="${H - 6}" text-anchor="end">Budget (each line doubles it)</text>
    <text class="axis" x="${L - 30}" y="12">Capability</text></svg>`;
}

export function evidenceTable(g: Game): string {
  if (!g.evidence.length) return `<p class="quiet">No evidence yet.</p>`;
  const rows = [...g.evidence].sort((a, b) => a.family.localeCompare(b.family) || a.effective - b.effective);
  return `<div class="tablewrap"><table><thead><tr><th>Architecture</th><th>Kind</th><th>Budget</th><th>Capability</th><th>When</th></tr></thead><tbody>${rows
    .map((e) => `<tr><td>${e.family}</td><td>${e.kind === "run" ? "Full run" : "Test"}</td><td>${money(e.effective)}</td><td>${score(e.reading)} ±${e.margin}</td><td>${quarterName(e.quarter)}</td></tr>`)
    .join("")}</tbody></table></div>`;
}

/** Quarterly revenue bars. */
export function revenueChart(g: Game): string {
  const W = 280, H = 74, B = 4;
  const max = Math.max(100, ...g.history.map((h) => h.revenue));
  const slot = W / 16;
  const bars = g.history.map((h) => {
    const height = (h.revenue / max) * (H - B - 6);
    const tip = `${quarterName(h.quarter)}: revenue ${money(h.revenue)}, cash ${money(h.cash)}`;
    return `<g class="mark" tabindex="0" role="img" aria-label="${tip}" data-tip="${tip}">${
      h.revenue > 0 ? `<rect class="rev" x="${(h.quarter - 1) * slot + 2}" y="${H - B - height}" width="${slot - 4}" height="${height}" rx="2"/>` : ""
    }<rect class="hit" x="${(h.quarter - 1) * slot}" y="0" width="${slot}" height="${H}"/></g>`;
  }).join("");
  const target = g.board && g.board.target <= max
    ? `<line class="frontier" x1="0" x2="${W}" y1="${H - B - (g.board.target / max) * (H - B - 6)}" y2="${H - B - (g.board.target / max) * (H - B - 6)}"/>`
    : "";
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="group" aria-label="Revenue by quarter">
    <line class="base" x1="0" x2="${W}" y1="${H - B}" y2="${H - B}"/>${bars}${target}</svg>`;
}
