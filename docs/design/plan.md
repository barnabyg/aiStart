# Plan: research, products and modalities

How to build the rest of the [game design](game-design.md). The rules live there. **Slices 1 to 4 are built, and slice 5 has begun.** The playtest hasn't been done: on 27 December 2026 the maintainer decided to start Stage B before it. The full spec is [issue 9](https://github.com/barnabyg/aiStart/issues/9). This file covers the order, the size of each step and how we know it worked.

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

**Done when:** a player can run both products, can't launch without a free engineer, and is told why. Selling in both markets is a real alternative to picking one: neither median score is more than 25% above the other. (True in ordinary play, but not for the careful player: see the checks below.)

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

Run the playtest in the design's "How we'll judge it". The rule was to **go on to B only if most players hesitate over a choice made after their first launch**, and otherwise to fix that first, because modalities would add more of the same. The maintainer waived it on 27 December 2026, so Stage B began before the playtest. The playtest is still worth running, and that risk stands until it has been.

Scripted players leave four things to watch for:

- **A flat late game.** The careful player finds real work for about 1.9 focus a quarter after launch, just short of the target of 2, and only 1.1 to 1.6 from Q3 2019 to Q3 2020. It fills the rest with consulting gigs. Do people run out of things to do by then, or consult only because nothing else is left?
- **Selling in both markets.** Ordinary play does about as well with one market as with both, but the careful player does about 1.5 times as well with both. Does anyone who plays well see picking a market as a real choice?
- **Tool use first.** Starting with another technique costs only a few percent, but the careful player and the one that knows the answer start with tool use in every game. Do people all do the same, and does it feel like a decision?
- **The known shortcut.** The family that does worst in a cheap experiment is nearly always the scaler. Does anyone notice, and does it spoil their second game?

### 5. The longer game

- Let the player raise up to three rounds, and add the fourth focus. **Built.**
- Extend to 32 quarters, with the second takeoff.
- Rebalance frontier growth, market growth and training budgets. The budget slider needs larger steps.
- Make the text that names 2020 or "the other won't take off" follow the rules.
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

Two of these are missed, and two are met only just. The figures and how they were measured are in the design's [balance check](game-design.md#balance-check).

| Check | Before Stage A | Target | Now |
|---|---|---|---|
| Focus used per quarter after launch, careful player | 1.1 of 3 | At least 2 | **Missed**, narrowly: 1.9 without gigs, and less late in the game. 3.0 with them |
| Quarters after launch with no action, careful player | 21% | 5% or less | 0%, or 0–1% counting those with nothing but gigs |
| Quarters after launch with no action, player who knows the best architecture | 65% | 10% or less | 0%, with or without those |
| Selling in both markets and in one are both worth doing | n/a | Within 25% on median score | Within 3% in ordinary play. **Missed** by the careful player: both are worth about 1.5 times as much |
| Researching beats only retraining | n/a | Higher median score | 44–45% higher |
| Starting with the wrong technique isn't ruinous | n/a | Best and worst within 25% on median score | Within 5%, but tool use is the first choice of the careful player and the one that knows the answer in every game |
| Following the readings beats any fixed order | n/a | Higher median score | 0.7–1.4% higher |
| Launching everything as soon as possible isn't best | n/a | Lower median score than the careful player | 0.4–1.4% lower |
| Part 1's claims about experimenting still hold | Pass | `tests/balance.test.ts` passes | Pass |

A scripted player only does what it's told, so these can show that the game offers choices, not that they're fun.

## Risks

- **Too much to do.** Three focus has to cover research, training, launching and hiring. That is the point, but if players feel starved, make techniques take two steps before adding focus.
- **Research is too slow to matter.** The careful player launches around Q6, leaving about ten quarters. If techniques arrive too late to pay off, cut their cost or length.
- **Snowballing.** Several products in a market that triples could make winners unbeatable. The demand figures in the design are the first thing to lower.
- **A crowded screen.** The page has to hold more without scrolling. Sketch slice 3's layout before building it.
- **The training bet gets lost.** If techniques outweigh training, the heart of the game goes. A breakthrough is worth about as much as doubling a run's budget with the best architecture, and should never be worth much more.
