import assert from "node:assert/strict";
import { test } from "node:test";
import { apply, newGame } from "../src/sim/game.ts";
import type { Game } from "../src/sim/game.ts";
import { endLoss, Theatre } from "../src/ui/theatre.ts";

// Everything is drawn at once for people who prefer less motion, so no browser is needed.
Object.assign(globalThis, { matchMedia: () => ({ matches: true }), cancelAnimationFrame: () => {} });

/** Plays a whole run on the overlay, answering any spike the same way. */
function watch(seed: number, size: number, answer: "rollBack" | "pushOn", each = (_: Theatre, __: Game) => {}) {
  const before = { ...newGame(seed), cash: 1e5 };
  let g = apply(before, { type: "train", family: seed % 2 ? "Attention" : "Recurrent", size });
  const theatre = new Theatre(g, before, () => {});
  each(theatre, g);
  while (g.run) {
    const choice = g.run.spike ? answer : "continue";
    g = apply(g, { type: choice });
    theatre.update(g, choice);
    each(theatre, g);
  }
  return { theatre, result: g.lastRun! };
}

/** The curve that still counts, without its spikes. */
const calm = (t: Theatre) => t.segments.filter((s) => !s.undone).flatMap(({ pts, hot }) =>
  pts.filter((_, i) => !hot || i <= hot[0] || i > hot[1]));

test("a finished model is the lowest point of the training curve, at the loss its score stands for", () => {
  let finished = 0, rolledBack = 0, off = 0;
  for (const size of [200, 3200, 32000]) {
    for (const answer of ["rollBack", "pushOn"] as const) {
      for (let seed = 1; seed <= 1000; seed++) {
        const { theatre, result } = watch(seed, size, answer);
        if (result.kind !== "finished") continue;
        finished++;
        if (result.run.rolledBackAt) rolledBack++;
        const losses = calm(theatre).map(([, loss]) => loss), end = losses.at(-1)!;
        assert.equal(end, Math.min(...losses), `seed ${seed}, size ${size}, ${answer}`);
        if (Math.abs(end - endLoss(result.score!)) > 1e-9) off++;
      }
    }
  }
  assert.ok(finished > 4000 && rolledBack > 800, `${finished} finished, ${rolledBack} rolled back`);
  // A run can always be unluckier than the curve left room for, but hardly ever is.
  assert.ok(off <= 5, `${off} of ${finished} ended away from their score`);
});

test("the curve never says how a run will end before it does", () => {
  const random = Math.random;
  Math.random = () => 0.5;
  try {
    for (let seed = 1; seed <= 50; seed++) {
      const before = newGame(seed);
      const g = apply(before, { type: "train", family: "Attention", size: 400 });
      const other = structuredClone(g);
      other.secret.run!.final -= 40;
      assert.equal(new Theatre(g, before, () => {}).chart(), new Theatre(other, before, () => {}).chart());
    }
  } finally {
    Math.random = random;
  }
});

test("the money spent never goes down, even when a run is rolled back", () => {
  for (let seed = 1; seed <= 200; seed++) {
    let spent = 0;
    watch(seed, 400, "rollBack", (t) => {
      // From the first moment of the newest stretch to its last.
      for (t.drawn = 0; t.drawn < 1; t.drawn += 0.25) {
        assert.ok(t.spent >= spent, `seed ${seed}: ${t.spent} after ${spent}`);
        spent = t.spent;
      }
      assert.ok(t.spent >= spent);
      spent = t.spent;
    });
  }
});
