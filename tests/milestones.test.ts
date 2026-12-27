import assert from "node:assert/strict";
import { test } from "node:test";
import { CONFIG, PRODUCT_IDS } from "../src/sim/config.ts";
import type { ProductId } from "../src/sim/config.ts";
import { apply, newGame } from "../src/sim/game.ts";
import type { Action, Game, Model } from "../src/sim/game.ts";
import { captionFor, cuesFor } from "../src/ui/milestones.ts";
import type { Cue } from "../src/ui/milestones.ts";
import type { TechniqueId } from "../src/sim/config.ts";

/** Plays actions in order and lists the scenes each one earned, as the page does. */
function play(start: Game, actions: Action[]) {
  let game = start;
  const seen = new Set<Cue["id"]>();
  const earned = actions.map((a) => {
    const before = game;
    game = apply(game, a);
    const cues = cuesFor(before, a, game, seen);
    cues.forEach((c) => seen.add(c.id));
    return cues.map((c) => c.id);
  });
  return { game, earned };
}

/** A game whose next training run goes smoothly, so tests don't depend on a spike. */
function smooth(change: Partial<Game> = {}): Game {
  for (let seed = 1; ; seed++) {
    const g = { ...newGame(seed), cash: 1e5, ...change };
    if (apply(g, { type: "train", family: "Attention", budget: 400 }).secret.run!.spikeAt === null) return g;
  }
}

const train: Action = { type: "train", family: "Attention", budget: 400 };
const coder: Model = { modality: "text", family: "Attention", score: 40, margin: 2, quarter: 1, techniques: ["tools"] };
const finish: Action[] = [{ type: "continue" }, { type: "continue" }, { type: "continue" }];

test("the first test installs the rack, and later tests show nothing", () => {
  const t: Action = { type: "test", family: "Recurrent", budget: 50 };
  assert.deepEqual(play(newGame(1), [t, t]).earned, [["rack"], []]);
});

test("a first run without any tests shows the rack, then training, then the model's first words", () => {
  const { earned } = play(smooth(), [train, ...finish]);
  assert.deepEqual(earned, [["rack", "training"], [], [], ["words"]]);
});

test("killing the first run saves the first words for the run that finishes", () => {
  const { game, earned } = play(smooth({ focus: 9 }), [train, { type: "kill" }]);
  assert.deepEqual(earned, [["rack", "training"], []]);
  assert.equal(cuesFor(game, { type: "continue" }, { ...game, models: [{ modality: "text", family: "Attention", score: 20, margin: 2, quarter: 1, techniques: [] }] }, new Set())[0]!.id, "words");
});

test("launching and raising each get their own scene, once", () => {
  const g = smooth({ focus: 20, engineers: 2 });
  const raise: Action = { type: "raise", amount: 500 };
  const { game, earned } = play(g, [
    train, ...finish, { type: "launch", product: "chat" }, { type: "launch", product: "api" }, raise,
  ]);
  assert.deepEqual(earned.slice(4), [["launch"], [], ["board"]]);
  const later: Game = { ...game, quarter: 7, revenue: 500 };
  assert.deepEqual(cuesFor(later, raise, apply(later, raise), new Set(["board"])), [], "the board only arrives with the first round");
});

test("a new hire's scene waits until they start", () => {
  const { earned } = play(newGame(1), [{ type: "hire", role: "engineer" }, { type: "endQuarter" }, { type: "hire", role: "researcher" }, { type: "endQuarter" }]);
  assert.deepEqual(earned, [[], ["hire"], [], []]);
});

test("each way the game can end has its scene, and nothing else plays alongside it", () => {
  const end: Action = { type: "endQuarter" };
  const joining = { arriving: { researcher: 1, engineer: 0 } };
  assert.deepEqual(play({ ...newGame(1), cash: 10, ...joining }, [end]).earned, [["bankrupt"]]);
  assert.deepEqual(play({ ...newGame(1), quarter: CONFIG.quarters, ...joining }, [end]).earned, [["finished"]]);
  assert.deepEqual(play({ ...newGame(1), quarter: 8, board: { target: 500, due: 5, confidence: 1 } }, [end]).earned, [["ousted"]]);
});

test("until the game ends, scenes are the same whatever the hidden truth is", () => {
  const actions: Action[] = [
    { type: "test", family: "Recurrent", budget: 50 }, train, ...finish,
    { type: "launch", product: "chat" }, { type: "raise", amount: 500 }, { type: "hire", role: "engineer" }, { type: "endQuarter" },
  ];
  let game = smooth({ focus: 20 });
  for (const a of actions) {
    const before = game;
    game = apply(game, a);
    const twist = (g: Game): Game => ({
      ...g,
      secret: { ...g.secret, profiles: { text: { Recurrent: "plateau", Convolutional: "scaler", Attention: "steady" } }, hotMarket: "Consumer", takeoff: 1, secondTakeoff: 21, strengths: { feedback: "deadEnd", context: "breakthrough", reasoning: "solid", tools: "solid", serving: "solid" }, adoptions: { feedback: 16, context: 6, reasoning: 9, tools: 12, serving: 7 }, capabilities: [-99], run: null },
    });
    const show = (b: Game, g: Game) => cuesFor(b, a, g, new Set()).map((c) => [c, captionFor(c)]);
    assert.deepEqual(show(before, game), show(twist(before), twist(game)));
  }
});

test("the first coding product gets a scene of its own, whichever it is, and it plays once", () => {
  const g: Game = { ...newGame(1), cash: 1e5, focus: 20, engineers: 4, models: [coder] };
  g.secret.capabilities = [40];
  const sell = (...products: ProductId[]) => play(g, products.map((product): Action => ({ type: "launch", product }))).earned;
  assert.deepEqual(sell("api", "cli", "gui"), [["launch"], ["coding"], []]);
  assert.deepEqual(sell("chat", "gui", "cli"), [["launch"], ["coding"], []]);
  assert.deepEqual(sell("gui", "api"), [["launch", "coding"], []], "as the very first launch, it's both firsts");
  const again = play(g, [{ type: "launch", product: "cli" }, { type: "retire", product: "cli" }, { type: "launch", product: "cli" }]);
  assert.deepEqual(again.earned, [["launch", "coding"], [], []]);
});

test("each product that could be the first launch has a caption that fits it", () => {
  const text = (product: ProductId) => captionFor({ id: "launch", product }).text;
  assert.equal(new Set(PRODUCT_IDS.map(text)).size, PRODUCT_IDS.length);
});

test("the coding scene is the same whatever tool use and the model are really worth", () => {
  for (const product of ["cli", "gui"] as const) {
    const shows = (["breakthrough", "deadEnd"] as const).map((tools) => {
      const g: Game = { ...newGame(1), models: [coder] };
      g.secret = { ...g.secret, strengths: { ...g.secret.strengths, tools }, capabilities: [tools === "deadEnd" ? -99 : 99] };
      const a: Action = { type: "launch", product };
      return cuesFor(g, a, apply(g, a), new Set()).map((c) => [c, captionFor(c)]);
    });
    assert.deepEqual(shows[0], shows[1]);
  }
});

const step = (technique: TechniqueId): Action => ({ type: "research", technique });
const next: Action = { type: "endQuarter" };

test("the first technique finished gets a scene, once, and the steps before it don't", () => {
  const { earned } = play({ ...newGame(1), cash: 1e4 }, [
    step("feedback"), next, step("feedback"), next, step("feedback"), next, step("context"), next, step("context"), next, step("context"),
  ]);
  assert.deepEqual(earned, [[], [], [], [], ["technique"], [], [], [], [], [], []]);
});

test("the scene for a technique names it but looks the same however strong it is", () => {
  const shown = (["breakthrough", "deadEnd"] as const).map((strength) => {
    const g = newGame(1);
    let after: Game = { ...g, secret: { ...g.secret, strengths: { ...g.secret.strengths, context: strength } } };
    let before = after;
    for (const a of [step("context"), next, step("context"), next, step("context")]) {
      before = after;
      after = apply(after, a);
    }
    return cuesFor(before, step("context"), after, new Set()).map((c) => [c, captionFor(c)] as const);
  });
  assert.deepEqual(shown[0], shown[1]);
  assert.match(JSON.stringify(shown[0]), /longer context/i);
});
