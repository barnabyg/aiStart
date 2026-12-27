import assert from "node:assert/strict";
import { test } from "node:test";
import { apply, newGame } from "../src/sim/game.ts";
import type { Action, Game } from "../src/sim/game.ts";
import { evidenceBoard, revenueChart } from "../src/ui/charts.ts";
import { describeOffice, officeFor, remarkFor } from "../src/ui/office.ts";

/** Plays actions in order and returns every state along the way. */
function play(start: Game, actions: Action[]) {
  const states = [start];
  for (const a of actions) states.push(apply(states.at(-1)!, a));
  return states;
}

/** A rich company whose first training run goes smoothly. */
function smooth(): Game {
  for (let seed = 1; ; seed++) {
    const g = { ...newGame(seed), cash: 1e5, focus: 20 };
    if (apply(g, { type: "train", family: "Attention", budget: 800 }).secret.run!.spikeAt === null) return g;
  }
}

const story: Action[] = [
  { type: "test", family: "Recurrent", budget: 50 },
  { type: "train", family: "Attention", budget: 800 }, { type: "continue" }, { type: "continue" }, { type: "continue" },
  { type: "launch", product: "chat" }, { type: "scout" }, { type: "consult" }, { type: "raise", amount: 500 },
  { type: "hire", role: "engineer" }, { type: "endQuarter" },
  { type: "launch", product: "api" }, { type: "endQuarter" }, { type: "retire", product: "chat" }, { type: "endQuarter" },
];

test("the office starts as a bare garage and fills up as the company grows", () => {
  const states = play(smooth(), story);
  const views = states.map(officeFor);
  assert.deepEqual([views[0]!.moved, views[0]!.racks, views[0]!.staff, views[0]!.confidence, views[0]!.revenue], [false, 0, 3, null, null]);
  assert.equal(views[1]!.racks, 1);
  assert.equal(views[2]!.racks, 3);
  assert.deepEqual([views[5]!.hasModel, views[5]!.moved], [true, false]);
  assert.equal(views[6]!.moved, true);
  assert.equal(views[9]!.confidence, 3);
  assert.equal(views[10]!.joining, 1);
  assert.deepEqual([views[11]!.staff, views[11]!.joining, views[11]!.revenue], [4, 0, [1]]);
});

test("retiring everything doesn't undo the company's past", () => {
  const states = play(smooth(), [
    ...story.slice(1, 6), { type: "endQuarter" }, { type: "retire", product: "chat" }, { type: "endQuarter" },
    { type: "launch", product: "chat" }, { type: "endQuarter" },
  ]);
  const [selling, retired, idle, , again] = states.slice(6);
  const view = officeFor(idle!);
  assert.deepEqual([view.moved, view.revenue], [true, [1, 0]]);
  assert.equal(remarkFor(selling!, retired!)!.text, "Take the page down.");
  assert.equal(remarkFor(states[5]!, selling!)!.text, "Our first sales!");
  assert.equal(remarkFor(states[9]!, again!), null, "they're only first once");
});

test("the lights dim as the money runs out", () => {
  const at = (cash: number) => officeFor({ ...newGame(1), cash }).mood;
  assert.deepEqual([at(1000), at(300), at(100)], ["fine", "low", "critical"]);
});

test("the office and what people say are the same whatever the hidden truth is", () => {
  const twist = (g: Game): Game => ({
    ...g,
    secret: { profiles: { Recurrent: "plateau", Convolutional: "scaler", Attention: "steady" }, hotMarket: "Consumer", takeoff: 1, capabilities: [-99], run: null },
  });
  const states = play(smooth(), story);
  states.forEach((g, i) => {
    assert.deepEqual(officeFor(g), officeFor(twist(g)));
    assert.equal(describeOffice(officeFor(g)), describeOffice(officeFor(twist(g))));
    if (i) assert.deepEqual(remarkFor(states[i - 1]!, g), remarkFor(twist(states[i - 1]!), twist(g)));
  });
});

test("the board's target is drawn even when revenue is nowhere near it", () => {
  const g: Game = { ...newGame(1), board: { target: 900, due: 5, confidence: 3 }, history: [{ quarter: 1, revenue: 100, sales: { api: 100 }, cash: 0 }] };
  const y = Number(/class="frontier"[^>]* y1="([\d.]+)"/.exec(revenueChart(g))![1]);
  assert.ok(y >= 0 && y < 70, `target line at ${y}`);
});

test("repeated tests at one size are drawn side by side", () => {
  const e = { kind: "test", family: "Recurrent", effective: 50, cost: 50, reading: 15, margin: 2, quarter: 1 } as const;
  const svg = evidenceBoard({ ...newGame(1), evidence: [e, e, e] }, { width: 500, height: 400 });
  const xs = [...svg.matchAll(/class="hit" cx="([\d.]+)"/g)].map((m) => Number(m[1]));
  assert.equal(new Set(xs).size, 3);
});
