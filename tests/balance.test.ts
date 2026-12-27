import { test } from "node:test";
import assert from "node:assert/strict";
import { PRODUCT_IDS, SCORES_TO_BEAT, TECHNIQUE_IDS, TECHNIQUES } from "../src/sim/config.ts";
import { finishedTechniques } from "../src/sim/game.ts";
import type { Game } from "../src/sim/game.ts";
import { PLAYERS, rollBack, summarise, Table } from "../src/sim/players.ts";
import type { Player, Summary } from "../src/sim/players.ts";

const player = (name: string) => PLAYERS.find((p) => p.name.endsWith(name))!;

/** Each player's results, worked out once however many tests need them. */
const results = new Map<string, Summary>();
function run(name: string): Summary {
  if (!results.has(name)) results.set(name, summarise(player(name), 1500));
  return results.get(name)!;
}
const median = (name: string) => run(name).median;

/** Plays one game to the end, showing what each quarter's decisions changed. */
function playThrough(name: string, seed: number, watch: (before: Game, after: Game) => void = () => {}): Table {
  const t = new Table(seed, rollBack);
  while (!t.g.outcome) {
    const before = t.g;
    player(name).quarter(t);
    watch(before, t.g);
    t.try({ type: "endQuarter" });
  }
  return t;
}

// Guards the design's central claims, with room for noise. Exact figures: npm run balance.
test("skill beats hindsight, which beats trusting cheap experiments; safety achieves little", () => {
  const careful = run("Experiments at two sizes");
  const hindsight = run("Always picks Attention");
  const naive = run("Trusts cheap experiments");
  const safe = run("Only consults");
  const oracle = run("Knows the answer");

  assert.ok(careful.median > hindsight.median, "careful testing should beat hindsight");
  assert.ok(hindsight.median > naive.median, "cheap experiments should be a trap");
  assert.ok(oracle.median > careful.median * 1.4, "good play should leave room to improve");
  assert.ok(careful.foundScaler! > 0.5 && careful.foundScaler! < 0.8, "testing should help, not guarantee");
  assert.ok(safe.bankrupt === 0 && safe.median < careful.median, "playing safe should survive and achieve little");
});

test("in ordinary play, selling in both markets and picking one are both worth doing", () => {
  const [one, both] = [median("Ordinary play"), median("sells in both markets")];
  assert.ok(Math.max(one, both) <= 1.25 * Math.min(one, both), `medians within 25%: ${one} and ${both}`);
});

test("ordinary play beats playing safe, and usually survives", () => {
  const ordinary = run("Ordinary play");
  assert.ok(ordinary.median > run("Only consults").median * 1.3, `median ${ordinary.median}`);
  assert.ok(ordinary.ousted + ordinary.bankrupt < 0.25, `lost ${ordinary.ousted + ordinary.bankrupt}`);
});

// Gigs don't count as work here: anyone can fill a quarter with them, however little there is to do.
// The design aims for 2 focus of real work and gets about 1.9, so this only guards against a slide.
test("good players find real work after launch, even if they know the best architecture, and only retraining isn't enough", () => {
  const [careful, oracle, retrains] = [run("Experiments at two sizes"), run("Knows the answer"), run("only retrains")];
  const busy = (s: Summary, idle: number) => s.workAfterLaunch! >= 1.5 && s.noWorkAfterLaunch! <= idle;
  const found = (s: Summary) => `${s.name}: ${s.workAfterLaunch} focus of work, none in ${s.noWorkAfterLaunch} of quarters`;
  assert.ok(busy(careful, 0.05), found(careful));
  assert.ok(busy(oracle, 0.1), found(oracle));
  // Shows that the check would notice a mid-game with nothing in it.
  assert.ok(retrains.workAfterLaunch! < 1 && retrains.noWorkAfterLaunch! > 0.3, found(retrains));
});

test("the scores quoted on the end screen are still about right", () => {
  const quoted = [["Only consults", SCORES_TO_BEAT.safe], ["Experiments at two sizes", SCORES_TO_BEAT.careful], ["Knows the answer", SCORES_TO_BEAT.knowing]] as const;
  for (const [name, score] of quoted) assert.ok(Math.abs(median(name) / score - 1) < 0.05, `${name}: ${median(name)}, quoted as ${score}`);
});

test("research is worth doing, and starting with the wrong technique isn't ruinous", () => {
  assert.ok(median("Experiments at two sizes") > median("only retrains") * 1.2, "researching should beat only retraining");
  const firsts = TECHNIQUE_IDS.map((id) => median(`researches ${TECHNIQUES[id].name.toLowerCase()} first`));
  assert.ok(Math.max(...firsts) <= 1.25 * Math.min(...firsts), `medians within 25%: ${firsts}`);
});

test("the players that play the whole game use research, products, updates and reasoning effort", () => {
  for (const name of ["Experiments at two sizes", "Knows the answer"]) {
    const used = new Set<string>();
    const sold = new Set<string>();
    let updates = 0;
    for (let seed = 0; seed < 50; seed++) {
      const t = playThrough(name, seed, (before, after) => {
        updates += before.models.filter((m, i) => after.models[i]!.techniques.length > m.techniques.length).length;
        for (const p of after.products) if (p.effort === "high") used.add("high effort");
      });
      for (const id of finishedTechniques(t.g)) used.add(id);
      for (const h of t.g.history) for (const id of Object.keys(h.sales)) sold.add(id);
      assert.ok(t.g.products.length > 1, `${name} should end seed ${seed} with several products`);
    }
    assert.deepEqual([...used].sort(), ["high effort", ...TECHNIQUE_IDS].sort(), name);
    assert.deepEqual([...sold].sort(), [...PRODUCT_IDS].sort(), name);
    assert.ok(updates > 0, `${name} should update a model`);
  }
});

test("a player that follows the readings drops a project that looks like a dead end", () => {
  let dropped = 0;
  for (let seed = 0; seed < 100; seed++) {
    const { g } = playThrough("Experiments at two sizes", seed);
    const weak = g.projects.find((p) => g.secret.strengths[p.technique] === "deadEnd");
    if (weak && weak.steps < 3) dropped++;
  }
  assert.ok(dropped > 10, `dropped ${dropped}`);
});

test("how busy a player is counts only the quarters that begin with a product on sale", () => {
  // Launches in Q1, then does three gigs in each even quarter and nothing in the odd ones,
  // apart from a retirement in Q15, which costs no focus and so doesn't count.
  const everyOtherQuarter: Player = {
    name: "Every other quarter",
    quarter: (t) => {
      if (t.g.quarter === 1) {
        t.try({ type: "train", family: "Attention", budget: 200 });
        t.try({ type: "launch", product: "api" });
      } else if (t.g.quarter % 2 === 0) {
        for (let gig = 0; gig < 3; gig++) t.try({ type: "consult" });
      } else if (t.g.quarter === 15) assert.ok(t.try({ type: "retire", product: "api" }));
    },
  };
  const s = summarise(everyOtherQuarter, 1);
  assert.equal(s.bankrupt, 0, "the game should run its full 16 quarters");
  // Q2 to Q15: 7 busy quarters of 3 focus and 7 idle ones. Q1's 3 focus came before the launch,
  // and by Q16 nothing is on sale.
  assert.equal(s.focusAfterLaunch, 21 / 14);
  assert.equal(s.idleAfterLaunch, 7 / 14);
  assert.equal(s.workAfterLaunch, 0);
  assert.equal(s.noWorkAfterLaunch, 1, "gigs aren't work");
});

test("how busy a player is after launch is unknown if they never launch", () => {
  const s = summarise(PLAYERS.find((p) => p.name === "Only consults")!, 5);
  assert.equal(s.focusAfterLaunch, null);
  assert.equal(s.idleAfterLaunch, null);
});

test("a player that goes for coding products usually gets to sell them, alongside its first product", () => {
  const games = 200;
  let [survived, coded, both] = [0, 0, 0];
  for (let seed = 0; seed < games; seed++) {
    const t = playThrough("Experiments at two sizes", seed);
    if (t.g.outcome !== "finished") continue;
    survived++;
    const sold = new Set(t.g.history.flatMap((h) => Object.keys(h.sales)));
    if (sold.has("cli") || sold.has("gui")) coded++;
    if (sold.has("cli") && sold.has("gui")) both++;
    assert.ok(sold.has("api") || sold.has("chat"), "it should start with something it can sell straight away");
  }
  assert.ok(survived > games / 2, `finished ${survived}`);
  assert.ok(coded > survived * 0.6, `${coded} of ${survived} sold one`);
  assert.ok(both > survived * 0.3, `${both} of ${survived} sold both`);
});
