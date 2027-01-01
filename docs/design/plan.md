# Plan: research, products and modalities

How the [game design](game-design.md) was built. The rules live there. **All seven slices are built.** The playtest planned between the two stages was never run: on 27 December 2026 the maintainer first decided to start Stage B without waiting for it, then dropped it. The full spec is [issue 9](https://github.com/barnabyg/aiStart/issues/9). What came after them has specs of its own: [training runs that matter and compute](#since-then-training-runs-and-compute), and then [playing on to 2026](#then-playing-on-to-2026). **All of that is built too.** This file covers the order, the size of each step and how we know it worked.

## The order, and why

| | Slice | What the player gets | Depends on |
|---|---|---|---|
| **A** | **A mid-game worth playing** (still 2017–2020) | | |
| 1 | Room for more than one product | Nothing new | |
| 2 | Several products | API and Chat side by side, staffed by engineers | 1 |
| 3 | Research | Five techniques, Update, and rivals that adopt them | 2 |
| 4 | Coding products | Command line and GUI coding | 3 |
| | *A playtest was planned here, but never run* | | |
| **B** | **A bigger world** (2017–2024, and to 2026 [since](#then-playing-on-to-2026)) | | |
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

- **A flat late game.** The careful player finds real work for 1.3 to 2.5 focus a quarter from 2018 to 2022, then little: 45–46% of its quarters in 2023 are nothing but consulting gigs, and 86–94% a year after that. One that uses everything new has that in 9% of its quarters in 2023 and 2024, 14–15% in 2025 and 38–39% in 2026, but often all it does is sign a contract. Do people run out of things to do by then, or consult only because nothing else is left?
- **Selling in both markets.** Now that both markets take off, ordinary play does 3.9–4.0 times as well with both as with one, and the careful player 2.1–2.2 times. Does anyone see picking a market as a real choice?
- **Tool use first.** Starting with another technique makes almost no difference over 40 quarters, but the careful player and the one that knows the answer start with tool use in every game. Do people all do the same, and does it feel like a decision?
- **The known shortcut.** The family that does worst in a cheap experiment is nearly always the scaler. Does anyone notice, and does it spoil their second game?
- **Video.** It pays far better than images or audio. Does everyone end up there, and does saving for it from 2021 feel like a plan or a wait?
- **A third round.** The board ousts 31% of the scripted players who raise one. Do people see the risk before they take it?

### 5. The longer game

**Built.**

- Let the player raise up to three rounds, and add the fourth focus.
- Extend to 32 quarters, with the second takeoff. It's 40 [now](#then-playing-on-to-2026).
- Rebalance frontier growth, market growth and training budgets. In the end only the frontier's growth and the board's target after a raise had to change. The budget slider needs larger steps.
- Make the text that names 2020 or "the other won't take off" follow the rules.

**Still open: saving.** A full game to 2026 takes a careful scripted player about 195 choices, or 103 without consulting gigs. One that uses everything new makes about 195, or 122, and ordinary play about 92, or 75. Whether that fits in one sitting hasn't been tested, so whether the game needs saving is for the maintainer to decide.

**Done when:** the careful scripted player can afford a run that matches the frontier at some point in every year, and still fails sometimes. It can in 72% or more of games in every year but 2018, when it can in 49–50%, just short of most of them. It fails in 5.1–5.2% of games. When this slice was built that was only 0.3–0.5%, and [what came later](#since-then-training-runs-and-compute) raised it.

### 6. Image

**Built.**

- Give experiments, runs, models and the frontier a modality, with profiles shuffled for each.
- Add the image generator, the lift it gives other products, and its cut-scene.
- Add the modality switch to the evidence board, and bring Experiment back when a modality opens.

**Done when:** a scripted player that adds images and one that stays with text have median scores within 25% of each other. They do: the one that adds images scores 11–12% higher.

### 7. Audio and video

**Built.**

- Add both from the same table of settings as image. They needed little new code apart from their cut-scenes, the note on what a size counts as for video, and a list of products that fits seven.
- Add scripted players that add audio, add video, add images and video, and try every modality.
- Make trying everything cost something. As first planned it scored about 14% more than the best focused player, because the revenue from each product simply added up. So selling in more than two modalities took 6 points of quality off everything for each one past the second. That was taken out again once compute was limited, as it did little for balance and put people off a third.

**Done when:** trying everything has a lower median score than the best focused strategy. It did while the penalty lasted: 10–11% lower than adding video alone, and 2.5–3.0% once compute was limited. Since then the target is for the two to be within 1.1 times of each other, and trying everything scores about 3% more.

### Since then: training runs and compute

**Built**, in three slices, from the spec in [issue 43](https://github.com/barnabyg/aiStart/issues/43). It answers a complaint about the heart of the game: a bad run hardly hurt, taught nothing, and left you waiting for the next quarter.

- **Training runs that matter.** Train shows a likely score from your own evidence. Bigger leaps are likelier to spike. Killing returns only half of the unspent rent, and a killed or lost run leaves its last forecast as evidence. A run that could finish the company says so, a finished one is compared with the last, and after a bad one the game says what's open to you.
- **Compute.** Runs are chosen by size and paid for at a price that falls 2% a quarter and doubles in one shortage. You can buy machines, put them on runs or leave them on customers, and sell them.
- **Efficient training**, a sixth technique, makes every experiment and run go further.
- Scripted players that bet everything when money is short, buy machines when they look worth it, buy them in 2017, and research efficient training first.

Then a rollback was made to cost half the run instead of 40%, and the board's minimum target went back from $180k to $150k, so that more of the harm comes from bad runs.

**Done when:** the spec's balance targets pass. They did when it was built. Since a rollback cost half the run, one is just missed: the careful player can afford a matching run in 2018 in 49–50% of games, not most. Three are met only just, all about owners having more to do than renters: in 2022, 2023 and 2024. The rules are in the design's [training run](game-design.md#the-training-run) and [owning machines](game-design.md#owning-machines), and the figures in its [targets](game-design.md#targets).

### Then: playing on to 2026

**Built**, from the spec in [issue 59](https://github.com/barnabyg/aiStart/issues/59). The game used to end in 2024 with two years that were already empty. Moving the end alone would have added more of the same, so from 2023 you can't get all the compute you want, and training and customers compete for it.

| Slice | What the player gets |
|---|---|
| Limited compute | 40 quarters. Customers use real compute, and more of it every quarter. Renting has a limit, and anyone you can't serve is turned away |
| Data centres and the cloud deal | Two ways round the limit: build and wait a year, or give up a share of the company |
| Agents | A product from 2024 that sells well and uses three times the compute |
| Big customers' contracts | An offer every quarter: a fee for compute you promise, and a penalty for breaking it. Added after a trial, as the rest left the late years too quiet |

Only one number changed from the spec: a data centre costs $4.5M for each 1M of compute, not $3M.

**Done when:** the spec's balance targets pass. On paper they all do, four of them only just, and one of those is doubtful. The figures are in the design's [playing on to 2026](game-design.md#playing-on-to-2026).

- **Better than it was.** In 2024 and 2025 a careful company used to have nothing but gigs in 89% and 94% of its quarters. One that uses everything new has 9% and 14–15%, and choosing between contracts scores 11% more than signing none and 14–15% more than signing them all.
- **2026 is still quiet.** Its target passes at 38–39% against 40%, but only because the scripted player has a habit that costs it score. Without that it's 48%.
- **Late quarters are busy with small things.** In 2025 and 2026 only about one quarter in four has more in it than gigs, signing a contract or putting agents back on sale.
- **Money stops mattering from about 2025**, much as it did before. A typical quarter of 2026 ends with $103–104M in the bank.

#### Late techniques, tried and dropped

**Planning ahead** was to be a dear technique for the last two years, opening in Q1 2025 and taking three steps. It was tried with scripted players and dropped. None of it is in the game.

- **As a better product it did nothing that could be measured.** It was to help agents in full and the coding products by half. Even free, over 200 games, it changed the average score by −$2.3M ± 2.3, and by +$3.2M ± 2.5 at twice the strength. By then most companies are short of compute, so a better product mostly turns more customers away.
- **As a saving of compute it worked.** Agents that plan ahead would take 1, 1.75 or 2.75 times the usual compute instead of 3, each as likely as the others. At $5M a step, over 300 games, a player that went by the readings gained $4.4M ± 1.2 on average, and started it in 37% of games. Paying for every step whatever they said was better in only 50%.
- **It did nothing about money.** That player typically ended with $131M, against $133M without it, as it tends to earn its price back when it works.

**Steadier training** was tried in January 2027 beside [shared foundations](game-design.md#research), which was kept ([issue 87](https://github.com/barnabyg/aiStart/issues/87)). It was to make runs less likely to spike: never for a breakthrough, 0.4 times as often for a solid technique and 0.9 times for a dead end. At $50k a step everyone would take it. At $1.5M, over 2,000 games, going by the readings gained $1.3M ± 0.7 on average, and was no clearer than always finishing it ($0.4M ± 0.3 better). It would also have softened bad runs, which are meant to hurt.

Anything else for these years should ease the shortage of compute, as more quality is worth little by then.

## Scripted checks

These were set for Stage A, apart from the one about modalities, and still apply over 40 quarters. Six are missed now, against two when the game ended in 2020. The figures and how they were measured are in the design's [balance check](game-design.md#balance-check), with the checks added since.

| Check | Target | When the game ended in 2020 | Now |
|---|---|---|---|
| Focus used per quarter after launch without gigs, careful player | At least 2 | **Missed**, narrowly: 1.9 | **Missed**: 1.1. It's 1.5 to 2.5 a year up to 2020, then falls away |
| Quarters after launch with nothing but gigs or no action, careful player | 5% or less | 0–1% | **Missed**: 37%, nearly all of it after 2022 |
| The same, player who knows the best architecture | 10% or less | 0% | **Missed**: 42% |
| Selling in both markets and in one are both worth doing | Within 25% on median score | Within 3% in ordinary play. **Missed** by the careful player: 1.5 times | **Missed** by both: 3.9–4.0 times in ordinary play, 2.1–2.2 times for the careful player |
| Researching beats only retraining | Higher median score | 44–45% higher | 2.2 times |
| Starting with the wrong technique isn't ruinous | Best and worst within 25% on median score | Within 5% | Within 2% |
| Following the readings beats any fixed order | Higher median score | 0.7–1.4% higher | **Missed**: 0.2–0.8% lower, so they are level |
| Launching everything as soon as possible isn't best | Lower median score than the careful player | 0.4–1.4% lower | **Missed**: from 1.2% lower to 0.1% higher, so they are level |
| Trying every modality isn't best | Lower median score than the best focused strategy | n/a | 2.5–3.0% lower, or 3.8–4.0% if both use everything new |
| Part 1's claims about experimenting still hold | `tests/balance.test.ts` passes | Pass | Pass |

A scripted player only does what it's told, so these can show that the game offers choices, not that they're fun.

## Risks

- **Too much to do.** Three focus has to cover research, training, launching and hiring. That is the point, but if players feel starved, make techniques take two steps before adding focus.
- **Quiet late years.** There's little left to do from 2023 for a company that stays with text and signs no contracts: nothing but gigs in 86–94% of its quarters from 2024 on. [Playing on to 2026](#then-playing-on-to-2026) fills much of that for one that uses everything new, though often with one click. If people still find it dull, end the game sooner. [Planning ahead](#late-techniques-tried-and-dropped) was tried and dropped.
- **Video is the obvious choice.** It scores about 35% more than staying with text, where images and audio score 11–15% more. For a company that uses everything new it's 15%, against 5–6%. If people all go for it, lower the video studio's demand first: when the game ended in 2024, at 1 instead of 1.5 it was worth about 24% more than text, and at 0.75 about the same as images.
- **Snowballing.** Several products in a market that triples could make winners unbeatable. The demand figures in the design are the first thing to lower.
- **A crowded screen.** The page has to hold more without scrolling. Sketch slice 3's layout before building it.
- **The training bet gets lost.** If techniques outweigh training, the heart of the game goes. A breakthrough is worth about as much as doubling the size of a run with the best architecture, and should never be worth much more.
