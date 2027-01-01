import assert from "node:assert/strict";
import { test } from "node:test";
import { CONFIG as C, MODALITIES, PRODUCT_IDS, PRODUCTS } from "../src/sim/config.ts";
import type { ProductId } from "../src/sim/config.ts";
import { apply, burn, frontierAt, newGame, poolLeft } from "../src/sim/game.ts";
import type { Action, Game, Model } from "../src/sim/game.ts";
import { captionFor, cuesFor, firstFilm, firstPicture, firstVoice, GALLERY, MOST_AT_ONCE, schedule } from "../src/ui/milestones.ts";
import type { Cue } from "../src/ui/milestones.ts";
import { Iso } from "../src/ui/iso.ts";
import { TABBY } from "../src/ui/props.ts";
import { sceneFor } from "../src/ui/scenes.ts";
import type { TechniqueId } from "../src/sim/config.ts";

/** Plays actions in order and lists the scenes each one earned, and those that followed it on screen, as the page does. */
function play(start: Game, actions: Action[]) {
  let game = start;
  const seen = new Set<Cue["id"]>();
  const shown: Cue["id"][][] = [];
  let waiting: Cue[] = [];
  const earned = actions.map((a) => {
    const before = game;
    game = apply(game, a);
    const cues = cuesFor(before, a, game, seen);
    cues.forEach((c) => seen.add(c.id));
    const { now, later } = schedule(a, game, cues, waiting);
    waiting = later;
    shown.push(now.map((c) => c.id));
    return cues.map((c) => c.id);
  });
  return { game, earned, shown };
}

/** A game whose next training run goes smoothly, so tests don't depend on a spike. */
function smooth(change: Partial<Game> = {}): Game {
  for (let seed = 1; ; seed++) {
    const g = { ...newGame(seed), cash: 1e5, ...change };
    if (apply(g, { type: "train", family: "Attention", size: 400 }).secret.run!.spikeAt === null) return g;
  }
}

/** A strong company at the end of a quarter in which everything that can happen at once does. */
function busy(): Game {
  const g: Game = {
    ...newGame(1), quarter: 6, cash: 5000, models: [coder], products: [{ id: "chat", since: 2, effort: "normal" }],
    arriving: { researcher: 1, engineer: 0 }, rounds: [{ amount: 500, quarter: 2 }, { amount: 500, quarter: 6 }],
  };
  g.secret = { ...g.secret, hotMarket: "Consumer", takeoff: 6, capabilities: [60] };
  return g;
}

/** A game whose first run spikes straight away, and is then lost or survives being pushed on. */
function spiky(lost: boolean): Game {
  for (let seed = 1; ; seed++) {
    const g = { ...newGame(seed), cash: 1e5, focus: 20 };
    const run = apply(g, train);
    if (run.run!.spike && (apply(run, { type: "pushOn" }).lastRun?.kind === "lost") === lost) return g;
  }
}

const next: Action = { type: "endQuarter" };
const train: Action = { type: "train", family: "Attention", size: 400 };
const coder: Model = { modality: "text", family: "Attention", score: 40, margin: 2, quarter: 1, techniques: ["tools"] };
const finish: Action[] = [{ type: "continue" }, { type: "continue" }, { type: "continue" }];

test("the first test installs the rack, and later tests show nothing", () => {
  const t: Action = { type: "test", family: "Recurrent", size: 50 };
  assert.deepEqual(play(newGame(1), [t, t]).earned, [["rack"], []]);
});

test("a first run without any tests shows the rack, then training, then the model's first words and how it compares", () => {
  const { earned } = play(smooth(), [train, ...finish]);
  assert.deepEqual(earned, [["rack", "training"], [], [], ["words", "ahead"]]);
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
  // Everything a quarter's end can earn at once, all of which gives way.
  const joining = { ...busy(), board: null };
  assert.deepEqual(play({ ...joining, cash: 10, products: [] }, [end]).earned, [["bankrupt"]]);
  assert.deepEqual(play({ ...joining, quarter: C.quarters }, [end]).earned, [["finished"]]);
  assert.deepEqual(play({ ...joining, quarter: 8, board: { target: 1e6, due: 5, confidence: 1 } }, [end]).earned, [["ousted"]]);
});

test("the last night looks back over as many years as the game lasted", () => {
  const night: Cue = { id: "finished", worth: 6000 };
  const usual = C.quarters;
  try {
    for (const [quarters, title, text] of [
      [32, "The last night of 2024", "Eight years ago this was four people in a garage."],
      [40, "The last night of 2026", "Ten years ago this was four people in a garage."],
    ] as const) {
      C.quarters = quarters;
      assert.deepEqual(captionFor(night), { title, text });
    }
  } finally { C.quarters = usual; }
});

test("the headquarters grows with the final score, and a longer game leaves room for bigger ones", () => {
  const floors = (worth: number) => Number(/rises to (\d+) floors/.exec(sceneFor({ id: "finished", worth }).alt)![1]);
  const usual = C.quarters;
  const scores = [0, 3520, 135728, 177031, 350000, 2000000];
  try {
    C.quarters = 32;
    assert.deepEqual(scores.map(floors), [2, 6, 15, 16, 16, 16]);
    C.quarters = 40;
    assert.deepEqual(scores.map(floors), [2, 6, 15, 16, 18, 20]);
    // The tallest has the highest notes, and a browser has to be able to play them.
    const { sounds } = sceneFor({ id: "finished", worth: 2000000 });
    assert.ok(sounds!.every((s) => s.kind === "voice" || Math.max(s.pitch, s.to ?? 0) <= 8000));
  } finally { C.quarters = usual; }
});

/** The same game with every hidden truth changed, but nothing the player has seen. */
const twist = (g: Game): Game => ({
  ...g,
  secret: { ...g.secret, profiles: { text: { Recurrent: "plateau", Convolutional: "scaler", Attention: "steady" }, image: { Recurrent: "scaler", Convolutional: "steady", Attention: "plateau" }, audio: { Recurrent: "steady", Convolutional: "plateau", Attention: "scaler" }, video: { Recurrent: "plateau", Convolutional: "scaler", Attention: "steady" } }, hotMarket: "Enterprise", takeoff: 1, secondTakeoff: 2, strengths: { feedback: "deadEnd", context: "breakthrough", reasoning: "solid", tools: "solid", serving: "solid", training: g.secret.strengths.training === "breakthrough" ? "deadEnd" : "breakthrough", shared: g.secret.strengths.shared === "breakthrough" ? "deadEnd" : "breakthrough" }, adoptions: { feedback: 16, context: 6, reasoning: 9, tools: 12, serving: 7, training: 10 }, shortage: 24, capabilities: [-99], run: null },
});

test("until the game ends, scenes are the same whatever the hidden truth is", () => {
  const seller: Game = { ...newGame(1), cash: 1e5, focus: 20, models: [coder] };
  const playthroughs: [Game, Action[]][] = [
    [smooth({ focus: 20 }), [
      { type: "test", family: "Recurrent", size: 50 }, train, ...finish,
      { type: "launch", product: "chat" }, { type: "raise", amount: 500 }, { type: "hire", role: "engineer" }, next,
    ]],
    [spiky(true), [train, { type: "pushOn" }]],
    [busy(), [next, next]],
    // The shortage is still to come, but sooner than in the game it's compared with.
    [{ ...busy(), quarter: 14, clusters: [{ bought: 14 }], secret: { ...busy().secret, shortage: 20 } }, Array<Action>(5).fill(next)],
    [{ ...seller, products: [{ id: "api", since: 1, effort: "normal" }] }, Array<Action>(8).fill(next)],
    [popular(), [everything, next]],
    [popular({ quarter: 29 }), [{ type: "deal" }, next]],
    [popular({ centres: [{ size: 2500, ordered: 27 - C.centreDelay }] }), [next]],
  ];
  const covered = new Set<Cue["id"]>();
  for (const [start, actions] of playthroughs) {
    let game = start;
    for (const a of actions) {
      const before = game;
      game = apply(game, a);
      const show = (b: Game, g: Game) => cuesFor(b, a, g, new Set()).map((c) => {
        const { alt, length } = sceneFor(c);
        return [c, captionFor(c), alt, length];
      });
      assert.deepEqual(show(before, game), show(twist(before), twist(game)));
      for (const c of cuesFor(before, a, game, new Set())) covered.add(c.id);
    }
  }
  for (const id of ["ahead", "lost", "takeoff", "profit", "managers", "machines", "centre", "waitlist", "deal"] as const) assert.ok(covered.has(id), `${id} was compared`);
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

test("the first launch of agents gets a scene of its own, once, and nothing else launched does", () => {
  const start = (strength: "breakthrough" | "deadEnd"): Game => {
    const g: Game = { ...newGame(1), quarter: PRODUCTS.agents.opens, cash: 1e5, focus: 20, engineers: 9, models: [{ ...coder, score: 70, techniques: ["tools", "reasoning"] }] };
    g.secret = { ...g.secret, strengths: { ...g.secret.strengths, tools: strength }, capabilities: [strength === "deadEnd" ? -99 : 99] };
    return g;
  };
  const launches = (...products: ProductId[]) => play(start("deadEnd"), products.map((product): Action => ({ type: "launch", product })));
  assert.deepEqual(launches("api", "agents", "cli").earned, [["launch"], ["agents"], ["coding"]]);
  assert.deepEqual(launches("agents", "chat").shown, [["launch", "agents"], []], "as the very first launch, it's both firsts, and no more than may play at once");
  const again = play(start("deadEnd"), [{ type: "launch", product: "agents" }, { type: "retire", product: "agents" }, { type: "launch", product: "agents" }]);
  assert.deepEqual(again.earned, [["launch", "agents"], [], []]);
  // It's the same whatever tool use and the model are really worth.
  const [strong, weak] = (["breakthrough", "deadEnd"] as const).map((strength) => {
    const g = start(strength), a: Action = { type: "launch", product: "agents" };
    return cuesFor(g, a, apply(g, a), new Set()).map((c) => [c, captionFor(c), sceneFor(c).alt]);
  });
  assert.deepEqual(strong, weak);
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

test("a market taking off gets its scene when the player is told, not when it happens, and only once", () => {
  const g = busy();
  const start: Game = { ...g, quarter: 3, rounds: [], arriving: { researcher: 0, engineer: 0 }, focus: 20, secret: { ...g.secret, takeoff: 4 } };
  const takeoffs = (from: Game, actions: Action[]) => play(from, actions).earned.map((ids) => ids.includes("takeoff"));
  assert.deepEqual(takeoffs(start, [next, next, next]), [false, true, false]);
  assert.deepEqual(takeoffs({ ...start, products: [] }, [next, next, { type: "launch", product: "chat" }, next]), [false, false, false, true], "nothing is said until they sell there");
  assert.deepEqual(takeoffs({ ...start, products: [{ id: "api", since: 2, effort: "normal" }] }, [next, next, next]), [false, false, false], "nor about a market they aren't in");
});

test("the ahead scene waits for a finished model that beats the best rival, and plays once", () => {
  const finishing = (score: number, seen: Cue["id"][] = []) => {
    const start = smooth({ focus: 20 });
    const before = [train, ...finish.slice(1)].reduce(apply, start);
    const after = apply(before, { type: "continue" });
    const ended: Game = { ...after, lastRun: { ...after.lastRun!, score } };
    return cuesFor(before, { type: "continue" }, ended, new Set<Cue["id"]>(["words", ...seen])).map((c) => c.id);
  };
  const rival = frontierAt(1);
  assert.deepEqual(finishing(rival - 0.1), []);
  assert.deepEqual(finishing(rival), [], "level isn't ahead");
  assert.deepEqual(finishing(rival + 0.1), ["ahead"]);
  assert.deepEqual(finishing(rival + 0.1, ["ahead"]), []);
});

test("a run lost after pushing on gets a scene, and one that survives, is stopped or rolls back doesn't", () => {
  const push: Action = { type: "pushOn" };
  assert.deepEqual(play(spiky(true), [train, push]).earned, [["rack", "training"], ["lost"]]);
  assert.deepEqual(play(spiky(false), [train, push]).earned, [["rack", "training"], []]);
  assert.deepEqual(play(spiky(true), [train, { type: "kill" }]).earned, [["rack", "training"], []]);
  assert.deepEqual(play(spiky(true), [train, { type: "rollBack" }]).earned, [["rack", "training"], []]);
  const { game } = play(spiky(true), [train, push]);
  assert.deepEqual(cuesFor(game, { type: "scout" }, apply(game, { type: "scout" }), new Set()), [], "the run stays on record, but its scene is over");
});

test("work done wholly on machines of your own earns no scene about a rented rack, and losing it isn't put as losing rent", () => {
  const own = { ...spiky(true), clusters: [{ bought: 0 }, { bought: 0 }] };
  const onOwn: Action = { ...train, machines: true } as Action;
  assert.deepEqual(play(own, [onOwn, { type: "pushOn" }, { type: "test", family: "Attention", size: 50 }]).earned, [["training"], ["lost"], ["rack"]]);
  assert.match(captionFor({ id: "lost", rent: 0 }).text, /^Along with all the work your machines did on it\./);
  assert.match(captionFor({ id: "lost", rent: 0, deal: true }).text, /^Along with all the compute that went into it\./);
  assert.doesNotMatch(sceneFor({ id: "lost", rent: 0 }).alt, /\$/);
  assert.match(sceneFor({ id: "lost", rent: 0 }).alt, /a run that cost no rent, only its machines' time,/);
  // With the cloud deal doing it all, there may be no machines to speak of.
  assert.match(sceneFor({ id: "lost", rent: 0, deal: true }).alt, /a run that cost no rent, only the compute that went into it,/);
});

test("the managers' scene plays in the quarter their extra focus starts, and not when the money lands", () => {
  const start: Game = { ...busy(), quarter: 8, focus: 4, rounds: [{ amount: 500, quarter: 1 }], board: { target: 100, due: 5, confidence: 3 }, revenue: 500, arriving: { researcher: 0, engineer: 0 } };
  const { game, earned } = play(start, [{ type: "raise", amount: 500 }, next, next]);
  assert.deepEqual(earned.map((ids) => ids.includes("managers")), [false, true, false]);
  assert.equal(game.focus, C.focus + C.managersFocus);
});

test("the first quarter that pays for itself gets a scene, and consulting doesn't count towards it", () => {
  const profits = (g: Game, actions: Action[]) => play(g, actions).earned.map((ids) => ids.includes("profit"));
  assert.deepEqual(profits(busy(), [next, next]), [true, false], "once");
  const idle: Game = { ...newGame(1), focus: 9, researchers: 0, engineers: 0 };
  const consulting: Action[] = [{ type: "consult" }, { type: "consult" }, next];
  assert.ok(play(idle, consulting).game.cash > idle.cash, "the quarter as a whole made money");
  assert.deepEqual(profits(idle, consulting), [false, false, false]);
});

test("the second payment on a data centre doesn't stop a quarter from paying for itself", () => {
  const g: Game = { ...busy(), cash: 9000 };
  const { game, earned } = play({ ...g, centres: [{ size: 2500, ordered: g.quarter + 1 - C.centreDelay }] }, [next]);
  assert.ok(game.cash < g.cash);
  assert.ok(earned[0]!.includes("profit"));
});

test("a quarter whose sales cover the running costs but not the serving costs too isn't in the black", () => {
  const selling = (capability: number): Game => {
    const g = busy();
    return { ...g, secret: { ...g.secret, takeoff: 99, capabilities: [capability] } };
  };
  const between = Array.from({ length: 400 }, (_, i) => selling(i / 5)).find((g) => {
    const after = apply(g, next);
    return after.revenue > burn(g) && after.cash < g.cash;
  });
  assert.ok(between, "some company is in between");
  assert.ok(!play(between, [next]).earned[0]!.includes("profit"));
});

test("the first image model gets a scene, once, and the ones about learning to read are only for text", () => {
  const draw: Action = { ...train, modality: "image" } as Action;
  const start = smooth({ focus: 20, quarter: MODALITIES.image.opens });
  const { earned } = play(start, [draw, ...finish, draw]);
  assert.deepEqual(earned.flat(), ["rack", "picture"]);
  const drawing = { ...start, models: [{ ...coder, modality: "image" as const }] };
  const reading = play(drawing, [train, ...finish]).earned.flat();
  assert.deepEqual(reading.filter((id) => id !== "ahead"), ["rack", "training", "words"], "a text model still says hello after an image model");
});

test("the first picture depends only on the benchmark score, and is described as it's drawn", () => {
  assert.deepEqual([19.9, 20, 34.9, 35].map(firstPicture), ["smear", "legs", "legs", "likeness"]);
  assert.match(sceneFor({ id: "picture", score: 28 }).alt, /six legs/);
  assert.equal(new Set([10, 28, 45].map((score) => captionFor({ id: "picture", score }).text)).size, 3);
});

test("the first audio model and the first video model each get a scene, once, whatever else has been trained", () => {
  for (const [modality, id] of [["audio", "voice"], ["video", "film"]] as const) {
    const make: Action = { ...train, modality } as Action;
    const start = smooth({ focus: 20, quarter: MODALITIES[modality].opens, models: [coder, { ...coder, modality: "image" }] });
    assert.deepEqual(play(start, [make, ...finish, make]).earned.flat(), ["rack", id]);
  }
});

test("the first voice and the first film depend only on the benchmark score, and hint at nothing hidden", () => {
  assert.deepEqual([19.9, 20, 34.9, 35].map(firstVoice), ["cat", "muddle", "muddle", "you"]);
  assert.deepEqual([19.9, 20, 34.9, 35].map(firstFilm), ["rug", "glide", "glide", "ride"]);
  assert.match(sceneFor({ id: "voice", score: 40 }).alt, /Dinner time, puss!/);
  assert.match(sceneFor({ id: "film", score: 40 }).alt, /rides a red bicycle/);
  for (const id of ["voice", "film"] as const) {
    assert.equal(new Set([10, 28, 45].map((score) => captionFor({ id, score }).text)).size, 3);
    for (const score of [10, 28, 45]) assert.doesNotMatch(`${sceneFor({ id, score }).alt} ${captionFor({ id, score }).text}`, /Recurrent|Convolutional|Attention|scale/);
  }
  for (const modality of ["audio", "video"] as const) {
    const making: Action[] = [{ ...train, modality } as Action, ...finish.slice(1)];
    const finishing = making.reduce(apply, smooth({ focus: 20, quarter: MODALITIES[modality].opens }));
    const after = apply(finishing, { type: "continue" });
    const show = (b: Game, g: Game) => cuesFor(b, { type: "continue" }, g, new Set()).map((c) => [c, captionFor(c), sceneFor(c).alt]);
    assert.equal(show(finishing, after).length, 1);
    assert.deepEqual(show(finishing, after), show(twist(finishing), twist(after)));
  }
});

test("the first machines bought get a scene in the quarter they arrive, once, however many come", () => {
  const buy: Action = { type: "buy" };
  const { earned } = play({ ...newGame(1), cash: 1e5, focus: 9 }, [buy, buy, next, buy, next, next]);
  assert.deepEqual(earned, [[], [], ["machines"], [], [], []]);
});

test("the machines' scene never waits for a later quarter, when they might have been sold", () => {
  const start: Game = { ...busy(), clusters: [{ bought: 6 }] };
  assert.deepEqual(play(start, [next]).shown, [["takeoff", "machines"]]);
});

test("the first data centre gets a scene in the quarter it arrives, once, and ordering one doesn't", () => {
  const build: Action = { type: "build", size: 2500 };
  const { earned } = play({ ...newGame(1), quarter: C.centreFrom, cash: 1e6, focus: 9 }, [build, next, build, next, next, next, next]);
  assert.deepEqual(earned.map((ids) => ids.includes("centre")), [false, false, false, false, false, true, false]);
  assert.deepEqual(play({ ...newGame(1), quarter: C.centreFrom, cash: 1e6, focus: 9 }, [build, build, ...Array<Action>(4).fill(next)]).earned.flat().filter((id) => id === "centre").length, 1, "two at once are still one first");
});

test("the headquarters gets a scene when its first stage opens, once, and paying for it doesn't", () => {
  const hq: Action = { type: "headquarters" };
  const { earned } = play({ ...newGame(1), quarter: C.headquartersFrom, cash: 1e6, focus: 9 }, [hq, next, hq, next, next]);
  assert.deepEqual(earned.map((ids) => ids.includes("headquarters")), [false, true, false, false, false]);
});

test("a rival gets a scene when it moves in, and the data centre that comes with it doesn't get one of its own", () => {
  const g: Game = { ...newGame(1), quarter: 33, cash: 1e6, focus: 9 };
  g.secret = { ...g.secret, seller: { quarter: 34, adds: 0.3, books: 0.3 } };
  const { earned } = play(g, [next, { type: "inspect" }, { type: "acquire" }, next, next]);
  assert.deepEqual(earned.map((ids) => ids.filter((id) => id === "buyout" || id === "centre")), [[], [], [], ["buyout"], []]);
});

test("chips of your own get a scene when they first work, and neither paying for them nor one that fails does", () => {
  const g: Game = { ...newGame(1), quarter: 29, cash: 1e6, focus: 9 };
  const chipScenes = (luck: number) => play({ ...g, secret: { ...g.secret, chips: [luck, 0, 0] } }, [{ type: "chips", design: "bold" }, next, next, next, next, next]).earned.map((ids) => ids.includes("chips"));
  assert.deepEqual(chipScenes(0.1), [false, false, false, false, true, false]);
  assert.ok(!chipScenes(0.9).includes(true));
});

test("the data centre's scene never waits either, whatever else comes in the same quarter", () => {
  const start: Game = { ...busy(), centres: [{ size: 2500, ordered: 7 - C.centreDelay }], cash: 1e5 };
  assert.deepEqual(play(start, [next]).shown, [["takeoff", "centre"]]);
  // Machines can be sold too, and a takeoff can't, so with both of them it's the takeoff that waits.
  assert.deepEqual(play({ ...start, clusters: [{ bought: 6 }] }, [next, next]).shown, [["centre", "machines"], ["takeoff", "profit"]]);
  const last: Game = { ...start, quarter: C.quarters, centres: [{ size: 2500, ordered: C.quarters + 1 - C.centreDelay }] };
  assert.deepEqual(play(last, [next]).shown, [["finished"]]);
});

/** A company with plenty of customers, on a day when an experiment can take all the compute there is. */
const popular = (change: Partial<Game> = {}): Game => {
  const g: Game = { ...newGame(1), quarter: 26, cash: 1e5, focus: 9, models: [coder], products: [{ id: "api", since: 2, effort: "normal" }], ...change };
  g.secret = { ...g.secret, capabilities: [40] };
  return g;
};
const everything: Action = { type: "test", family: "Attention", size: 8240 };

test("the first quarter in which customers are turned away gets a scene, once, and a quarter with enough for everyone doesn't", () => {
  const { earned } = play(popular(), [next, { ...everything, size: 8000 }, next, { ...everything, size: 8700 }, next]);
  assert.ok(!earned[0]!.includes("waitlist"));
  assert.equal(earned.flat().filter((id) => id === "waitlist").length, 1);
  assert.ok(play(popular(), [everything, next]).earned[1]!.includes("waitlist"));
});

test("signing the cloud deal gets a scene at once, and nothing that comes of it later does", () => {
  const { earned, shown } = play(popular({ quarter: 29 }), [{ type: "deal" }, ...Array<Action>(8).fill(next)]);
  assert.deepEqual([earned[0], shown[0]], [["deal"], ["deal"]]);
  assert.ok(!earned.slice(1).flat().includes("deal"));
});

test("signing the first contract gets a scene at once, and neither the next one nor breaking it does", () => {
  const sign: Action = { type: "sign" };
  // Good enough for anyone.
  const start = popular({ quarter: 30, models: [{ ...coder, score: 99 }] });
  const first = play(start, [next, sign, next, sign]);
  assert.deepEqual([first.earned[1], first.shown[1]], [["contract"], ["contract"]]);
  const { earned, game } = play(first.game, [{ ...everything, size: Math.floor(poolLeft(first.game)) }, next]);
  assert.equal(game.contracts.filter((c) => c.broken).length, 2);
  assert.ok(![...first.earned.slice(2), ...earned].flat().includes("contract"));
});

test("the waiting list waits its turn behind a takeoff and the first machines, and gives way to an ending", () => {
  const g = popular({ clusters: [{ bought: 26 }], arriving: { researcher: 1, engineer: 0 } });
  const { shown } = play({ ...g, focus: 9 }, [everything, next, next]);
  assert.deepEqual(shown.slice(1), [["takeoff", "machines"], ["profit", "waitlist"]]);
  assert.deepEqual(play({ ...g, cash: 5000 }, [everything, next]).shown[1], ["bankrupt"]);
});

test("no action is followed by more than two scenes, and the rest play when later quarters end", () => {
  const { earned, shown } = play({ ...busy(), focus: 20 }, [next, step("feedback"), next, next]);
  assert.deepEqual(earned, [["takeoff", "profit", "managers", "hire"], [], [], []]);
  assert.deepEqual(shown, [["takeoff", "profit"], [], ["managers", "hire"], []]);
});

test("scenes left waiting come after newer ones, and an ending plays without them", () => {
  const g = newGame(1);
  const waiting: Cue[] = [{ id: "managers" }, { id: "hire", role: "engineer" }];
  assert.deepEqual(schedule(next, g, [{ id: "profit" }], waiting), { now: [{ id: "profit" }, waiting[0]], later: [waiting[1]] });
  assert.deepEqual(schedule(train, g, [{ id: "rack" }], waiting), { now: [{ id: "rack" }], later: waiting }, "only a quarter's end lets them in");
  const ending: Cue = { id: "bankrupt", quarter: 3 };
  assert.deepEqual(schedule(next, { ...g, outcome: "bankrupt" }, [ending], waiting), { now: [ending], later: [] });
  assert.equal(MOST_AT_ONCE, 2);
});

test("the gallery has every kind of scene, and each is described and about the right length", () => {
  // Listed as a record so that adding a scene without showing it here won't compile.
  const every: Record<Cue["id"], true> = {
    garage: true, rack: true, training: true, words: true, picture: true, voice: true, film: true, ahead: true, lost: true, technique: true, launch: true, coding: true, agents: true,
    takeoff: true, profit: true, board: true, managers: true, hire: true, machines: true, centre: true, headquarters: true, buyout: true, chips: true, waitlist: true, deal: true, contract: true, finished: true, bankrupt: true, ousted: true,
  };
  assert.deepEqual(new Set(GALLERY.map((c) => c.id)), new Set(Object.keys(every)));
  for (const cue of GALLERY) {
    const { length, alt } = sceneFor(cue);
    assert.ok(length >= 5 && length <= 7.2, `${cue.id} lasts ${length} seconds`);
    assert.ok(alt.length > 60, `${cue.id} is described`);
    const { title, text } = captionFor(cue);
    assert.ok(title && text.length < 130, `${cue.id} has a short caption`);
  }
});

/** Draws the last moment of a scene on nothing, and lists the colours it filled with. */
function coloursAtEnd(cue: Cue): Set<unknown> {
  const used = new Set<unknown>();
  const state: Record<string | symbol, unknown> = { lineWidth: 1, globalAlpha: 1, canvas: { width: 800, height: 600 } };
  const ctx = new Proxy(state, {
    get: (_, key) => state[key] ?? (key === "fill" ? () => used.add(state.fillStyle)
      : key === "measureText" ? (text: string) => ({ width: text.length * 7 }) : () => ({ addColorStop() {} })),
    set: (_, key, value) => { state[key] = value; return true; },
  }) as unknown as CanvasRenderingContext2D;
  const scene = sceneFor(cue);
  scene.draw(new Iso(ctx, 1), scene.length);
  return used;
}

test("the office cat is in every scene by the end, which is also the still that people who prefer less motion see", () => {
  // On the first night it's only a shape at the window.
  const STRANGER = "#0b1620";
  for (const cue of GALLERY) {
    assert.ok(coloursAtEnd(cue).has(cue.id === "garage" ? STRANGER : TABBY), `${JSON.stringify(cue)} has the cat`);
    assert.match(sceneFor(cue).alt, /\bcat\b/i, `${cue.id} mentions the cat`);
  }
});
