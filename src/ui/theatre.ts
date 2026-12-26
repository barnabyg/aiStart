/**
 * The training run overlay. The curve is an illustration of the forecasts the player has
 * already been given: it never draws on hidden state, so it can't leak the outcome.
 */
import { CONFIG as C } from "../sim/config.ts";
import { frontierAt, FORECAST_STAGES } from "../sim/game.ts";
import type { Game, RunResult, TrainingRun } from "../sim/game.ts";
import { money, score } from "./format.ts";

type Pt = [progress: number, loss: number];

const PARTS = FORECAST_STAGES + 1;
const START = 10.5;
const shape = (p: number) => (1 - Math.exp(-4 * p)) / (1 - Math.exp(-4));
const endLoss = (capability: number) => 9.5 - capability * 0.1;
const lossAt = (p: number, capability: number) => START - (START - endLoss(capability)) * shape(p);

const W = 720, H = 420, L = 44, R = 150, T = 20, B = 36;
const LOW = 2, HIGH = 11;
const px = (p: number) => L + p * (W - L - R);
const py = (loss: number) => T + ((HIGH - Math.max(LOW, Math.min(HIGH, loss))) / (HIGH - LOW)) * (H - T - B);
const path = (pts: Pt[]) => pts.map(([p, l], i) => `${i ? "L" : "M"}${px(p).toFixed(1)} ${py(l).toFixed(1)}`).join("");

export class Theatre {
  run: TrainingRun;
  result: RunResult | null = null;
  segments: { pts: Pt[]; broken: boolean }[] = [];
  drawn = 0;
  private frame = 0;
  private repaint: () => void;
  private readonly rival: number;
  private readonly own: number | null;

  constructor(g: Game, before: Game, repaint: () => void) {
    this.run = g.run!;
    this.repaint = repaint;
    this.rival = frontierAt(g.quarter);
    this.own = before.model?.score ?? null;
    this.addPart(g.run!, null);
  }

  get animating() {
    return this.drawn < 1;
  }

  /** Moves on after the player's choice. */
  update(g: Game, choice: "continue" | "rollBack" | "pushOn") {
    const at = this.run.stage / PARTS;
    if (choice === "continue") {
      const from = this.run.forecasts.at(-1)!.value;
      if (g.run) this.addPart(g.run, from);
      else this.addPart({ ...this.run, stage: PARTS, spike: false }, from, g.lastRun!.score!);
    } else if (choice === "rollBack") {
      const c = g.run!.forecasts.at(-1)!.value;
      this.play(this.wobble(at - 0.07, at, () => c), true);
    } else if (g.run) {
      const c = g.run.forecasts.at(-1)!.value;
      const peak = this.lastPoint()[1];
      this.play(this.wobble(at, at + 0.03, () => c).map(([p, l], i, all) => [p, l + (peak - l) * (1 - i / (all.length - 1)) ** 3]));
    } else {
      const peak = this.lastPoint()[1];
      this.play(Array.from({ length: 12 }, (_, i): Pt => [at + i * 0.004, peak + (HIGH - peak) * (i / 11)]));
    }
    if (g.run) this.run = g.run;
    else this.result = g.lastRun;
  }

  skip() {
    cancelAnimationFrame(this.frame);
    this.drawn = 1;
    this.repaint();
  }

  private lastPoint = () => this.segments.at(-1)!.pts.at(-1)!;

  private addPart(run: TrainingRun, from: number | null, final?: number) {
    const [p0, p1] = [(run.stage - 1) / PARTS, run.stage / PARTS];
    const to = final ?? run.forecasts.at(-1)!.value;
    const pts = this.wobble(p0, p1, (t) => (from ?? to) + (to - (from ?? to)) * t);
    if (this.segments.length) pts.unshift(this.lastPoint());
    if (run.spike) {
      const base = pts.at(-1)![1];
      for (let i = 1; i <= 8; i++) pts.push([p1, base + Math.min(3.2, HIGH - 0.6 - base) * (i / 8)]);
    }
    this.play(pts);
  }

  private wobble(p0: number, p1: number, capability: (t: number) => number): Pt[] {
    const n = Math.max(8, Math.round((p1 - p0) * 200));
    return Array.from({ length: n + 1 }, (_, i): Pt => {
      const t = i / n;
      const p = p0 + (p1 - p0) * t;
      return [p, lossAt(p, capability(t)) + (Math.random() - 0.5) * 0.34 * Math.sin(Math.PI * t) ** 0.5];
    });
  }

  private play(pts: Pt[], broken = false) {
    this.segments.push({ pts, broken });
    cancelAnimationFrame(this.frame);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden) {
      this.drawn = 1;
      return;
    }
    this.drawn = 0;
    const length = 300 + pts.length * 34;
    const began = performance.now();
    const step = (now: number) => {
      this.drawn = Math.max(0, Math.min(1, (now - began) / length));
      if (this.drawn < 1) this.frame = requestAnimationFrame(step);
      this.repaint();
    };
    this.frame = requestAnimationFrame(step);
  }

  /** Money burned at the point the curve has reached. */
  get spent() {
    if (this.result && !this.animating) return this.run.budget;
    const pts = this.segments.at(-1)!.pts;
    const p = pts[Math.min(pts.length - 1, Math.floor(this.drawn * pts.length))]![0];
    return this.run.budget * Math.min(1, p);
  }

  chart(): string {
    const lines = this.segments.map((s, i) => {
      const last = i === this.segments.length - 1;
      const pts = last ? s.pts.slice(0, Math.max(2, Math.ceil(this.drawn * s.pts.length))) : s.pts;
      const head = pts.at(-1)!;
      return `<path class="loss" d="${path(pts)}"/>${last && !(this.result && !this.animating) ? `<circle class="head" cx="${px(head[0])}" cy="${py(head[1])}" r="5"/>` : ""}`;
    }).join("");

    const parts = Array.from({ length: PARTS - 1 }, (_, i) => {
      const p = (i + 1) / PARTS;
      return `<line class="grid" x1="${px(p)}" x2="${px(p)}" y1="${T}" y2="${H - B}"/><text class="tick" x="${px(p)}" y="${H - B + 18}" text-anchor="middle">${p * 100}%</text>`;
    }).join("");

    let cone = "";
    if (!this.animating && !this.result && !this.run.spike) {
      const f = this.run.forecasts.at(-1)!;
      const p0 = this.run.stage / PARTS;
      const edge = (side: number): Pt[] => Array.from({ length: 21 }, (_, i) => {
        const p = p0 + (1 - p0) * (i / 20);
        return [p, lossAt(p, f.value + side * f.margin * (i / 20))];
      });
      cone = `<path class="cone" d="${path([...edge(1), ...edge(-1).reverse()])}Z"/>`;
    }

    const labels = [
      { c: this.rival, text: `Best rival ${score(this.rival)}`, cls: "rival" },
      ...(this.own === null ? [] : [{ c: this.own, text: `Your model ${score(this.own)}`, cls: "own" }]),
    ].map((t) => ({ ...t, y: py(endLoss(t.c)), at: py(endLoss(t.c)) }));
    if (labels[1] && Math.abs(labels[0]!.at - labels[1].at) < 18) {
      const above = labels[1].at <= labels[0]!.at;
      labels[1].at = labels[0]!.at + (above ? -18 : 18);
    }
    const targets = labels.map((t) =>
      `<line class="target ${t.cls}" x1="${L}" x2="${px(1)}" y1="${t.y}" y2="${t.y}"/><text class="target-label" x="${px(1) + 10}" y="${t.at + 4}">${t.text}</text>`).join("");

    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Training loss falling as the run progresses. Lower is better.">
      <line class="base" x1="${L}" x2="${px(1)}" y1="${H - B}" y2="${H - B}"/>${parts}${targets}${cone}${lines}
      <text class="tick" x="${L}" y="${T - 6}">Loss (lower is better)</text>
      <text class="tick" x="${px(1)}" y="${H - B + 18}" text-anchor="middle">Finish</text></svg>`;
  }

  panel(): string {
    const { run, result } = this;
    const f = run.forecasts.at(-1)!;
    if (this.animating) {
      return `<p class="run-status">Training…</p><button class="ghost" data-run="skip">Skip ahead</button>`;
    }
    if (result?.kind === "lost") {
      return `<h3>The run is lost</h3><p>The loss never came back down. All ${money(run.budget)} is gone and there is no model.</p>
        <button class="primary" data-run="close">Back to the company</button>`;
    }
    if (result?.kind === "finished") {
      const s = result.score!;
      const gap = s - this.rival;
      return `<h3>Your model scores ${score(s)} ±2</h3>
        <p>${gap >= 0 ? `That beats the best rival by ${score(gap)}.` : `That is ${score(-gap)} behind the best rival.`}
        ${result.adopted ? "" : "It doesn't beat the model you already have, so you'll keep using that one."}</p>
        <button class="primary" data-run="close">Back to the company</button>`;
    }
    const refund = money(run.budget * (1 - run.stage / PARTS));
    const kill = `<button class="ghost" data-run="kill">Kill the run, recover ${refund}</button>`;
    if (run.spike) {
      return `<h3 class="alarm">The loss has spiked</h3>
        <p>Before this, the forecast was ${score(f.value)} ±${f.margin}.</p>
        <div class="choices">
          <button class="primary" data-run="rollBack">Roll back<small>Safe, but wastes ${Math.round((1 - C.rollbackKeeps) * 100)}% of the budget's effect</small></button>
          <button class="primary" data-run="pushOn">Push on<small>Even odds: it recovers, or the whole run is lost</small></button>
          ${kill}</div>`;
    }
    return `<h3>Forecast: ${score(f.value)} ±${f.margin}</h3>
      <p>About two runs in three finish inside that range.${run.stage < FORECAST_STAGES ? " The next one will be tighter." : " This is the last look before it finishes."}</p>
      <div class="choices"><button class="primary" data-run="continue">${run.stage < FORECAST_STAGES ? "Keep training" : "Finish the run"}</button>${kill}</div>`;
  }
}
