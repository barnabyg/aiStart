/**
 * The training run overlay. The curve is an illustration of the forecasts the player has
 * already been given: it never draws on hidden state, so it can't leak the outcome.
 *
 * A lab would keep its best checkpoint, so the finished model is always the lowest point of the
 * curve that counts. Each pause is drawn far enough above its forecast for that to hold even if
 * the run then disappoints, and rolling back takes the curve back to where it was that high.
 */
import { CONFIG as C } from "../sim/config.ts";
import { bestModel, frontierAt, FORECAST_STAGES } from "../sim/game.ts";
import type { Game, RunResult, TrainingRun } from "../sim/game.ts";
import { money, score } from "./format.ts";
import { still } from "./motion.ts";
import type { RunMood } from "./office.ts";
import { optionsAfterRun } from "./options.ts";
import { comparedWithLast, forecastKept, killChoice } from "./runs.ts";

type Pt = [progress: number, loss: number];
/** One continuous stretch of the curve. `hot` is the range of points where the loss is out of control. `undone` is what rolling back threw away. */
interface Segment { pts: Pt[]; hot: [from: number, to: number] | null; undone?: true }

const PARTS = FORECAST_STAGES + 1;
const START = 12;
/** Gentle enough that a score of 100, more than the largest run should reach, is still on the chart. */
export const endLoss = (capability: number) => 9.5 - capability * 0.075;
/** How far short of its forecast a finished run might score, in typical errors. Only about one in ten thousand does worse. */
const WORST = 4;
/** Where the curve pauses: as low as it can be and still leave the finished model lower. */
const pauseLoss = ({ value, margin }: TrainingRun["forecasts"][number]) => endLoss(value - WORST * Math.hypot(margin, C.finalMargin));
/** How much of a stretch's fall is behind it. The bigger the bend, the more of it comes early. */
const fallen = (t: number, bend = 1) => (1 - Math.exp(-bend * t)) / (1 - Math.exp(-bend));

const W = 720, H = 420, L = 44, R = 150, T = 20, B = 36;
const LOW = 2, HIGH = 13;
const px = (p: number) => L + p * (W - L - R);
const py = (loss: number) => T + ((HIGH - Math.max(LOW, Math.min(HIGH, loss))) / (HIGH - LOW)) * (H - T - B);
const path = (pts: Pt[]) => pts.map(([p, l], i) => `${i ? "L" : "M"}${px(p).toFixed(1)} ${py(l).toFixed(1)}`).join("");

export class Theatre {
  run: TrainingRun;
  result: RunResult | null = null;
  segments: Segment[] = [];
  drawn = 0;
  /** The lowest loss that still counts, leaving out the wobble. */
  private low = START - 0.5;
  /** How far the run had got before the newest stretch. */
  private before = 0;
  /** How a finished run compares with the one before it. */
  private compared = "";
  private pushing = false;
  /** What a lost run left on the evidence board. */
  private kept = "";
  /** What's open to the player after a run that came to nothing. */
  private options = "";
  private frame = 0;
  private repaint: () => void;
  private readonly rival: number;
  private readonly own: number | null;

  constructor(g: Game, before: Game, repaint: () => void) {
    this.run = g.run!;
    this.repaint = repaint;
    this.rival = frontierAt(g.quarter, this.run.modality);
    this.own = bestModel(before, this.run.modality)?.score ?? null;
    this.addPart(g.run!);
  }

  get animating() {
    return this.drawn < 1;
  }

  /** How far along the newest stretch the curve has been drawn. */
  private get reached() {
    const { pts } = this.segments.at(-1)!;
    return Math.min(pts.length, Math.max(2, Math.ceil(this.drawn * pts.length)));
  }

  /** What the overlay should feel like right now. Says nothing the curve hasn't shown yet. */
  get mood(): RunMood {
    if (this.result && !this.animating) {
      if (this.result.kind !== "finished") return "lost";
      return this.result.score! >= this.rival ? "won" : "behind";
    }
    const { hot } = this.segments.at(-1)!;
    const at = this.reached - 1;
    if (hot && at > hot[0] && at <= hot[1]) return "alarm";
    return this.animating ? "running" : "waiting";
  }

  /** Moves on after the player's choice. */
  update(g: Game, choice: "continue" | "rollBack" | "pushOn") {
    const at = this.run.stage / PARTS;
    this.pushing = choice === "pushOn";
    if (choice === "continue") {
      if (g.run) this.addPart(g.run);
      else this.addPart({ ...this.run, stage: PARTS, spike: false }, g.lastRun!.score!);
    } else if (choice === "rollBack") {
      this.low = Math.min(START - 0.5, Math.max(this.low, pauseLoss(g.run!.forecasts.at(-1)!)));
      this.play(this.fall(this.undo(at), [at, this.low]));
    } else {
      // The loss hangs at its peak for a moment, looking the same whichever way it will go.
      const [, peak] = this.lastPoint();
      const hold = Array.from({ length: 40 }, (_, i): Pt => [at + i * 0.0012, Math.min(HIGH, peak + (Math.random() - 0.5) * 0.5)]);
      const from = hold.at(-1)![0];
      if (g.run) {
        this.play([...hold, ...this.fall([from, peak], [from + 0.04, this.low], 4)], [-1, hold.length]);
      } else {
        const climb = Array.from({ length: 12 }, (_, i): Pt => [from + i * 0.004, peak + (HIGH - peak) * (i / 11)]);
        this.play([...hold, ...climb], [-1, hold.length + climb.length]);
      }
    }
    if (g.run) this.run = g.run;
    else this.result = g.lastRun;
    if (this.result?.kind === "finished") this.compared = comparedWithLast(g);
    if (this.result?.kind === "lost") this.kept = forecastKept(g);
    if (this.result) this.options = optionsAfterRun(g);
  }

  skip() {
    cancelAnimationFrame(this.frame);
    this.drawn = 1;
    this.repaint();
  }

  private lastPoint = () => this.segments.at(-1)!.pts.at(-1)!;

  private addPart(run: TrainingRun, final?: number) {
    // Pushing through a spike carries the curve a little past the pause, so pick up from there.
    const from: Pt = this.segments.length ? this.lastPoint() : [0, START];
    const p1 = run.stage / PARTS;
    this.low = Math.min(this.low, final === undefined ? pauseLoss(run.forecasts.at(-1)!) : endLoss(final));
    const pts = this.fall(from, [p1, this.low], this.segments.length ? 1 : 4);
    const calm = pts.length - 1;
    if (run.spike) {
      const base = this.low;
      for (let i = 1; i <= 8; i++) pts.push([p1, base + Math.min(3.2, HIGH - 0.6 - base) * (i / 8)]);
    }
    this.play(pts, run.spike ? [calm, pts.length] : null);
  }

  /** A wobbling fall that is never lower than where it ends. */
  private fall([p0, l0]: Pt, [p1, l1]: Pt, bend = 1): Pt[] {
    const n = Math.max(8, Math.round((p1 - p0) * 200));
    return Array.from({ length: n + 1 }, (_, i): Pt => {
      const t = i / n;
      const wobble = (Math.random() - 0.5) * 0.34 * Math.sin(Math.PI * t) ** 0.5;
      return [p0 + (p1 - p0) * t, i === n ? l1 : Math.max(l1, l0 + (l1 - l0) * fallen(t, bend) + wobble)];
    });
  }

  /** Throws away the curve from just before it first got down to the lowest loss that still counts, and says where that was. */
  private undo(at: number): Pt {
    const tooFar = ([p, l]: Pt) => l <= this.low || p >= at - 0.05;
    const i = this.segments.findIndex(({ pts }) => pts.some(tooFar));
    const { pts, hot } = this.segments[i]!;
    // Each stretch starts where the last one ended, so its first point is never too far.
    const cut = pts.findIndex(tooFar) - 1;
    this.segments.splice(i, 1,
      { pts: pts.slice(0, cut + 1), hot: null },
      { pts: pts.slice(cut), hot: hot && [hot[0] - cut, hot[1] - cut] });
    for (const segment of this.segments.slice(i + 1)) segment.undone = true;
    return pts[cut]!;
  }

  private play(pts: Pt[], hot: Segment["hot"] = null) {
    if (this.segments.length) this.before = this.lastPoint()[0];
    this.segments.push({ pts, hot });
    cancelAnimationFrame(this.frame);
    if (still() || document.hidden) {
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
    if (this.result && !this.animating) return this.run.rent;
    const pts = this.segments.at(-1)!.pts;
    const p = Math.max(this.before, pts[Math.min(pts.length - 1, Math.floor(this.drawn * pts.length))]![0]);
    return this.run.rent * Math.min(this.pushing ? this.run.stage / PARTS : 1, p);
  }

  chart(): string {
    const mood = this.mood;
    const lines = this.segments.map((seg, i) => {
      const last = i === this.segments.length - 1;
      const pts = last ? seg.pts.slice(0, this.reached) : seg.pts;
      const head = pts.at(-1)!;
      const [from, to] = seg.hot ? [Math.max(0, seg.hot[0]), seg.hot[1]] : [pts.length, pts.length];
      const stretches = [pts.slice(0, from + 1), pts.slice(from, to + 1), pts.slice(to)];
      return stretches.map((part, k) => (part.length > 1 ? `<path class="loss ${k === 1 ? "hot" : ""} ${seg.undone ? "undone" : ""}" d="${path(part)}"/>` : "")).join("") +
        (last ? `<circle class="head ${mood}" cx="${px(head[0])}" cy="${py(head[1])}" r="${mood === "alarm" || mood === "won" ? 8 : 5}"/>` : "");
    }).join("");

    const parts = Array.from({ length: PARTS - 1 }, (_, i) => {
      const p = (i + 1) / PARTS;
      return `<line class="grid" x1="${px(p)}" x2="${px(p)}" y1="${T}" y2="${H - B}"/><text class="tick" x="${px(p)}" y="${H - B + 18}" text-anchor="middle">${p * 100}%</text>`;
    }).join("");

    let cone = "";
    if (!this.animating && !this.result && !this.run.spike) {
      const f = this.run.forecasts.at(-1)!;
      const [p0, l0] = this.lastPoint();
      const edge = (side: number): Pt[] => Array.from({ length: 21 }, (_, i) => {
        return [p0 + (1 - p0) * (i / 20), l0 + (Math.min(l0, endLoss(f.value + side * f.margin)) - l0) * fallen(i / 20)];
      });
      cone = `<path class="cone" d="${path([...edge(1), ...edge(-1).reverse()])}Z"/>`;
    }

    const done = this.result && !this.animating ? this.result.score : null;
    const labels = [
      { c: this.rival, text: `Best rival ${score(this.rival)}`, cls: "rival" },
      ...(this.own === null ? [] : [{ c: this.own, text: `Your model ${score(this.own)}`, cls: "own" }]),
      ...(done === null ? [] : [{ c: done, text: `This run ${score(done)}`, cls: "result" }]),
    ].map((t) => ({ ...t, y: py(endLoss(t.c)), at: py(endLoss(t.c)) })).sort((a, b) => a.y - b.y);
    labels.forEach((t, i) => { if (i) t.at = Math.max(t.at, labels[i - 1]!.at + 18); });
    const targets = labels.map((t) =>
      `${t.cls === "result" ? "" : `<line class="target ${t.cls}" x1="${L}" x2="${px(1)}" y1="${t.y}" y2="${t.y}"/>`}<text class="target-label ${t.cls}" x="${px(1) + (t.cls === "result" ? 15 : 10)}" y="${t.at + 4}">${t.text}</text>`).join("");

    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Training loss falling as the run progresses. Lower is better.">
      <line class="base" x1="${L}" x2="${px(1)}" y1="${H - B}" y2="${H - B}"/>${parts}${targets}${cone}${lines}
      <text class="tick" x="${L}" y="${T - 6}">Loss (lower is better)</text>
      <text class="tick" x="${px(1)}" y="${H - B + 18}" text-anchor="middle">Finish</text></svg>`;
  }

  panel(): string {
    const { run, result } = this;
    const f = run.forecasts.at(-1)!;
    if (this.animating) {
      return `<p class="run-status">${this.pushing ? "Pushing on. Will it come back down?" : "Training…"}</p><button class="ghost" data-run="skip">Skip ahead</button>`;
    }
    if (result?.kind === "lost") {
      return `<h3>The run is lost</h3><p>The loss never came back down. ${run.rent ? `All ${money(run.rent)} is gone` : "Your machines' quarter is gone"} and there is no model.</p><p>${this.kept}</p><p>${this.options}</p>
        <button class="primary" data-run="close">Back to the company</button>`;
    }
    if (result?.kind === "finished") {
      const s = result.score!;
      const gap = s - this.rival;
      return `<p class="reveal" aria-hidden="true"><b id="reveal">${score(s)}</b> ±${C.finalMargin}</p>
        <h3><span class="sr">Your model scores ${score(s)} ±${C.finalMargin}. </span>${gap >= 0 ? `You beat the best rival by ${score(gap)}` : `${score(-gap)} behind the best rival`}</h3>
        <p>${result.adopted && this.own !== null && s <= this.own ? "Your best model scores higher, but this one's techniques make it better for some products." : gap >= 0 && result.adopted ? "Nobody has a better model, for now." : !result.adopted ? "" : this.own === null ? "It works, but nobody will be impressed yet." : "It's the best you've built, but not the best there is."}
        ${result.adopted ? "" : "It doesn't beat the model you already have, so you'll keep using that one."}</p>
        ${this.compared && `<p>${this.compared}</p>`}${this.options && `<p>${this.options}</p>`}
        <button class="primary" data-run="close">Back to the company</button>`;
    }
    const kill = `<button class="ghost" data-run="kill">${killChoice(run)}</button>`;
    if (run.spike) {
      return `<h3 class="alarm">The loss has spiked</h3>
        <p>Before this, the forecast was ${score(f.value)} ±${f.margin}.</p>
        <div class="choices">
          <button class="primary" data-run="rollBack">Roll back<small>Safe, but wastes ${Math.round((1 - C.rollbackKeeps) * 100)}% of the run's effect</small></button>
          <button class="danger" data-run="pushOn">Push on<small>A coin flip on the whole run</small>
            <span class="odds"><span>It recovers</span><span>${run.rent ? `All ${money(run.rent)}` : "The run"} is lost</span></span></button>
          ${kill}</div>`;
    }
    return `<h3>Forecast: ${score(f.value)} ±${f.margin}</h3>
      <p>About two runs in three finish inside that range.${run.stage < FORECAST_STAGES ? " The next one will be tighter." : " This is the last look before it finishes."}</p>
      <div class="choices"><button class="primary" data-run="continue">${run.stage < FORECAST_STAGES ? "Keep training" : "Finish the run"}</button>${kill}</div>`;
  }
}
