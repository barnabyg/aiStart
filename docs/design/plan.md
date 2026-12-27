# Plan: research, products and modalities

How the [game design](game-design.md) was built. The rules live there. **All seven slices are built.** The playtest planned between the two stages was never run: on 27 December 2026 the maintainer first decided to start Stage B without waiting for it, then dropped it. The full spec is [issue 9](https://github.com/barnabyg/aiStart/issues/9). This file covers the order, the size of each step and how we know it worked.

## The order, and why

| | Slice | What the player gets | Depends on |
|---|---|---|---|
| **A** | **A mid-game worth playing** (still 2017–2020) | | |
| 1 | Room for more than one product | Nothing new | |
| 2 | Several products | API and Chat side by side, staffed by engineers | 1 |
| 3 | Research | Five techniques, Update, and rivals that adopt them | 2 |
| 4 | Coding products | Command line and GUI coding | 3 |
| | *A playtest was planned here, but never run* | | |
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

**Dropped.** The design's [What was never tested](game-design.md#what-was-never-tested) lists what it would have asked. The rule was to **go on to B only if most players hesitate over a choice made after their first launch**, and otherwise to fix that first, because modalities would add more of the same. The maintainer waived that rule on 27 December 2026, and once Stage B was built decided not to run the playtest at all ([issue 20](https://github.com/barnabyg/aiStart/issues/20)). So the risk stands: nothing here shows that the middle of the game is interesting to people.

Scripted players leave six questions that they can't answer, worth keeping in mind when changing the game:

- **A flat late game.** The careful player finds real work for 1.4 to 2.5 focus a quarter from 2018 to 2021, then almost none: 87% of its quarters in 2023 are nothing but consulting gigs, and 78% in 2024. Do people run out of things to do by then, or consult only because nothing else is left?
- **Selling in both markets.** Now that both markets take off, ordinary play does about 4 times as well with both as with one, and the careful player 2.3 times. Does anyone see picking a market as a real choice?
- **Tool use first.** Starting with another technique makes almost no difference over 32 quarters, but the careful player and the one that knows the answer start with tool use in every game. Do people all do the same, and does it feel like a decision?
- **The known shortcut.** The family that does worst in a cheap experiment is nearly always the scaler. Does anyone notice, and does it spoil their second game?
- **Video.** It pays far better than images or audio. Does everyone end up there, and does saving for it from 2021 feel like a plan or a wait?
- **A third round.** The board ousts about a quarter of the scripted players who raise one. Do people see the risk before they take it?

### 5. The longer game

**Built.**

- Let the player raise up to three rounds, and add the fourth focus.
- Extend to 32 quarters, with the second takeoff.
- Rebalance frontier growth, market growth and training budgets. In the end only the frontier's growth and the board's target after a raise had to change. The budget slider needs larger steps.
- Make the text that names 2020 or "the other won't take off" follow the rules.

**Still open: saving.** A full game takes a careful scripted player about 160 choices, or 90 without consulting gigs, and ordinary play about 80. Whether that fits in one sitting hasn't been tested, so whether the game needs saving is for the maintainer to decide.

**Done when:** the careful scripted player can afford a run that matches the frontier at some point in every year, and still fails sometimes. It can, in 54–55% of games in 2018 and 73% or more in every other year. It fails in only 0.3–0.5% of games, so that half is met only just.

### 6. Image

**Built.**

- Give experiments, runs, models and the frontier a modality, with profiles shuffled for each.
- Add the image generator, the lift it gives other products, and its cut-scene.
- Add the modality switch to the evidence board, and bring Experiment back when a modality opens.

**Done when:** a scripted player that adds images and one that stays with text have median scores within 25% of each other. They do: the one that adds images scores 15–16% higher.

### 7. Audio and video

**Built.**

- Add both from the same table of settings as image. They needed little new code apart from their cut-scenes, the note on what a video budget counts as, and a list of products that fits seven.
- Add scripted players that add audio, add video, add images and video, and try every modality.
- Make trying everything cost something. As first planned it scored about 14% more than the best focused player, because the revenue from each product simply added up. So selling in more than two modalities now takes 6 points of quality off everything for each one past the second.

**Done when:** trying everything has a lower median score than the best focused strategy. It does: 11–12% lower than adding video alone.

## Scripted checks

These were set for Stage A, apart from the one about modalities, and still apply over 32 quarters. Five are missed now, against two when the game ended in 2020. The figures and how they were measured are in the design's [balance check](game-design.md#balance-check), with the checks added since.

| Check | Target | When the game ended in 2020 | Now |
|---|---|---|---|
| Focus used per quarter after launch without gigs, careful player | At least 2 | **Missed**, narrowly: 1.9 | **Missed**: 1.2. It's 1.5 to 2.5 a year up to 2020, then falls away |
| Quarters after launch with nothing but gigs or no action, careful player | 5% or less | 0–1% | **Missed**: 29%, nearly all of it after 2021 |
| The same, player who knows the best architecture | 10% or less | 0% | **Missed**: 38% |
| Selling in both markets and in one are both worth doing | Within 25% on median score | Within 3% in ordinary play. **Missed** by the careful player: 1.5 times | **Missed** by both: 4.1–4.2 times in ordinary play, 2.3 times for the careful player |
| Researching beats only retraining | Higher median score | 44–45% higher | 65–66% higher |
| Starting with the wrong technique isn't ruinous | Best and worst within 25% on median score | Within 5% | Within 2% |
| Following the readings beats any fixed order | Higher median score | 0.7–1.4% higher | **Missed**: 0.4–0.7% lower, so they are level |
| Launching everything as soon as possible isn't best | Lower median score than the careful player | 0.4–1.4% lower | 0.1–0.5% lower, only just met |
| Trying every modality isn't best | Lower median score than the best focused strategy | n/a | 11–12% lower |
| Part 1's claims about experimenting still hold | `tests/balance.test.ts` passes | Pass | Pass |

A scripted player only does what it's told, so these can show that the game offers choices, not that they're fun.

## Risks

- **Too much to do.** Three focus has to cover research, training, launching and hiring. That is the point, but if players feel starved, make techniques take two steps before adding focus.
- **An empty last two years.** There's little left to do from 2022 for a company that stays with text. One that adds a single modality still has nothing but gigs in 14–61% of the quarters of 2023 and more than half of those of 2024. Only one that goes into three or four stays busy. If people find that dull, shorten the game or give late techniques.
- **Video is the obvious choice.** It scores about 40% more than staying with text, where images and audio score 12–16% more. If people all go for it, lower the video studio's demand first: at 1 instead of 1.5 it's worth about 23% more than text, and at 0.75 about the same as images.
- **Snowballing.** Several products in a market that triples could make winners unbeatable. The demand figures in the design are the first thing to lower.
- **A crowded screen.** The page has to hold more without scrolling. Sketch slice 3's layout before building it.
- **The training bet gets lost.** If techniques outweigh training, the heart of the game goes. A breakthrough is worth about as much as doubling a run's budget with the best architecture, and should never be worth much more.
