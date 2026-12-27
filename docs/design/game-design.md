# Game design: 2017–2024

You run an AI start-up from a garage in 2017 to the end of 2024. You decide what to research, what to train, what to sell and how much of the company to give away.

Money is in thousands of dollars unless stated.

**Status:** Part 1 is built and covers 2017–2020. Part 2 is designed but not built, and the order of work is in the [plan](plan.md). The first informal playthrough found that the game goes flat after the first launch.

## The questions the game asks

1. **Is it tense to decide whether to bet the company on a training run?** The first prototype was built to answer this. It's still the heart of the game.
2. **What do you do with a lead once you have one?** Part 1 has only begun to answer this, with a second product to sell, techniques to research and rivals that catch up on them. After the first launch, the careful scripted player still uses 1.1 of its 3 focus a quarter and does nothing at all in 20% of quarters. Researching as well, and updating its model with what it learns, raises that to 1.9 and leaves almost no idle quarters. The one that knows the best architecture does nothing in 66%.
3. **Do you specialise or go broad?** This is the question for the later game, when text, image, audio and video compete for the same money and attention.

A new feature belongs in the game if it makes one of these harder to answer. More things to click isn't enough.

## Scope

| Area | Built | Planned (Part 2) | Later |
|---|---|---|---|
| **Time** | 16 quarters, 2017–2020 | 32 quarters, 2017–2024 | |
| **Research** | Experiments with architectures; four techniques, and Update | One more technique | Data, open source |
| **Products** | The API and Chat, side by side | Command line coding and GUI coding | Pricing |
| **Modalities** | Text | Image, audio, video | Robotics |
| **Rivals** | A steadily rising frontier; rivals that adopt techniques | – | Named rivals that act on their own |
| **Money** | One funding round | Up to three rounds | Buying hardware |
| **Team** | Researchers and engineers | Both limit how much you can run at once | Named staff, founder backgrounds |
| **World** | Headlines, including about techniques | Headlines about modalities | Events, safety and trust, regulation |
| **App** | Cut-scenes, live office | Scenes for new firsts | Saving, sound |

Dates are loose. A player may ship a coding tool in 2019, years before anyone really did. The game already shuffles which architecture wins, so real history is never a guide.

# Part 1: Built

## Shape of a game

- 16 turns, one per quarter, Q1 2017 to Q4 2020.
- You start with $1,000k, 2 researchers, 1 engineer and 100% ownership.
- You have **3 focus** per quarter: the founder's attention, and the limit on what you can do.
- The game ends after Q4 2020, at bankruptcy (cash below zero), or when the board ousts you.
- Final score: your ownership share × (company valuation + cash).

## Hidden truths

Four things are drawn at random each game and never stated outright until the end screen reveals them.

### 1. Which architecture scales

The families are Recurrent, Convolutional and Attention. Each secretly gets one of three profiles, so knowing real history doesn't help.

| Capability at a run costing | $50k | $200k | $400k | $800k | $1,600k |
|---|---|---|---|---|---|
| **Scaler** | 5 | 23 | 32 | 41 | 50 |
| **Steady** | 14 | 26 | 32 | 38 | 44 |
| **Plateau** | 22 | 28 | 31 | 34 | 37 |

This is the heart of the game: **the family that looks best in a cheap experiment is the worst at scale.** One experiment misleads you. Two at different sizes show the slope, but cost cash and time.

### 2. Which market takes off, and when

Either Enterprise or Consumer demand quadruples at a random quarter from Q4 2018 to Q2 2020. The other never does.

The player is told this rule, including the size of the jump and the range of dates, in the opening letter, beside revenue and when launching. Only which market and the exact quarter are secret. Without it, players take poor early revenue for the ceiling.

Takeoff belongs to a market, so it lifts every product sold there: two products in one market is a bet on it, and one in each is a hedge. It's announced at the end of the first quarter the player sells any product in that market after it happens. If they aren't in it, the game says nothing, so scouting still matters.

### 3. Which techniques matter

There are five techniques. Each game secretly makes one a breakthrough, one a dead end and three solid.

| Strength | Capability points at full effect | Efficient serving cuts serving cost from 25% to |
|---|---|---|
| **Breakthrough** | 10 | 10% |
| **Solid** | 5 | 15% |
| **Dead end** | 1 | 23% |

The player is told this rule but not which technique is which. Strengths are dealt to all five even though only four can be researched so far, and from their own random stream, so a seed keeps its architectures and takeoff.

Level with the best rival, 5 points raises a product's revenue by about 39% and 10 points by about 68%.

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
| **Raise** | 2 | Up to 50% of valuation | Once per game; dilutes you and sets a board target |

A **product** is something you sell in a market. You can sell several at once.

| Product | Market | Demand compared with the API |
|---|---|---|
| **API** | Enterprise | 1.0 |
| **Chat** | Consumer | 1.0 |

- Each researcher beyond the second makes training budgets go 10% further.
- **Every product needs an engineer** who has already started. Each engineer beyond that adds 25% to the revenue of all products, up to 50%.
- You can hire engineers until you have one for each product on sale, two to spare, and one for the next launch if there is anything left to launch. Those still to join count. Any more would only cost salary.
- **Quality** decides what a product sells, compared with the best rival's. It's the capability of the model it runs on, plus its share of the points from each technique in that model. Each product runs on whichever of your models has the best visible quality for it, judged by benchmark score and the latest readings of its techniques.
- The board and investors look at total revenue.
- Fixed overhead is $20k a quarter, so the starting team burns $150k.

## Research

Research gives you a way to compete besides a bigger training run. A **technique** is know-how that makes your models better at some products, or cheaper to run.

| Technique | API | Chat | Also |
|---|---|---|---|
| **Learning from feedback** | Half | Full | |
| **Longer context** | Half | – | |
| **Reasoning effort** | Half | Half | Only at high effort, which costs more to serve |
| **Efficient serving** | – | – | Cuts serving cost for everything you sell |

- A project takes three steps, with at most one step per project each quarter.
- Every two researchers let you work on one project a quarter. The starting pair can run one, and four researchers can run two.
- The first step gives a reading of the technique's strength to about ±4 points, and the second to about ±2. The last gives none.
- You can stop at any time by not continuing, and come back later. Progress is kept.
- Once rivals have a technique it's public knowledge, and each step you have left costs half as much.
- A finished technique goes into every model you train from then on. A run already under way doesn't gain it.
- **Update** adds every finished technique that goes into models to the one you have with the best benchmark score. Products that run on it gain at once. Its benchmark score and true capability don't change. It's refused if there's nothing to add.
- Efficient serving is the exception. It isn't part of a model: it applies to every product, present and future, from the quarter it's finished. It adds nothing to quality, for the player or for rivals.
- Its readings are in points like any other, and the game says what serving cost each one stands for, reading between the figures for the three strengths. Once it's finished the player is told the true cost, because they pay it.
- On screen, quality uses the latest reading. A technique without one counts as solid and is marked as unknown. A reading can fall outside the possible strengths, so for quality it's held between 1 and 10.

**Reasoning effort is a dial.** Each product launches at normal effort, and can be switched between normal and high whenever you like once its model has the technique. High effort gives the points above but adds 15 percentage points to that product's serving cost, whatever the cost was before. Normal effort gives and costs nothing. Before switching, you see what it would do to the product's quality, by your latest reading, and to its serving cost.

For a product level with its rival, at the normal 25% serving cost and at half effect:

- a breakthrough raises income after serving by about 12%;
- a solid technique lowers it by about 4%, and a dead end by more.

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

- The **frontier** is the best rival model. It starts at 16 and rises 2.3 each quarter, reaching about 50 by the end.
- Revenue depends on how your model compares with the frontier, so a product fades unless you retrain.
- The base market is $350k a quarter, growing 5% a quarter. A share is capped at 50%, and level with the frontier earns 25%.
- Serving customers costs 25% of revenue, or less once efficient serving is finished, plus 15 points for a product at high effort. Cash, runway and the quarter's summary all count what's left.
- **Rivals research too.** From the quarter they adopt a technique, the best rival's quality for each product includes half of what that product could get from it. Researching early gives you a big lead that later shrinks. Never researching leaves you behind.
- What rivals gain never depends on what you have finished or how you run your products. A technique that isn't in the game yet gives them nothing and gets no headline.
- The headline names the technique but never says how strong it is. On screen, a rival's quality counts the technique at your own latest reading of it, or as solid (marked "?") if you have none.
- Adoption doesn't change the frontier itself, so it doesn't affect your valuation or score directly.
- Otherwise rivals appear only as headlines when the frontier moves. They don't act on their own yet.

## Funding and the board

- Investors value you on your benchmark score. The final score uses true capability.
- Valuation = $3,000k + 12 × quarterly revenue + $250k for each capability point above (frontier − 8).
- Raising early is possible but expensive in ownership. Waiting for a strong model risks running out of cash.
- Four quarters after the raise, the board expects quarterly revenue of $150k or double its level at the raise, whichever is higher.
- Board confidence starts at 3. From then on, each quarter below target costs 1 and each quarter on target restores 1. At 0 you're ousted.

## Balance check

`npm run balance` plays scripted strategies against the real rules, 5,000 games each. The rows starting "…" are variations on experimenting at two sizes.

| Strategy | Bankrupt | Ousted | Median score | Top 10% score | Found the scaler | Focus used per quarter after launch | Quarters after launch with no action |
|---|---|---|---|---|---|---|---|
| Only consults | 0% | 0% | 3,760 | 3,760 | n/a | n/a | n/a |
| Trusts cheap experiments | 0% | 73% | 0 | 3,585 | 0% | 1.2 | 5% |
| All in, no reserve | 29% | 25% | 0 | 9,531 | 33% | 0.2 | 89% |
| Always picks Attention | 0% | 38% | 3,718 | 11,482 | 34% | 0.7 | 54% |
| Experiments at two sizes | 0% | 30% | 4,445 | 11,529 | 63% | 1.1 | 20% |
|   … and pushes through spikes | 0% | 33% | 4,596 | 11,933 | 63% | 1.0 | 23% |
|   … and kills poor runs | 0% | 29% | 4,793 | 11,850 | 63% | 1.0 | 24% |
|   … and sells in both markets | 0% | 30% | 4,464 | 13,224 | 63% | 1.1 | 16% |
|   … and researches and retrains | 0% | 30% | 4,359 | 12,881 | 63% | 1.8 | 0% |
|   … and researches and updates | 0% | 19% | 5,840 | 15,731 | 63% | 1.9 | 0% |
| Knows the answer | 0% | 12% | 8,066 | 14,851 | 100% | 0.5 | 66% |

The last two columns count only quarters that begin with a product on sale. "No action" means no focus was used, so retiring a product doesn't count. "n/a" means the player never launches.

What it shows:

- Careful experimenting beats guessing and hindsight, but doesn't guarantee success.
- Playing safe survives and achieves little.
- Killing poor runs early is worth doing.
- Selling in both markets and picking one are both worth doing: the medians are within 1% of each other, and going broad has the higher top end.
- Research pays if you update the model you have with what you learn: the median is 31% higher than without research. Paying for a full training run to use each technique doesn't: the median is 2% lower and the top end 12% higher. Both scripted players take techniques in a fixed order, whatever the readings say, so the game ends before they finish reasoning effort or efficient serving.
- Rivals adopting techniques makes every strategy that sells something harder: careful experimenting's median falls by 26% and it's ousted in 30% of games instead of 18%. Going all in now fails more often than not.
- There is too little to do after launch without research. Careful experimenting uses about 1.1 of 3 focus a quarter, and knowing the answer uses about half that. Part 2 is meant to fix this.
- Pushing through a spike is a real gamble: a similar median and a higher top end, but more oustings. Rolling back originally cost 30%, which gave it the better median as well as the lower risk, so it now costs 40%.
- An earlier version gave the plateau family a sudden hard ceiling. Experiments then found the scaler only 41% of the time, so good play went unrewarded. A visibly shallower slope fixed it.

What it doesn't show:

- Whether any of this is fun. Only people playing it can show that.
- The value of hiring researchers, who now also allow more research projects. No scripted player does.
- Whether a cleverer strategy breaks the economy.

## Screen

One page, no scrolling between decisions:

- **Top:** quarter, cash, quarters of runway, ownership, board confidence.
- **Left, above:** a live view of the company. The team, racks, board members and lights follow the game, and people remark on what just happened. Like the cut-scenes, it shows only what the player already knows.
- **Left, below:** the evidence board, with two views. One plots every experiment and run by size and capability for each family, and the player judges the slopes by eye. The other shows each technique's progress, the products it helps, its readings and whether rivals have it. Opening an action turns the board to the view that bears on it.
- **Centre:** available actions and remaining focus. Actions past their use fold into a "Less useful now" group at the bottom: Experiment after the first launch, Raise once it's done, Research once every technique is finished, Update once your best model has all it can use too. Experiment can still be used from there.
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
| First finished technique | The last step of the first technique; names it, but looks the same however strong it is |
| First launch | First launch; offices or homes light up, depending on the market |
| The board arrives | The raise; the pile of money matches the amount |
| First new hire | The quarter they start |
| Endings | Finished (a headquarters as tall as the final score), bankrupt or ousted |

They change no rules. Until the game is over they use only what the player already knows, so a scene can't hint at a hidden truth.

# Part 2: Planned

Every number here is a starting guess, to be settled by scripted players and playtests. The rules in Part 1 stay unless this part says otherwise.

## Research

Projects, readings and strengths work as in Part 1. Tool use is still to come.

### The techniques

Learning from feedback, longer context and reasoning effort are built for the API and Chat, and efficient serving is built.

| Technique | API | Chat | Command line coding | GUI coding | Also |
|---|---|---|---|---|---|
| **Learning from feedback** | Half | Full | – | Half | |
| **Longer context** | Half | – | Full | Half | |
| **Reasoning effort** | Half | Half | Full | Half | Only at high effort |
| **Tool use** | – | – | Half | Full | Both coding products need it, even if it's a dead end |
| **Efficient serving** | – | – | – | – | Cuts serving cost everywhere, with no update needed |

Reasoning effort works as in Part 1. A solid technique at full effect, which only command line coding gets, raises income after serving by about 12% for a product level with its rival, so there high effort pays more often.

## Coding products

Two products join the API and Chat.

| Product | Market | Needs | Demand compared with the API |
|---|---|---|---|
| **Command line coding** | Enterprise | Capability 25 and tool use | 0.7 |
| **GUI coding** | Consumer | Capability 30 and tool use | 0.7 |

- The capability a product needs is checked against the benchmark score you can see.

GUI coding is aimed at people who would rather describe an app than open a terminal, which is why it sits in the Consumer market.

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

Doing all three well shouldn't be affordable. Skipping all of them should be a respectable way to play.

## A longer game

Modalities need room, so the game grows to 32 quarters. This can't be done by changing the number of turns. If the frontier kept rising 2.3 a quarter, it would reach about 87 by Q4 2024. Matching that would take a run of about $28M even with the best architecture, while a product level with its rival would earn about $1.6M a quarter after takeoff.

So the longer game also needs:

- **Up to three funding rounds**, at least six quarters apart. Each needs the last board target to have been met, and sets a higher one.
- **A second takeoff.** The market that didn't take off by 2020 does so between Q1 2022 and Q4 2023.
- **A fourth focus** after the second round, for the managers you can now afford.
- **A new balance** of frontier growth, market growth and training cost, so that the largest sensible run is always a bet and never impossible.

## Screen changes

The page still fits without scrolling between decisions.

- **Centre:** Launch shows what each product needs.
- **Left, below:** the evidence board gains a switch between modalities.
- **Experiment** leaves the "Less useful now" group when a new modality opens.
- **Cut-scenes:** first coding product, first image, first voice and first video. As now, they never hint at a hidden truth.
- **End screen:** reveals each modality's profiles beside today's reveals.

# How we'll judge it

Have about five people play twice without coaching. It passes if most of them:

- hesitate over, or talk through, at least one training run;
- hesitate over at least one choice made after their first launch;
- can explain why they lost or won in terms of their own choices;
- play differently the second time;
- ask for another game.

The checks for scripted players are in the [plan](plan.md).
