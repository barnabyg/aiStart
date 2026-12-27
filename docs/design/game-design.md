# Game design: 2017–2024

You run an AI start-up from a garage in 2017 to the end of 2024. You decide what to research, what to train, what to sell and how much of the company to give away.

Money is in thousands of dollars unless stated.

**Status:** Part 1 is built and covers 2017–2020. That includes all of Stage A of the [plan](plan.md): several products at once, research, updates, rivals that adopt techniques, reasoning effort, efficient serving and the coding products. Its numbers have been tuned with scripted players. It still needs a playtest with people, because the first informal playthrough found that the game went flat after the first launch. Stage B has begun ahead of that playtest: later funding rounds and the fourth focus are built, and the rest of Part 2 isn't.

## The questions the game asks

1. **Is it tense to decide whether to bet the company on a training run?** The first prototype was built to answer this. It's still the heart of the game.
2. **What do you do with a lead once you have one?** Stage A was built to answer this, with four products to sell, techniques to research and rivals that catch up on them. The careful scripted player used to have something to do with only 1.1 of its 3 focus a quarter after launch. It now finds real work for about 1.9 and fills the rest with consulting gigs. That just misses the aim of 2, and the work thins out late in the game: see the [balance check](#balance-check).
3. **Do you specialise or go broad?** This is the question for the later game, when text, image, audio and video compete for the same money and attention.

A new feature belongs in the game if it makes one of these harder to answer. More things to click isn't enough.

## Scope

| Area | Built | Planned (Part 2) | Later |
|---|---|---|---|
| **Time** | 16 quarters, 2017–2020 | 32 quarters, 2017–2024 | |
| **Research** | Experiments with architectures; five techniques, and Update | | Data, open source |
| **Products** | The API, Chat, command line coding and GUI coding, side by side | | Pricing |
| **Modalities** | Text | Image, audio, video | Robotics |
| **Rivals** | A steadily rising frontier; rivals that adopt techniques | – | Named rivals that act on their own |
| **Money** | Up to three funding rounds | – | Buying hardware |
| **Team** | Researchers and engineers | Both limit how much you can run at once | Named staff, founder backgrounds |
| **World** | Headlines, including about techniques | Headlines about modalities | Events, safety and trust, regulation |
| **App** | Cut-scenes, live office | Scenes for new firsts | Saving, sound |

Dates are loose. A player may ship a coding tool in 2019, years before anyone really did. The game already shuffles which architecture wins, so real history is never a guide.

# Part 1: Built

## Shape of a game

- 16 turns, one per quarter, Q1 2017 to Q4 2020.
- You start with $1,000k, 2 researchers, 1 engineer and 100% ownership.
- You have **3 focus** per quarter: the founder's attention, and the limit on what you can do. A second funding round pays for managers, who add a fourth from the quarter after it.
- The game ends after Q4 2020, at bankruptcy (cash below zero), or when the board ousts you.
- Final score: your ownership share × (company valuation + cash).

## Hidden truths

Four things are drawn at random each game. The end screen reveals the first three. Before that the game never says which architecture scales or how strong a technique is, and names the market that took off only once you've sold in it. The fourth, when rivals adopt each technique, comes out in headlines as it happens and isn't on the end screen.

### 1. Which architecture scales

The families are Recurrent, Convolutional and Attention. Each secretly gets one of three profiles, so knowing real history doesn't help.

| Capability at a run costing | $50k | $200k | $400k | $800k | $1,600k |
|---|---|---|---|---|---|
| **Scaler** | 5 | 23 | 32 | 41 | 50 |
| **Steady** | 15 | 25 | 30 | 35 | 40 |
| **Plateau** | 22 | 28 | 31 | 34 | 37 |

This is the heart of the game: **the family that looks best in a cheap experiment is the worst at scale.** One experiment misleads you. Two at different sizes show the slope, but cost cash and time.

### 2. Which market takes off, and when

Either Enterprise or Consumer demand triples at a random quarter from Q4 2018 to Q2 2020. The other never does.

The player is told this rule, including the size of the jump and the range of dates, in the opening letter, beside revenue and when launching. Only which market and the exact quarter are secret. Without it, players take poor early revenue for the ceiling.

Takeoff belongs to a market, so it lifts every product sold there: two products in one market is a bet on it, and one in each is a hedge. It's announced at the end of the first quarter the player sells any product in that market after it happens. If they aren't in it, the game says nothing, so scouting still matters.

### 3. Which techniques matter

There are five techniques. Each game secretly makes one a breakthrough, one a dead end and three solid.

| Strength | Capability points at full effect | Efficient serving cuts serving cost from 25% to |
|---|---|---|
| **Breakthrough** | 10 | 10% |
| **Solid** | 5 | 15% |
| **Dead end** | 1 | 23% |

The player is told this rule but not which technique is which. Strengths are dealt from their own random stream, so a seed keeps its architectures and takeoff.

Level with the best rival, 5 points raises a product's revenue by about 24% and 10 points by about 46%. A breakthrough at full effect is worth about as much as doubling a run's budget with the best architecture, which adds 9 points.

### 4. When rivals adopt each technique

Each technique has its own random quarter, from Q2 2018 to Q4 2020, when rivals adopt it. These dates also have their own random stream. A headline announces each one as it happens, and nothing hints at those still to come. See [Rivals and revenue](#rivals-and-revenue).

## Actions

| Action | Focus | Cash | Effect |
|---|---|---|---|
| **Experiment** | 1 | You choose, from $30k | Noisy capability reading (±2) for one family at that size |
| **Train** | 2 | You choose, from $200k | Produces a model; see below |
| **Research** | 1 | $50k, or $25k once rivals have the technique | Moves one technique a step forward; see below |
| **Update** | 1 | $100k | Adds every finished technique to your best-scoring model; see below |
| **Launch** | 1 | $60k | Adds a product to what you sell, if an engineer is free; see below |
| **Retire** | – | Free | Takes a product off sale and releases its engineer |
| **Set effort** | – | Free | Turns a product's reasoning effort up or down; see below |
| **Scout** | 1 | $20k | Names the market that will take off; right 75% of the time |
| **Consult** | 1 | Earns $90k | Each further gig in the same quarter pays half as much |
| **Hire** | 1 | Salary | Researcher ($45k a quarter) or engineer ($40k); starts next quarter |
| **Raise** | 2 | Up to 50% of valuation | Up to three rounds; each dilutes you and sets a board target; see [below](#funding-and-the-board) |

A **product** is something you sell in a market. You can sell several at once.

| Product | Market | Needs one model with | Demand compared with the API |
|---|---|---|---|
| **API** | Enterprise | – | 1.0 |
| **Chat** | Consumer | – | 1.0 |
| **Command line coding** | Enterprise | A score of at least 25, and tool use | 0.4 |
| **GUI coding** | Consumer | A score of at least 30, and tool use | 0.4 |

GUI coding is aimed at people who would rather describe an app than open a terminal, which is why it sits in the Consumer market.

- **The coding products are locked** until a single model meets their needs, and Launch says what's missing. The score is the benchmark score you can see, never true capability. Tool use is needed however weak it turns out to be.
- A coding product runs only on models that meet its needs. Models never lose a technique or a score, so one on sale always has a model.

- Each researcher beyond the second makes training budgets go 10% further.
- **Every product needs an engineer** who has already started. Each engineer beyond that adds 25% to the revenue of all products, up to 50%.
- You can hire engineers until you have one for each product on sale, two to spare, and one for the next launch if there is anything left to launch, even if it's still locked. Those still to join count. Any more would only cost salary.
- **Quality** decides what a product sells, compared with the best rival's. It's the capability of the model it runs on, plus its share of the points from each technique in that model. Each product runs on whichever of your models that can run it has the best visible quality for it, judged by benchmark score and the latest readings of its techniques.
- The board and investors look at total revenue.
- Fixed overhead is $20k a quarter, so the starting team burns $150k.

## Research

Research gives you a way to compete besides a bigger training run. A **technique** is know-how that makes your models better at some products, or cheaper to run.

| Technique | API | Chat | Command line coding | GUI coding | Also |
|---|---|---|---|---|---|
| **Learning from feedback** | Half | Full | – | Half | |
| **Longer context** | Half | – | Full | Half | |
| **Reasoning effort** | Half | Half | Full | Half | Only at high effort, which costs more to serve |
| **Tool use** | – | – | Half | Full | Both coding products need it, even if it's a dead end |
| **Efficient serving** | – | – | – | – | Cuts serving cost for everything you sell |

- A project takes three steps, with at most one step per project each quarter.
- Every two researchers let you work on one project a quarter. The starting pair can run one, and four researchers can run two.
- The first step gives a reading of the technique's strength to about ±1.5 points, and the second to about ±1. The last gives none.
- You can stop at any time by not continuing, and come back later. Progress is kept.
- Once rivals have a technique it's public knowledge, and each step you have left costs half as much.
- A finished technique goes into every model you train from then on. A run already under way doesn't gain it.
- **Update** adds every finished technique that goes into models to the one you have with the best benchmark score. Products that run on it gain at once. Its benchmark score and true capability don't change. It's refused if there's nothing to add.
- Efficient serving is the exception. It isn't part of a model: it applies to every product, present and future, from the quarter it's finished. It adds nothing to quality, for the player or for rivals.
- Its readings are in points like any other, and the game says what serving cost each one stands for, reading between the figures for the three strengths. Once it's finished the player is told the true cost, because they pay it.
- On screen, quality uses the latest reading. A technique without one counts as solid and is marked as unknown. A reading can fall outside the possible strengths, so for quality it's held between 1 and 10.

**Reasoning effort is a dial.** Each product launches at normal effort, and can be switched between normal and high whenever you like once its model has the technique. High effort gives the points above but adds 10 percentage points to that product's serving cost, whatever the cost was before. Normal effort gives and costs nothing. Before switching, you see what it would do to the product's quality, by your latest reading, and to its serving cost.

For a product level with its rival, at the normal 25% serving cost and at half effect:

- a breakthrough raises income after serving by about 8%;
- a solid technique lowers it by about 3%, and a dead end by more.

Only command line coding gets the full effect. There a solid technique raises income by about 8%, so high effort pays more often.

So the right setting depends on the game, on how far ahead the product is, and on whether you've finished efficient serving. If a newer model with the technique would suit a product better at high effort than the one it runs on, switching moves the product to it.

## The training run

The run plays out within the turn, as a loss curve drawn in four parts with three pauses.

1. At each pause you see a forecast of final capability. It narrows from ±8 to ±5 to ±3.
2. You choose to **continue** or **kill**. Killing refunds the unspent budget but not the focus.
3. One run in four hits a **spike**. You then choose to:
   - **Roll back**: lose 40% of the budget's effect.
   - **Push on**: a coin flip between no harm and losing the whole run.
4. The finished model's score is shown as a range. Its true value emerges through sales.

A new model goes straight into every live product it would be better for. That usually means one that scores higher, but a lower score can be made up by techniques. Otherwise it isn't used.

Every ± is a typical error: about two readings in three land inside it.

## Rivals and revenue

- The **frontier** is the best rival model. It starts at 16 and rises 2 each quarter, reaching 46 by the end.
- Revenue depends on how your model compares with the frontier, so a product fades unless you retrain.
- The base market is $350k a quarter, growing 5% a quarter. A share is capped at 50%, and level with the frontier earns 25%.
- Serving customers costs 25% of revenue, or less once efficient serving is finished, plus 10 points for a product at high effort. Cash, runway and the quarter's summary all count what's left. Runway assumes that what's still on sale will sell as it did last quarter, and leaves out anything you've retired.
- **Rivals research too.** From the quarter they adopt a technique, the best rival's quality for each product includes half of what that product could get from it. Researching early gives you a big lead that later shrinks. Never researching leaves you behind.
- What rivals gain never depends on what you have finished or how you run your products.
- The headline names the technique but never says how strong it is. On screen, a rival's quality counts the technique at your own latest reading of it, or as solid (marked "?") if you have none.
- Adoption doesn't change the frontier itself, so it doesn't affect your valuation or score directly.
- Otherwise rivals appear only as headlines when the frontier moves. They don't act on their own yet.

## Funding and the board

- Investors value you on your benchmark score. The final score uses true capability.
- Valuation = $3,000k + 12 × quarterly revenue + $250k for each capability point above (frontier − 8).
- Raising early is possible but expensive in ownership. Waiting for a strong model risks running out of cash.
- You can raise **up to three rounds**, at least six quarters apart. After the first, the quarter that has just ended must also have met the board's target. When a round isn't open, Raise says what would open it.
- Every round follows the same rules: it dilutes you, sets a new target, and restores the board's confidence and its four quarters of grace.
- **The second round pays for managers.** You get a fourth focus every quarter from the one after it.
- Four quarters after a raise, the board expects quarterly revenue of $150k or double its level at the raise, whichever is higher.
- Board confidence starts at 3. From then on, each quarter below target costs 1 and each quarter on target restores 1. At 0 you're ousted.

## Balance check

`npm run balance` plays scripted strategies against the real rules, 5,000 games each. Give it a second number to start from another seed, for a separate set of games.

- **Experiments at two sizes** is the careful player, and plays the whole game: six experiments in two quarters, an early raise, a big first run, research that follows the readings, updates, all four products, reasoning effort, and one last run in Q4 2020 with whatever cash is left. The rows starting "…" below it change one thing about that player.
- **Trusts cheap experiments**, **Always picks Attention** and **Knows the answer** play the same way but choose an architecture differently. Each raises money when that suits it best. Knowing the answer, it's best never to raise.
- **No scripted player raises more than once**, so nothing here measures later rounds or the fourth focus.
- **Ordinary play** is closer to someone's first few games. It experiments as carefully, but never researches, sells only what any model can run and doesn't plan for the end.

| Strategy | Bankrupt | Ousted | Median score | Top 10% score | Found the scaler | Focus used per quarter after launch | Without gigs | Quarters after launch with no action | Or nothing but gigs |
|---|---|---|---|---|---|---|---|---|---|
| Only consults | 0% | 0% | 3,760 | 3,760 | n/a | n/a | n/a | n/a | n/a |
| All in, no reserve | 15% | 36% | 0 | 10,477 | 33% | 0.2 | 0.2 | 90% | 90% |
| Ordinary play | 0% | 17% | 6,577 | 12,914 | 73% | 1.0 | 0.3 | 22% | 79% |
|   … and sells in both markets | 0% | 17% | 6,713 | 15,400 | 73% | 1.0 | 0.4 | 19% | 76% |
| Trusts cheap experiments | 0% | 0% | 13,538 | 17,561 | 0% | 3.0 | 1.8 | 0% | 1% |
| Always picks Attention | 0% | 0% | 25,719 | 44,090 | 34% | 3.0 | 1.8 | 0% | 0% |
| Experiments at two sizes | 0% | 0% | 28,881 | 32,133 | 74% | 3.0 | 1.9 | 0% | 0% |
|   … and pushes through spikes | 0% | 12% | 28,912 | 32,391 | 74% | 3.0 | 2.0 | 0% | 0% |
|   … and kills poor runs | 0% | 0% | 28,879 | 32,133 | 74% | 3.0 | 1.9 | 0% | 0% |
|   … and sells in one market | 0% | 5% | 19,326 | 24,388 | 74% | 3.0 | 1.7 | 0% | 2% |
|   … and only retrains | 0% | 0% | 19,959 | 23,416 | 74% | 3.0 | 0.5 | 0% | 64% |
|   … and launches everything at once | 0% | 0% | 28,623 | 31,907 | 74% | 3.0 | 1.8 | 0% | 1% |
|   … and researches learning from feedback first | 0% | 0% | 28,574 | 31,831 | 74% | 3.0 | 2.0 | 0% | 0% |
|   … and researches longer context first | 0% | 0% | 28,206 | 31,560 | 74% | 3.0 | 2.0 | 0% | 0% |
|   … and researches reasoning effort first | 0% | 0% | 27,809 | 31,275 | 74% | 3.0 | 2.0 | 0% | 0% |
|   … and researches tool use first | 0% | 0% | 28,881 | 32,133 | 74% | 3.0 | 1.9 | 0% | 0% |
|   … and researches efficient serving first | 0% | 0% | 28,608 | 31,955 | 74% | 3.0 | 1.9 | 0% | 0% |
|   … and researches in the best set order | 0% | 0% | 28,608 | 31,923 | 74% | 3.0 | 1.9 | 0% | 1% |
| Knows the answer | 0% | 0% | 44,048 | 48,292 | 100% | 3.0 | 1.7 | 0% | 0% |

The last four columns count only quarters that begin with a product on sale. "Without gigs" leaves out consulting, which the better players do with any focus they have left. "No action" means no focus was used at all, and "Or nothing but gigs" adds the quarters in which consulting was all the player did. "n/a" means the player never launches.

### Targets

Each was checked on three separate sets of 5,000 games, and the figures are the range across them. `npm test` checks the ones marked with a star too. **Two are missed.** Neither has been tuned away: the playtest will show whether they matter.

| Check | Target | Measured | |
|---|---|---|---|
| Focus used per quarter after launch without gigs, careful player | At least 2 of 3 | 1.9 | **Missed**, narrowly |
| Quarters after launch with nothing but gigs or no action, careful player * | 5% or less | 0–1% | Met |
| The same, knowing the best architecture * | 10% or less | 0% | Met |
| Selling in both markets compared with one, ordinary play * | Within 1.25 times | 1.02 times | Met |
| Selling in both markets compared with one, careful player | Within 1.25 times | 1.5 times | **Missed** |
| Researching compared with only retraining * | Higher median | 44–45% higher | Met |
| Best and worst first technique * | Within 1.25 times | 1.04 times | Met |
| Following the readings compared with the best of all 120 set orders | Higher median | 0.7–1.4% higher | Met, only just |
| Launching everything at once compared with the careful player | Lower median | 0.4–1.4% lower | Met, only just |
| Claims about experimenting * | Still hold | Hold | Met |

About the misses:

- **Real work after launch.** With gigs the careful player uses all 3 focus, but so does the player that only retrains, which does nothing but gigs in 64% of its quarters. So gigs aren't counted. The careful player's 1.9 also hides a slope: nearly 3 focus of work around the end of 2018, then only 1.1 to 1.6 from Q3 2019 to Q3 2020, before one last push in Q4. `npm test` guards a floor of 1.5, not the target.
- **One market against both.** For the careful player both markets are worth about 1.5 times as much as one (28,881 against 19,326). The one-market player scouts, stays while its market could still be the one to take off, and moves when the other has become twice as likely.

What it shows:

- Careful experimenting beats guessing and hindsight at the median, but doesn't guarantee success. Always picking Attention does have the better average and top end, because it saves the cost of experimenting and is right a third of the time.
- Playing safe survives and achieves little.
- Research and the products it opens are worth a lot. Which technique comes first matters much less, though the careful player and the one that knows the answer both start with tool use in every game.
- Following the readings and holding back a launch each help, but only just. Those two choices are the weakest in the game.
- Ordinary play is about as winnable as before Stage A: a median of about 6,500 and 17–19% ousted, against 6,036 and 18%.
- Going broad is much better than selling in one market for a player that does everything else well. In ordinary play the two are within 3% of each other, so picking a market is only a real choice for a player who leaves much of the game alone.
- Pushing through a spike is a gamble with a similar median and many more oustings. Killing poor runs no longer matters to the careful player, because its one big early run is nearly always ahead of its rivals.
- A player that does everything well is almost never ousted or bankrupt. The danger is all in learning the game.

What it doesn't show:

- Whether any of this is fun. Only people playing it can show that.
- The value of hiring researchers. The careful player did no better when it hired some.

**A known shortcut:** the family that does worst in a $50k experiment is almost always the scaler. A player who notices this from the end screen needs three cheap experiments, finds the scaler nearly every time, and has a median of about 38,700. This was already true before Stage A. No scripted player in the table uses it.

### What tuning changed

| Setting | Was | Now | Why |
|---|---|---|---|
| Coding products' demand, compared with the API | 0.7 | 0.4 | Winners ran away with it, and tool use was too clearly the best first technique |
| Size of the takeoff | 4 times | 3 times | Winners ran away with it, even after the cut above |
| Points of quality needed to pull ahead (`shareWidth`) | 6 | 10 | A good lead sold almost all it could, so further techniques added little; a small deficit was also fatal |
| Steady architecture | 14, then 6 a doubling | 15, then 5 a doubling | It was good enough at scale that always picking Attention beat experimenting |
| Error of technique readings | ±4, then ±2 | ±1.5, then ±1 | The first reading was too vague to act on |
| Extra serving cost of high effort | 15 points | 10 points | With the wider spread above, even a breakthrough wouldn't have paid at half effect |
| Growth of the frontier | 2.3 a quarter | 2 a quarter | Rivals' techniques now add to it, which had made ordinary play much harder |

Two older changes still stand:

- Rolling back a spike originally cost 30% of the budget's effect, which gave it the better median as well as the lower risk, so it costs 40%.
- An earlier version gave the plateau family a sudden hard ceiling. Experiments then found the scaler only 41% of the time, so good play went unrewarded. A visibly shallower slope fixed it.

## Screen

One page, no scrolling between decisions:

- **Top:** quarter, cash, quarters of runway, ownership, board confidence.
- **Left, above:** a live view of the company. The team, racks, board members and lights follow the game, and people remark on what just happened. Like the cut-scenes, it shows only what the player already knows.
- **Left, below:** the evidence board, with two views. One plots every experiment and run by size and capability for each family, and the player judges the slopes by eye. The other shows each technique's progress, the products it helps, its readings and whether rivals have it. Opening an action turns the board to the view that bears on it.
- **Centre:** available actions and remaining focus. Launch lists every product you aren't selling, with what each locked one is missing. Actions past their use fold into a "Less useful now" group at the bottom: Experiment after the first launch, Raise after the third round, Research once every technique is finished, Update once your best model has all it can use too. Experiment can still be used from there.
- **Right:** your model against the frontier, the products on sale and headlines. The panel also says what serving customers costs. Each product shows its revenue last quarter, its quality against the best rival's (from benchmark scores and technique readings, never the hidden truth), a way to retire it and, once you've finished the technique, its reasoning effort. There's room for four products at 1366×768.
- **Overlay:** the training run.

Changes play out on screen: cash counts through costs and then sales, new readings land on the board, and a loss spike shakes the overlay. All of it is skipped for people who ask their device for less motion.

## Technical approach

- TypeScript in the browser, with no server.
- The simulation is a pure function of state, action and random seed, separate from the interface. This makes games replayable and lets scripted players test balance.
- The build is one HTML file, so it can be sent to playtesters.

## Cut-scenes

Short animated scenes mark the company's firsts. Each plays once per game, takes about 5–7 seconds and can be skipped or turned off.

| Scene | Plays when |
|---|---|
| Day one in the garage | The player starts from the opening letter |
| First GPU rack | First experiment or training run |
| First model in training | First training run starts; shows the chosen architecture reading, with more racks for a bigger budget |
| First model says hello | First run to finish; what it says depends on its benchmark score |
| Ahead of everyone | The first finished model to score above the best rival |
| A run is lost | The first run lost after pushing on through a spike |
| First finished technique | The last step of the first technique; names it, but looks the same however strong it is |
| First launch | First launch; offices or homes light up, depending on the market |
| First coding product | First launch of either; the customer goes to sleep while it fixes a bug or builds an app |
| A market takes off | The first time the player is told that a market they sell in has taken off; the queue is made of that market's customers |
| In the black | The first quarter in which sales, after serving costs, cover the running costs; consulting doesn't count |
| The board arrives | The first raise; the pile of money matches the amount |
| The managers arrive | The quarter their extra focus starts |
| First new hire | The quarter they start |
| Endings | Finished (a headquarters as tall as the final score), bankrupt or ousted |

No action is followed by more than two scenes. Only the end of a quarter can earn more, and the ones left over play when a later quarter ends, after anything newer. An ending always plays alone, so anything still waiting then is dropped.

The same people turn up throughout: the player in an orange jumper, the same first team, hires, managers and board members. So do a plant, a bicycle and a cat. For people who ask their device for less motion, each scene is its last moment as a still picture.

They change no rules. Until the game is over they use only what the player already knows, so a scene can't hint at a hidden truth.

# Part 2: Planned

Every number here is a starting guess, to be settled by scripted players and playtests. The rules in Part 1 stay unless this part says otherwise.

## Modalities

A **modality** is a kind of thing a model can make: text, image, audio or video. Each new one is a second company inside the first, with its own models, rivals and training bets.

| Modality | Opens | Product | Market | Demand compared with the API | Training cost compared with text |
|---|---|---|---|---|---|
| **Image** | Q1 2021 | Image generator | Consumer | 0.7 | Same |
| **Audio** | Q1 2022 | Voice assistant | Consumer | 0.5 | Same |
| **Video** | Q1 2023 | Video studio | Enterprise | 1.5 | 3 times |

- **What you learned about text doesn't carry over.** The three architecture profiles are shuffled again for each modality. The family that won at text may be the plateau for images, so experimenting matters again.
- Each modality has its own rival frontier. It starts at 10 when the modality opens and rises 3 a quarter, so arriving early is cheap and arriving late is not.
- Experiment and Train ask which modality first. The evidence board shows one modality at a time.
- **Modalities feed each other.** An image model that is level with its rivals adds 3 points to Chat and GUI coding. An audio model adds 3 to Chat. Video gives nothing back, but has the most demand.
- Techniques apply to text only at first. Efficient serving is the exception and helps everything.

The settings for this already exist: `MODALITIES` in `src/sim/config.ts` gives each modality's opening quarter, rival frontier, training cost and products. Text is the only one in it so far.

Doing all three well shouldn't be affordable. Skipping all of them should be a respectable way to play.

## A longer game

Modalities need room, so the game grows to 32 quarters. This can't be done by changing the number of turns. If the frontier kept rising 2 a quarter, it would reach 78 by Q4 2024. Matching that would take a run of about $14M even with the best architecture, while a product level with its rival would earn about $1.2M a quarter after takeoff.

Later funding rounds and the fourth focus are already built, as Part 1 describes. The longer game also needs:

- **A second takeoff.** The market that didn't take off by 2020 does so between Q1 2022 and Q4 2023.
- **A new balance** of frontier growth, market growth and training cost, so that the largest sensible run is always a bet and never impossible.

## Screen changes

The page still fits without scrolling between decisions.

- **Left, below:** the evidence board gains a switch between modalities.
- **Experiment** leaves the "Less useful now" group when a new modality opens.
- **Cut-scenes:** first image, first voice and first video. As now, they never hint at a hidden truth.
- **End screen:** reveals each modality's profiles beside today's reveals.

# How we'll judge it

Have about five people play twice without coaching. It passes if most of them:

- hesitate over, or talk through, at least one training run;
- hesitate over at least one choice made after their first launch;
- can explain why they lost or won in terms of their own choices;
- play differently the second time;
- ask for another game.

The checks for scripted players are in the [plan](plan.md).
