# Plan: research, products and modalities

How to build the rest of the [game design](game-design.md). The rules live there. **Slices 1 to 4 are built. The playtest is next.** The full spec is [issue 9](https://github.com/barnabyg/aiStart/issues/9). This file covers the order, the size of each step and how we know it worked.

## The order, and why

| | Slice | What the player gets | Depends on |
|---|---|---|---|
| **A** | **A mid-game worth playing** (still 2017–2020) | | |
| 1 | Room for more than one product | Nothing new | |
| 2 | Several products | API and Chat side by side, staffed by engineers | 1 |
| 3 | Research | Five techniques, Update, and rivals that adopt them | 2 |
| 4 | Coding products | Command line and GUI coding | 3 |
| | *Playtest, then decide whether to go on* | | |
| **B** | **A bigger world** (2017–2024) | | |
| 5 | The longer game | 32 quarters, more funding rounds, second takeoff | 4 |
| 6 | Image | The first new modality | 5 |
| 7 | Audio and video | The other two | 6 |

- **Research and products come first** because they fix the problem that was found: nothing to decide after launch. They also need no extra years.
- **Coding products follow research** because they need tool use.
- **Modalities come last** because they are the largest addition and need the longer game. The longer game in turn needs new funding rules, or nobody could afford to train.
- **Each slice is one pull request** that leaves the game playable and the balance tests passing.

## Slices

### 1. Room for more than one product

A change to the code only, so later slices don't mix restructuring with new rules.

- In `game.ts`, replace `product` with a list of products and `model` with a list of models. Store true capability per model in `secret`.
- Add `PRODUCTS` to `config.ts`, with the API and Chat. `launch` takes a product instead of a market.
- Keep today's rule that a launch replaces the current product.
- Update what reads the old fields: `main.ts`, `charts.ts`, `office.ts`, `milestones.ts`, `players.ts` and the tests.

**Done when:** `npm run balance` prints exactly the same table as before, and the game looks the same apart from the product names.

### 2. Several products

- A launch adds a product. Add the free retire action.
- Each product needs an engineer. Change the revenue boost and the hiring limit to match.
- Each product uses your best model for it.
- Turn the revenue panel into a list of products.
- Add a scripted player that sells in both markets.

**Done when:** a player can run both products, can't launch without a free engineer, and is told why. Selling in both markets is a real alternative to picking one: neither median score is more than 25% above the other.

### 3. Research

The largest slice in A. If it gets too big, split it after the second bullet.

- Add the five techniques, their hidden strengths, and the research action with its readings.
- Add techniques to new models, add Update, and add their effect on product quality.
- Add rival adoption and its headlines.
- Add the reasoning dial and efficient serving.
- Add the technique view on the evidence board, the end screen reveal and a cut-scene for the first finished technique.
- Draw the new hidden truths from their own random stream, so `?seed=` still gives the same architectures and takeoff.
- Add scripted players: one for each technique researched first, one that follows the readings, and one that never researches.

**Done when:** the scripted checks below pass, apart from those about coding products.

### 4. Coding products

- Add command line coding and GUI coding, with the capability and tool use they need.
- Show what a locked product is missing.
- Add a cut-scene for the first coding product.
- Extend the scripted players to launch them.

**Done when:** all the scripted checks below pass.

### Playtest

Run the playtest in the design's "How we'll judge it". **Go on to B only if most players hesitate over a choice made after their first launch.** If they don't, fix that first, because modalities would add more of the same.

### 5. The longer game

- Extend to 32 quarters, with up to three funding rounds, the second takeoff and the fourth focus.
- Rebalance frontier growth, market growth and training budgets. The budget slider needs larger steps.
- Make the text that names 2020, "once only" or "the other won't take off" follow the rules.
- Decide whether saving is needed. A game twice as long may not fit in one sitting.

**Done when:** the careful scripted player can afford a run that matches the frontier at some point in every year, and still fails sometimes.

### 6. Image

- Give experiments, runs, models and the frontier a modality, with profiles shuffled for each.
- Add the image generator, the lift it gives other products, and its cut-scene.
- Add the modality switch to the evidence board, and bring Experiment back when a modality opens.

**Done when:** a scripted player that adds images and one that stays with text have median scores within 25% of each other.

### 7. Audio and video

- Add both from the same table of settings as image. Little new code should be needed apart from cut-scenes.
- Add a scripted player that tries every modality.

**Done when:** trying everything has a lower median score than the best focused strategy.

## Scripted checks for A

All of these pass. The figures, how they were measured and which ones are close are in the design's [balance check](game-design.md#balance-check).

| Check | Before Stage A | Target | Now |
|---|---|---|---|
| Focus used per quarter after launch, careful player | 1.1 of 3 | At least 2 | 3.0, or 1.9 without gigs |
| Quarters after launch with no action, careful player | 21% | 5% or less | 0% |
| Quarters after launch with no action, player who knows the best architecture | 65% | 10% or less | 0% |
| Researching beats only retraining | n/a | Higher median score | 44–45% higher |
| No technique is always the right first choice | n/a | Best and worst within 25% on median score | Within 4% |
| Following the readings beats any fixed order | n/a | Higher median score | 0.7–1.4% higher |
| Launching everything as soon as possible isn't best | n/a | Lower median score than the careful player | 0.4–1.4% lower |
| Part 1's claims about experimenting still hold | Pass | `tests/balance.test.ts` passes | Pass |

A scripted player only does what it's told, so these show that the game offers choices, not that they're fun.

## Risks

- **Too much to do.** Three focus has to cover research, training, launching and hiring. That is the point, but if players feel starved, make techniques take two steps before adding focus.
- **Research is too slow to matter.** The careful player launches around Q6, leaving about ten quarters. If techniques arrive too late to pay off, cut their cost or length.
- **Snowballing.** Several products in a market that triples could make winners unbeatable. The demand figures in the design are the first thing to lower.
- **A crowded screen.** The page has to hold more without scrolling. Sketch slice 3's layout before building it.
- **The training bet gets lost.** If techniques outweigh training, the heart of the game goes. A breakthrough is worth about as much as doubling a run's budget with the best architecture, and should never be worth much more.
