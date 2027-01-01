# Game design: 2017–2026

You run an AI start-up from a garage in 2017 to the end of 2026. You decide what to research, what to train, what to sell and how much of the company to give away.

Money is in thousands of dollars unless stated. So is compute, but in what a dollar rented in Q1 2017, and without the dollar sign: see [size and price](#size-and-price).

**Status:** everything here is built and covers 2017–2026: all of Stage A and Stage B of the [plan](plan.md), the training runs and compute that came after them, and the two years after 2024 with [a limit on compute](#the-limit-on-compute), [data centres](#data-centres) and [big customers' contracts](#big-customers-contracts). Its numbers have been tuned with scripted players only: the planned playtest with people was dropped, so [some things were never tested](#what-was-never-tested). The scripted players leave four things to watch: a company that stays with text has little to do after 2022 unless it signs contracts, and [often nothing but that in 2025 and 2026](#playing-on-to-2026); from about 2025 there's more money than anything to spend it on; video is worth more than any other choice after text; and once compute is limited [nobody does well selling in three modalities at once](#choosing-between-training-and-customers).

## The questions the game asks

1. **Is it tense to decide whether to bet the company on a training run?** The first prototype was built to answer this. It's still the heart of the game.
2. **What do you do with a lead once you have one?** Stage A was built to answer this, with four products to sell, techniques to research and rivals that catch up on them. The careful scripted player used to have something to do with only 1.1 of its 3 focus a quarter after launch. It now finds real work for 1.5 to 2.5 from 2018 to 2020, and fills the rest with consulting gigs. After 2022 it runs out of things to do, so the aim of 2 is missed over the whole game: see the [balance check](#balance-check).
3. **Do you specialise or go broad?** This is the question for the later game, when text, images, audio and video compete for the same money and attention. Scripted players do best with text and video. When the game ended in 2024, adding images as well made no difference and trying everything scored about 9% less than video alone. Now that they share one pool of compute the gap is only 3%, but for a duller reason: those players [sell in only two modalities at a time](#choosing-between-training-and-customers) from 2023, whatever they started. Among players that use everything new it's 4%.

A new feature belongs in the game if it makes one of these harder to answer. More things to click isn't enough.

## Scope

| Area | Built | Later |
|---|---|---|
| **Time** | 40 quarters, 2017–2026 | |
| **Research** | Experiments with architectures; six techniques and a seventh from 2022, and Update | Data, open source |
| **Products** | The API, Chat, command line coding, GUI coding, agents, an image generator, a voice assistant and a video studio, side by side | Pricing |
| **Modalities** | Text, images, audio and video | Robotics |
| **Rivals** | A steadily rising frontier in each modality; rivals that adopt techniques | Named rivals that act on their own |
| **Money** | Up to three funding rounds; compute that gets cheaper to rent, but for one shortage; machines of your own to serve customers or train on, and to sell when money is short; customers who need more compute every quarter from 2023, when there's only so much to rent; data centres to get round that; a cloud deal that swaps a share of the company for compute; big customers who pay a fee for compute they're promised | |
| **Team** | Researchers and engineers, who both limit how much you can run at once | Named staff, founder backgrounds |
| **World** | Headlines, including about techniques, new modalities and a compute shortage | Events, safety and trust, regulation |
| **App** | Cut-scenes with sound, live office | Saving, sound outside the cut-scenes |

Dates are loose. A player may ship a coding tool in 2019, years before anyone really did. The game already shuffles which architecture wins, so real history is never a guide.

# The rules

## Shape of a game

- 40 turns, one per quarter, Q1 2017 to Q4 2026. The length is `quarters` in `CONFIG`, and everything on screen that names the last year or counts the years works it out from that.
- You start with $1,000k, 2 researchers, 1 engineer and 100% ownership.
- You have **3 focus** per quarter: the founder's attention, and the limit on what you can do. A second funding round pays for managers, who add a fourth from the quarter after it.
- The game ends after Q4 2026, at bankruptcy (cash below zero), or when the board ousts you.
- Final score: your ownership share × (company valuation + cash + what [your machines](#selling-them) and [data centres](#data-centres) would sell for).

## Hidden truths

Nine things are drawn at random before each game begins. The end screen reveals all but the fourth and the seventh, and of the last only how the designs you paid for turned out. Before that the game never says which architecture scales or how strong a technique is, and names a market that has taken off only once you've sold in it. When rivals adopt each technique and when compute runs short come out in headlines as they happen. Each big customer's offer comes out in its own quarter. How fast usage grows never does: it's for the player to work out.

### 1. Which architecture scales

The families are Recurrent, Convolutional and Attention. Each secretly gets one of three profiles, so knowing real history doesn't help.

| Capability at a run of size | 50k | 200k | 400k | 800k | 1.6M | 6.4M | 32M |
|---|---|---|---|---|---|---|---|
| **Scaler** | 5 | 23 | 32 | 41 | 50 | 68 | 89 |
| **Steady** | 15 | 25 | 30 | 35 | 40 | 50 | 62 |
| **Plateau** | 22 | 28 | 31 | 34 | 37 | 43 | 50 |

This is the heart of the game: **the family that looks best in a cheap experiment is the worst at scale.** One experiment misleads you. Two at different sizes show the slope, but cost cash and time.

Images, audio and video each deal the three profiles out again, separately, so the best family at text is the best at any one of them in only about one game in three. Each has its own random stream, so a seed keeps the truths it had before they were added. See [Modalities](#modalities).

### 2. Which market takes off first, and when each does

Demand in both markets triples, one after the other. Enterprise or Consumer goes first, at a random quarter from Q4 2018 to Q2 2020. The other follows at a random quarter from Q1 2022 to Q4 2023.

The player is told this rule, including the size of the jump and both ranges of dates, in the opening letter, beside revenue and when launching. Only which market goes first and the exact quarters are secret. Without the rule, players take poor early revenue for the ceiling.

Takeoff belongs to a market, so it lifts every product sold there: two products in one market is a bet on it, and one in each is a hedge. It's announced at the end of the first quarter the player sells any product in that market after it happens. If they aren't in it, the game says nothing. The end screen gives both dates.

The second date has its own random stream, so a seed keeps the architectures, first market and first date it had when the game ended in 2020.

**Scouting** names the market that takes off first. The other must be second, so there's nothing more to ask, and nobody can say when. Scout folds away, and is refused with the reason, once it can't tell the player anything:

- they have seen a market take off;
- they have sold something since the last date for the first takeoff without seeing one, so it must have been the other market;
- or both ranges of dates have passed.

### 3. Which techniques matter

There are six techniques from the start. Each game secretly makes one a breakthrough, one a dead end and four solid. [Shared foundations](#research) comes later, and is as likely to be any of the three, whatever the others are. Its strength comes from a random stream of its own, so older seeds play as they did.

| Strength | Capability points at full effect | Efficient serving cuts serving cost from 25% to | Efficient training makes each run go further by |
|---|---|---|---|
| **Breakthrough** | 10 | 10% | 75% |
| **Solid** | 5 | 15% | 35% |
| **Dead end** | 1 | 23% | 5% |

The player is told this rule but not which technique is which. Strengths are dealt from their own random stream, so a seed keeps its architectures and takeoffs.

**Adding efficient training dealt the strengths again**, so a seed from before it may give the other five different ones. Everything else about an old seed is as it was: its architectures, takeoffs and shortage, and when rivals adopt the first five techniques. `npm test` checks that against what 2,000 seeds gave before.

Level with the best rival, 5 points raises a product's revenue by about 24% and 10 points by about 46%. A breakthrough at full effect is worth about as much as doubling a run's size with the best architecture, which adds 9 points.

### 4. When rivals adopt each technique

Each technique has its own random quarter, from Q2 2018 to Q4 2020, when rivals adopt it. These dates also have their own random stream, and are drawn in the order of `TECHNIQUES`. A new technique goes last, so that the others keep theirs. A headline announces each one as it happens, and nothing hints at those still to come. See [Rivals and revenue](#rivals-and-revenue).

### 5. When compute runs short

Once a game, the price of compute doubles for four quarters, and so does the price of [machines](#owning-machines). The shortage starts at a random quarter from Q1 2020 to Q4 2022, each as likely as any other.

The player is told this rule, including the size of the rise, how long it lasts and the range of dates, in the opening letter, under the rent in Train and Experiment, and in Buy. Only the date is secret, so they can prepare for a shortage without being sure when it will come.

- A headline announces the start and another the end, each in the quarter it happens. From the start, the game also says when it will end, and once it's over that it has.
- Until it starts, nothing else gives the date away: the price, headlines, scenes, the office and what people say are the same whatever it is. Once the first possible quarter has come, the warning names only the last, whether or not the shortage is close.
- The date has its own random stream and the headlines use no dice, so a seed keeps its architectures, takeoffs, rivals' dates and other headlines.
- The end screen says when it came, unless the game ended first.

What it does to prices is under [Size and price](#size-and-price).

### 6. How fast usage grows

From Q1 2023 the same sales take more compute to serve every quarter. Each game is dealt one rate, **6%, 10% or 14%**, each as likely as the others, and it never changes. What it does is under [What customers need](#what-customers-need).

The player is told the rule and the three rates in the view of compute, but not which is theirs. They can work it out by setting what customers needed against what serving them cost. The first quarter with any growth is Q2 2023, so by the end of it a careful player can know exactly. From Q1 2022 they're told that usage will grow, though not how fast.

- **Everything shown before a quarter ends goes by the usage of the last quarter in which something sold**: runway, what machines would save, what buying or selling a cluster would do, and how many customers a run would turn away. Going by the current quarter's would give the rate away early.
- No headline, scene, remark or picture depends on it.
- The rate has its own random stream, so a seed keeps everything else it had.
- The end screen says what it was, unless the game ended before there was any growth.

### 7. What big customers will offer

From Q1 2023 there's an offer every quarter. Who asks, how much compute they want, what they pay, the score they need and how long it lasts are all dealt before the game starts, from a random stream of their own. The player sees each offer in its own quarter, and nothing hints at those still to come. The end screen says what came of the contracts they signed, but not what else would have been offered. See [Big customers' contracts](#big-customers-contracts).

### 8. What the rival for sale is worth

One rival runs out of money in every game, in a quarter from Q3 2024 to Q4 2025. Both when that is and how many customers it has are dealt from a random stream of their own. Nothing hints at it before it's for sale. After that its books say roughly how many, for a price, and the end screen says exactly, whether you bought it or not. See [Buying a rival](#buying-a-rival).

### 9. Whether a bold chip works

How lucky each design you could pay for will be is dealt from a random stream of its own. It only matters for a bold one, and nothing says how that will turn out until it's ready. See [Chips of your own](#chips-of-your-own).

## Actions

| Action | Focus | Cash | Effect |
|---|---|---|---|
| **Experiment** | 1 | Rent for the size you choose, from 30k, less what [your machines](#using-them-on-a-run) do | Noisy capability reading (±2) for one family at that size |
| **Train** | 2 | Rent for the size you choose, from 200k, less what your machines do | Produces a model; see below |
| **Research** | 1 | $50k, or $25k once rivals have the technique | Moves one technique a step forward; see below |
| **Update** | 1 | $100k | Adds every finished technique to your best-scoring model; see below |
| **Launch** | 1 | $60k | Adds a product to what you sell, if an engineer is free; see below |
| **Retire** | – | Free | Takes a product off sale and releases its engineer |
| **Set effort** | – | Free | Turns a product's reasoning effort up or down; see below |
| **Scout** | 1 | $20k | Names the market that takes off first; right 75% of the time |
| **Consult** | 1 | Earns $90k | Each further gig in the same quarter pays half as much |
| **Hire** | 1 | Salary | Researcher ($45k a quarter) or engineer ($40k); starts next quarter |
| **Buy** | 1 | $1,000k, or $2,000k in a shortage | A cluster of machines, which arrives next quarter and serves your customers or works on your runs; see [below](#owning-machines) |
| **Sell** | – | Brings in up to $400k | Sells one cluster of your machines for good; see [below](#selling-them) |
| **Build** | 2 | $11.25M, $22.5M or $45M, half now and half when it arrives | From Q1 2023: a data centre, which arrives a year later; see [below](#data-centres). It can be sold as a cluster can |
| **Cloud deal** | 2 | None; 8% of the company | Six quarters of compute from a cloud giant, once a game and from Q1 2024; see [below](#the-cloud-deal) |
| **Sign** | 1 | Free | From Q1 2023: a big customer's contract, which pays a fee every quarter for compute you promise it; see [below](#big-customers-contracts) |
| **Office** | 1 | $6M, $9M, then $12M | From Q1 2024: the next stage of a headquarters, which makes every run go further; see [below](#the-headquarters) |
| **Audit** | 1 | $1M | While a rival is for sale: says roughly what its customers would add to your sales; see [below](#buying-a-rival) |
| **Buyout** | 2 | $45M | While a rival is for sale: brings you its customers and a data centre next quarter; see [below](#buying-a-rival) |
| **Chips** | 2 | $20M | From Q1 2024: chips of your own, which take a year to design and make every machine you own give more; see [below](#chips-of-your-own) |
| **Raise** | 2 | Up to 50% of valuation | Up to three rounds; each dilutes you and sets a board target; see [below](#funding-and-the-board) |

A **product** is something you sell in a market. You can sell several at once.

| Product | Market | Needs one model with | Demand compared with the API |
|---|---|---|---|
| **API** | Enterprise | – | 1.0 |
| **Chat** | Consumer | – | 1.0 |
| **Command line coding** | Enterprise | A score of at least 25, and tool use | 0.4 |
| **GUI coding** | Consumer | A score of at least 30, and tool use | 0.4 |
| **Agents**, from Q1 2024 | Enterprise | A score of at least 55, tool use and reasoning effort | 1.2 |

GUI coding is aimed at people who would rather describe an app than open a terminal, which is why it sits in the Consumer market.

- **The coding products and agents are locked** until a single model meets their needs, and Launch says each thing that's missing. The score is the benchmark score you can see, never true capability. A technique is needed however weak it turns out to be.
- A product with needs runs only on models that meet them. Models never lose a technique or a score, so one on sale always has a model.

- Each researcher beyond the second makes compute go 10% further, in experiments and in training.
- **Every product needs an engineer** who has already started. Each engineer beyond that adds 25% to the revenue of all products, up to 50%.
- You can hire engineers until you have one for each product on sale, two to spare, and one for the next launch if there is anything left to launch, even if it's still locked. Those still to join count. Any more would only cost salary.
- **Quality** decides what a product sells, compared with the best rival's. It's the capability of the model it runs on, plus its share of the points from each technique in that model. Each product runs on whichever of your models that can run it has the best visible quality for it, judged by benchmark score and the latest readings of its techniques.
- The board and investors look at total revenue.
- Fixed overhead is $20k a quarter, so the starting team burns $150k. Each cluster of machines adds $50k.

### Agents

Agents do whole jobs by themselves. They're the biggest text product, and the hungriest.

- **Nobody can make them before Q1 2024.** A headline says when they can. Until then neither Launch nor anything about techniques mentions them. The headline uses no dice, so a seed keeps everything else it had.
- **The same sales take three times the compute of other products.** That counts in [what customers need](#what-customers-need), so once compute is short, selling agents turns away customers of everything else too. Agents lose the same share of sales as the rest.
- **They cost no more money to serve.** The bill is the same share of revenue as for any product, more at high effort and less with efficient serving. Launch says both before you commit.
- They need reasoning effort in the model, but can be sold at normal effort like anything else.
- They belong to text, so they don't count as another modality. Images, audio and video add nothing to them.
- Rivals' techniques, spare engineers and takeoffs affect them as they do any other product.
- Taking them off sale before a big run and bringing them back afterwards costs a focus and $60k each time.

A product's needs are in `NEEDS`, as a score and a list of techniques. When it opens and how much compute it takes are `opens` and `compute` in `PRODUCTS`. In the rules, `openProducts` lists what anyone can sell by now, and `appetite` says how many times the usual compute a product's customers take.

## Research

Research gives you a way to compete besides a bigger training run. A **technique** is know-how that makes your models better at some products, cheaper to run or cheaper to train.

| Technique | API | Chat | Command line coding | GUI coding | Agents | Also |
|---|---|---|---|---|---|---|
| **Learning from feedback** | Half | Full | – | Half | – | |
| **Longer context** | Half | – | Full | Half | Half | |
| **Reasoning effort** | Half | Half | Full | Half | Half | Only at high effort, which costs more to serve. Agents need it, even if it's a dead end |
| **Tool use** | – | – | Half | Full | Full | Both coding products and agents need it, even if it's a dead end |
| **Efficient serving** | – | – | – | – | – | Cuts serving cost for everything you sell |
| **Efficient training** | – | – | – | – | – | Makes every experiment and run go further |
| **Shared foundations** | – | – | – | – | – | From Q1 2022. Gives products of other modalities a share of what text's techniques are worth |

- A project takes three steps, with at most one step per project each quarter.
- Every two researchers let you work on one project a quarter. The starting pair can run one, and four researchers can run two. The header always says how many your researchers can work on, what the next would take, how many are to spare and how much further they make runs go. It gives facts and never says whether that's enough, as scripted players did no better for hiring more.
- The first step gives a reading of the technique's strength to about ±1.5 points, and the second to about ±1. The last gives none.
- You can stop at any time by not continuing, and come back later. Progress is kept.
- Once rivals have a technique it's public knowledge, and each step you have left costs half as much. They never take up shared foundations.
- A finished technique goes into every model you train from then on. A run already under way doesn't gain it.
- **Update** adds every finished technique that goes into models to the one you have with the best benchmark score. Products that run on it gain at once. Its benchmark score and true capability don't change. It's refused if there's nothing to add.
- Efficient serving, efficient training and shared foundations are the exceptions. They aren't part of a model: each works for the whole company from the quarter it's finished, and Update never offers them. The first two add nothing to quality, for the player or for rivals.
- Their readings are in points like any other, and the game says what each one stands for, reading between the figures for the three strengths: a serving cost, how much further a run would go, or the share that carries over. Once one is finished the player is told the true figure, because they pay it or see what it does.
- On screen, quality uses the latest reading. A technique without one counts as solid and is marked as unknown. A reading can fall outside the possible strengths, so for quality it's held between 1 and 10.

**Efficient training makes the same compute count for more.** From the quarter it's finished, every experiment and run in every modality counts as that much bigger, for the same rent.

- It multiplies with the boost from extra researchers. Two more researchers and a solid technique make a run of 400k count as 648k.
- The reading, the score, the likely score, the chance of a spike and the evidence board all go by the bigger size. So the same compute is a bigger leap than it was.
- Evidence you already have stays where it is on the board. A run already under way gains nothing.
- Train and Experiment then say what the size counts as, and so does the axis of the evidence board.
- With the best architecture a breakthrough adds about 7 points to a run, a solid technique 4 and a dead end less than 1. That's never as much as doubling the run, which adds 9.
- Rivals gain nothing from adopting it. All it does then is halve what your remaining steps cost.
- Until it's finished, only its readings say anything about how strong it is.

Its figures are `runsFurtherWith` in `CONFIG`. In the rules, `effectiveSize` is the only place that counts it. A run keeps the size it came to when it began.

**Shared foundations carries text's techniques over to everything else.** Techniques that go into models only help text's products. Once this is finished, every image, audio and video product also gains a share of what the techniques in your best text model are worth: 80% for a breakthrough, 40% for a solid one and 5% for a dead end.

- It opens in Q1 2022, when a headline and the quarter's report say so. Until then nothing mentions it. Each of its three steps costs $2M.
- Reasoning effort stays with text, as it only works at high effort. So the most there is to share is what learning from feedback, longer context and tool use are worth.
- It goes by what those are really worth. What's shown goes by their readings, as for any product. The share itself is told once it's finished.
- It does nothing for a company that sells only text.
- Research says how many points there would be to share, and the board what each reading comes to.

Its figures are `sharedFrom`, `sharedCost` and `carriesOverWith` in `CONFIG`. In the rules, `carried` is the only place that adds it.

It was added because research ran out: scripted players had typically finished all six techniques by early 2023 ([issue 87](https://github.com/barnabyg/aiStart/issues/87)). Three players that use everything new and add video were compared over the same 2,000 games. Two of them research it once the other six are finished, which most do in 2023 or 2024:

| | Average score against never researching it | If it's a breakthrough | Solid | A dead end |
|---|---|---|---|---|
| Finishes it whatever it reads | +$2.4M ± 0.8 | +$10.2M ± 1.4 | +$1.5M ± 1.2 | −$4.4M ± 1.2 |
| Stops if its readings come to less than 3 | +$3.1M ± 0.8 | +$10.2M ± 1.4 | +$1.4M ± 1.3 | −$2.1M ± 1.2 |

Going by the readings beats always finishing it by $0.7M ± 0.3. Either way it's better than going without in only about half of games. Nobody is lost more often for it. It leaves a company that stays with text as short of research as before.

**Reasoning effort is a dial.** Each product launches at normal effort, and can be switched between normal and high whenever you like once its model has the technique. High effort gives the points above but adds 10 percentage points to that product's serving cost, whatever the cost was before. Normal effort gives and costs nothing. Before switching, you see what it would do to the product's quality, by your latest reading, and to its serving cost.

For a product level with its rival, at the normal 25% serving cost and at half effect:

- a breakthrough raises income after serving by about 8%;
- a solid technique lowers it by about 3%, and a dead end by more.

Only command line coding gets the full effect. There a solid technique raises income by about 8%, so high effort pays more often.

So the right setting depends on the game, on how far ahead the product is, and on whether you've finished efficient serving. If a newer model with the technique would suit a product better at high effort than the one it runs on, switching moves the product to it.

## Modalities

A **modality** is a kind of thing a model can make. Text is there from the start, and the other three open one at a time. A headline says so. Going into one means starting again: new experiments, new training bets and another product, paid for with the same cash and focus.

| Modality | Opens | Product | Market | Demand compared with the API | A strong model adds | Training cost compared with text |
|---|---|---|---|---|---|---|
| **Images** | Q1 2021 | Image generator | Consumer | 0.7 | 3 points to Chat and to GUI coding | Same |
| **Audio** | Q1 2022 | Voice assistant | Consumer | 0.5 | 3 points to Chat | Same |
| **Video** | Q1 2023 | Video studio | Enterprise | 1.5 | Nothing | 3 times |

- **What you learned about text doesn't carry over.** The architecture profiles are dealt again for each, so experimenting matters again. Experiment comes out of the "Less useful now" group until you sell something in every modality that has opened.
- **Rivals start again too.** The best rival in each is at 10 when it opens and gains 3 a quarter, so arriving early is cheap and arriving late isn't. By Q4 2026 it reaches 79 for images, 67 for audio and 55 for video.
- **Each product needs a model of its own kind** and an engineer.
- **A strong model lifts other products.** While it's level with the best rival of its kind or better, it adds the points in the table. An image model and an audio model both lift Chat, and the two add up. A lift stops when rivals pull ahead and comes back with a better model. What you see goes by the benchmark score, and what you sell by what the model can really do.
- **Video takes three times text's compute to get as far.** Before you commit to an experiment or a run, the game says so and says what the size counts as.
- **Selling in more than two modalities spreads the company thin.** Each one past the second takes 6 points off the quality of everything you sell, so three cost 6 and all four cost 12. Launch warns you first, and the products panel says what it's costing. It goes by what is on sale, so retiring a product can undo it. A company with only text, or with text and one other, never meets it.
- **Techniques are for text.** The exceptions are efficient serving, which cuts what serving costs for everything, and efficient training, which makes runs of every kind go further. Update only ever changes your best text model.
- The valuation, and so the final score, counts the revenue every modality brings in, but its bonus for a lead over rivals looks only at text.

Each modality's settings are in `MODALITIES` in `src/sim/config.ts`: when it opens, its rivals, its training cost, its products and what it lifts. What being spread thin costs is in `CONFIG`, as `easyModalities` and `spreadCost`.

## The training run

The run plays out within the turn, as a loss curve drawn in four parts with three pauses.

1. At each pause you see a forecast of final capability. It narrows from ±8 to ±5 to ±3.
2. You choose to **continue** or **kill**. The computers are booked up front, so killing returns only half of the unspent rent, at the price you paid, and none of the focus. A $1M run started with $1.1M leaves $475k at the first pause, $350k at the second and $225k at the third. The button shows what would come back.
3. Three runs in ten hit a **spike**, and more if they're a [big leap](#big-leaps). You then choose to:
   - **Roll back**: lose half of the run's effect.
   - **Push on**: a coin flip between no harm and losing the whole run.
4. The finished model's score is shown as a range. Its true value emerges through sales.

**The finished model is the lowest point of the curve**, as a lab would keep its best checkpoint. The curve illustrates the forecasts and never hidden state, so each pause is drawn well above where its forecast says the run will end. A run that disappoints then flattens out instead of climbing. Rolling back takes the curve back to an earlier, higher point, and what came after it is drawn faintly. Only a spike goes up. None of this touches the scores: a forecast is of the finished model, not of one you could stop and keep.

**A run that's killed or lost leaves its last forecast on the evidence board**, with that forecast's margin, so the later it ended the sharper the evidence. It counts at the size it was forecast for, after any rollback. It's drawn as an outline with a dashed ring, and called an unfinished run in the table and to a screen reader. It never counts as a model, and nothing else carries over: a later run gets no bonus, discount or extra luck. The message afterwards says what came back and what the board gained.

**After a run that comes to nothing, the game says what's open to you.** That's any run that was killed or lost, or that finished no better than the models you had. It names only what's allowed right now: the biggest run your cash and free machines would pay for, the most you could raise, an experiment, what a gig would pay and what your machines would sell for. A run or a raise that needs more focus than you have left is listed apart, as what 2 focus would allow, and anything out of reach is said to be. These are facts, in the order of what they cost. The game doesn't say which to choose, and none of them is any better for having failed. A lost or disappointing run says it on the overlay, and all of them say it above the list of actions, where it stays until you do something else.

The share returned is `killReturns` in `CONFIG`.

A new model goes straight into every live product it would be better for. That usually means one that scores higher, but a lower score can be made up by techniques. Otherwise it isn't used.

Every ± is a typical error: about two readings in three land inside it.

### Size and price

You choose how big an experiment or a run is, and see separately what that costs to rent today. So it's plain whether you're paying for a better model or a dearer market.

- **Size** is an amount of compute, measured in what a dollar rented in Q1 2017. A run of 400k would have cost $400k then.
- **The rent** is the size times today's price. The price starts at 1 and falls 2% a quarter, so it's 0.92 a year later and 0.45 by Q4 2026.
- **In [the shortage](#5-when-compute-runs-short) the price is double** what it would otherwise be, for four quarters. It goes on falling 2% a quarter underneath, so afterwards it's where it would have been anyway.
- **What you learn goes by size alone**: the reading, the score, the likely score, the chance of a spike, the evidence board and the comparison with your last run. The smallest experiment and the smallest run are sizes too.
- **What you pay goes by the rent**: what you can afford, what killing returns, and whether a run bets the company.
- **Only what you rent has a price.** Machines of your own can do [some or all of the work](#using-them-on-a-run) instead.
- Serving customers is a share of revenue, and doesn't follow the price. [Your own machines](#owning-machines) can cover it.

| Rent for a run of size | 200k | 400k | 1.6M | 6.4M | 32M |
|---|---|---|---|---|---|
| Q1 2017 | $200k | $400k | $1.6M | $6.4M | $32M |
| Q1 2020 | $157k | $314k | $1.26M | $5.02M | $25.1M |
| Q1 2020, in a shortage | $314k | $628k | $2.51M | $10.0M | $50.2M |
| Q4 2024 | $107k | $214k | $855k | $3.42M | More than you can rent |
| Q4 2026 | $91k | $182k | $728k | $2.91M | More than you can rent |

Waiting makes compute cheaper, but rivals gain 1.5 points a quarter in text. A 2% fall is worth 0.3 points to the best architecture, so it never pays to wait for the fall alone. A shortage is different. Paying double costs the best architecture 9 points for the same money, against 6 for waiting a year.

The fall is `computePriceFall` in `CONFIG`, and the shortage is `shortagePrice`, `shortageQuarters`, `shortageEarliest` and `shortageLatest`. In the rules, `computePrice` says what the price is, `rentFor` what a size would cost, `inShortage` whether there's a shortage now, and `shortageSoFar` its dates once it has begun.

### The likely score

As you choose a size, Train shows what a run like that would probably score, beside your best model of that modality and its best rival. The evidence board draws the same range at that size.

- It goes only by your own evidence for that architecture in that modality, never by the hidden profile. With none, there's no figure and Train says so.
- It draws a straight line in doublings of size. How high the line sits comes from your evidence. How steeply it climbs starts as a guess of 6 points a doubling, ±3, and gives way to what you've seen at different sizes.
- So evidence at one size gives a range that widens the further you go from it, and evidence at a second size narrows it, more so the further apart they are.
- Each reading counts by its own margin. A run, finished or not, counts for less than an experiment with the same margin, because its own luck of ±3 is in it.
- The ± covers what you don't know about the line, the luck of the run and the ±2 on its score. It never falls below about ±3.6. As everywhere else, about two results in three land inside it.
- **It leaves out spikes**, and says so. The chance of one is shown beside it.

With one experiment at 50k, a run of 400k is likely to score 18 more, ±9.9. A second experiment at 200k makes that ±4.6.

**The range is too hopeful for whichever architecture looks best in a cheap experiment.** It's right for two clean runs in three over all three architectures, but a player doesn't choose one at random. The best score at 50k is the plateau's 99% of the time, which gains 3 a doubling where the guess is 6. After an experiment at 50k and a run of 400k, twice that size looks likely to gain about 5 and gains 3, so 28% of clean second runs come out worse than the first. The range isn't corrected for this, as that would give the plateau away after one cheap experiment. Instead the game shows **the climb** that the range rests on:

- Under the likely score, Train says how many points the architecture gains each time the size doubles, with its margin, as in "Climb: 3.5 ±1.2 points each time the size doubles." Until that's been seen it says "Climb: a guess of 6.0 a doubling. Try a very different size."
- It counts as seen once the evidence outweighs the guess. Experiments at 50k and 100k just do.
- The evidence board draws a line through what's been seen of each architecture, and puts its climb beside its name so that they can be compared. The line is dotted from there to a planned run, and all the way while the climb is a guess.
- It goes by the same evidence as the likely score, so it gives away nothing hidden. The estimate is `climb` in the rules.

A player who tries all three at 30k and 120k and trains the one that climbs most has the scaler 97% of the time. One who trains the one that scores most never does.

The guess is `likelyGain` and `likelyGainMargin` in `CONFIG`. ±3 is wide enough that two runs in three land inside even with a single experiment to go by, whatever mix of profiles comes up. The estimate is `likelyScore` in the rules, so scripted players could use it, but they still use a simpler line of their own.

When a run finishes, the result compares it with the last finished run of the same modality, as in "Twice the size of your last run, 9 points better." Size here is what it came to after researchers, efficient training, training cost and any rollback, as on the evidence board. When a run came to more for its compute than the last one did, it reads "Counts as 1.4 times the size of your last run". It says so if the architecture was different.

### Big leaps

The further a run goes beyond anything you've done before, the likelier its loss is to spike. More money should mean a better model if it works, and more ways for it to go wrong. Building up in steps is the safer way to get there.

| Size of the run, compared with your biggest so far | Up to 2 times | 4 times | 8 times | 16 times or more |
|---|---|---|---|---|
| Chance of a spike | 30% | 37% | 43% | 50% |

- It rises evenly with each doubling between those.
- **Your biggest so far** is your biggest experiment or finished run in that modality, with any architecture. Runs that were killed or lost don't count.
- It never counts as less than the smallest run, 200k, would come to. So you can always start at up to 400k at the usual chance, whatever the modality and however big your team.
- Size here is what a run comes to after researchers, efficient training and training cost, as on the evidence board. A finished run that was rolled back counts at the size it was left with.
- Train shows the chance as the size moves, and how big the leap is once that raises it.
- What happens at a spike is the same however big the leap was.

The settings are `spikeChance`, `safeLeap`, `spikeChanceMost` and `wildLeap` in `CONFIG`.

### Betting the company

A run **bets the company** when it takes at least half your cash and would leave less than two quarters of runway. The button then reads "Bet the company", and Train says how long what's left would last if the run failed. Nothing else changes: there's no extra step, and you may spend everything you have. $1M from the last $1.1M leaves the starting team 0.7 quarters.

With [your own machines](#using-them-on-a-run) on the run, only the rent you pay counts, and a run that costs none never bets the company. Runway then counts this quarter without whatever that takes from what they'd have saved on serving. The upkeep of machines on their way counts from next quarter, so having just bought some can turn a run into a bet. So can a [data centre](#data-centres) that's still to be paid for.

Runway counts what's still selling, so a company whose sales cover its costs never sees this. The settings are `betShare` and `betRunway` in `CONFIG`.

## What customers need

Serving customers takes compute as well as money. **A dollar of serving cost takes one unit of compute until the end of Q1 2023, and more each quarter from then on**, by [this game's rate](#6-how-fast-usage-grows).

| A dollar of serving cost takes, in Q4 of | 2022 | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|
| At 6% a quarter | 1.00 | 1.19 | 1.50 | 1.90 | 2.40 |
| At 10% | 1.00 | 1.33 | 1.95 | 2.85 | 4.18 |
| At 14% | 1.00 | 1.48 | 2.50 | 4.23 | 7.14 |

- **The bill in money doesn't grow with it.** Serving stays a share of revenue. So a company that owns no machines gets the same results whatever its rate, until it runs into [the limit](#the-limit-on-compute).
- What's on sale, high effort and efficient serving change what customers need exactly as they change what serving costs. The one exception is [agents](#agents), whose customers take three times the compute for the same money.
- **Your own machines cover the share of the bill that they cover of the need.** If customers need 500k of compute and your machines give 250k, they pay for half of what serving costs. Until Q1 2023 that comes to a dollar for each unit, as it always did.
- From Q1 2023 the [view of compute](#screen) shows what customers needed last quarter and how that has changed. It counts only what's still on sale, at the effort it's sold at now.

The settings are `usageFrom` and `usageRates` in `CONFIG`. In the rules, `needFor` says how much compute some sales take, and `usageSeen` how much a dollar of serving last took as far as the player has seen. Each quarter's record keeps both once it has ended. Only `endQuarter` may use the real figure for the current quarter.

## The limit on compute

Until the end of 2022 there's as much compute to rent as you can pay for. **From Q1 2023 you can rent at most 8M a quarter, and 3% more each quarter.** Runs, experiments and customers all share it.

| Quarter | Q1 2023 | Q4 2023 | Q4 2024 | Q4 2025 | Q4 2026 |
|---|---|---|---|---|---|
| The most you can rent | 8.00M | 8.74M | 9.84M | 11.07M | 12.46M |

- **The pool is what you can rent, what your machines and [data centres](#data-centres) give and what [the cloud deal](#the-cloud-deal) gives.** What customers need grows faster than the limit at any of the three rates, so sooner or later a company that keeps selling runs short.
- **Runs and experiments take theirs first**, then [big customers' contracts](#big-customers-contracts), and other customers get what's left when the quarter ends. A run may take all of it. One that needs more than what's left is refused, and the reason says how much there is.
- What a run has taken is gone for the quarter, even if it's killed.
- **Whether machines work on a run or stay on customers decides which bill they save, not how much compute there is.** The one exception is a run too big to rent. That has to use as many of your machines as it takes, wherever you'd rather have them, and the choice says so.
- **Turning down reasoning effort or retiring a product frees compute in the same quarter**, because customers then need less of it.
- [The shortage](#5-when-compute-runs-short) can last into 2023. It doubles the price and leaves the limit alone.
- **A headline in Q1 2022 warns of it**, a year ahead. The rule stays in the view of compute from then on. The headline also says that customers will use more every quarter, for anyone about to buy machines. It uses no dice, so a seed keeps everything else it had, and a game is the same to the end of 2022 as it was before there was a limit.

### Turning customers away

**When a quarter ends with too little compute, every product loses the same share of its sales.** If customers need 2M and there's 1.5M, a quarter of them are turned away.

- **Cash, the board and investors go by the sales you made.** So starving customers can miss the board's target, lowers what a round is worth, and in the last quarter lowers your score.
- **Nothing else carries over.** Next quarter everyone's back.
- **The target for a new round goes by what customers wanted.** Otherwise turning them away just before raising would be a way to buy an easy target.
- **[Runway](#owning-machines) does too**, for the quarters after this one, so a quarter given up to a big run doesn't look like a company that can't pay its way. For this quarter it counts who'd be turned away.
- **Train and Experiment say what each size would do before you choose it**, by last quarter's figures: the share of customers turned away and the sales that would cost. In the same place they say if that would miss the board's target, if the board would then replace you, and in the last quarter what it takes off the company's worth. It's a forecast. Growth in demand and in usage aren't in it, as that would give the rate away.
- Buy says what sales another cluster would win back, if there'd be customers to turn away next quarter without it.
- The summary of the quarter says how many were turned away and what that cost. The end screen adds it up over the game.

The settings are `rentLimit`, `rentLimitGrowth` and `limitNotice` in `CONFIG`. The limit starts with growing usage, at `usageFrom`. In the rules, `limited` says whether there's a limit yet, `rentLimit` what it is in a quarter, and `poolLeft` how much compute is left to get. `shortfall` is what a run of some size would do to customers, `sources` how much of a run comes from the cloud deal, from your machines and from renting, and `turnedAwayInAll` the total for the end screen. A quarter's record keeps what customers wanted only if some were turned away.

## Owning machines

You can buy machines, a **cluster** at a time, to take over the work of serving customers or to work on your runs. They're expensive, cost money every quarter and age, so buying before you sell much can sink the company.

| | |
|---|---|
| Price of a cluster | $1,000k, or double during [the shortage](#5-when-compute-runs-short). Otherwise it never changes |
| Focus to buy | 1 |
| Arrives | Next quarter |
| Compute it gives | 250k in its first quarter, then 5% less each quarter |
| Upkeep | $50k a quarter from when it arrives, part of the burn |
| Sells for | 40% of the normal price in its first quarter, so $400k, then 5% less each quarter |
| Focus to sell | None |

- **When a quarter ends, machines cover what serving costs**, a dollar for each unit of compute, up to the full cost. From Q2 2023 each unit covers less, as [customers need more](#what-customers-need). What they can't cover is paid in cash as usual, and any compute left over is lost. The price of renting makes no difference to this.
- They work for products of every modality. Efficient serving and high effort change what serving costs first, and machines cover what's left.
- You can own as many as you like. Each ages from the quarter it arrived.
- Cash, the quarter's summary and runway count the upkeep and what the machines save. **Runway counts this quarter as it is**, and every quarter after it with all your machines here and serving customers, at what they give now. So any that have worked on a job or are still on their way make a difference from next quarter, both to what you pay and to what you save.
- Revenue, the board and your valuation don't change. The final score counts machines at [what they'd sell for](#selling-them).
- Buy is refused in the last quarter, as the machines would arrive after the end.
- Buy says what a cluster costs to buy and run, when it arrives, what it covers, what it would save at last quarter's sales and usage next to the machines you've already bought, from 2022 that machines will cover less as usage grows, what sales it would win back from [customers turned away](#turning-customers-away), and what cash and runway it leaves, which counts the upkeep to come: $600k lasts the starting team 3.25 quarters, not 4. If that won't last the quarter, it says so in red.

One new cluster is fully used by serving that costs $250k, which at 25% takes $1M of revenue a quarter. It then saves $200k a quarter after upkeep to begin with, and less as it ages. In 2017 nobody sells anything like that.

### What they're worth to you

Saving on serving is only part of what machines do. Once compute is limited they also serve customers you'd otherwise turn away, and that's usually worth more. So the game says so, for clusters and [data centres](#data-centres) together:

- **As each quarter ends**, how much of its sales, and of [contract](#big-customers-contracts) fees, you'd have had no compute for without them. It's in the summary's words and not in its sums, as those sales are already counted there.
- **While you own any**, what they brought in last quarter, and what they've brought in so far next to what they've cost.
- **Before you build a data centre**, what one would save and whose custom it would win back if it were here next quarter, and what the same sales will need by the time it is. That's a range, as [how fast usage grows](#6-how-fast-usage-grows) is for you to work out.
- **At the end**, what they cost, what they brought in and what the sales they kept in the last quarter added to the valuation.

**What they bring in is the cash you'd have had less of without them**, before upkeep, if you'd rented whatever they did for runs and experiments. It takes one quarter at a time, with everything else as it was. A contract they made possible counts for its fee, but not for the penalty on breaking it, as nobody would have signed what they couldn't serve. What they cost is everything paid to buy, build and run them. Selling one adds what it fetched to what they brought in. None of this changes any rule.

`machinesBrought` works it out, `machineBooks` keeps the totals, and `anotherCentreWould` and `whenBuilt` are behind what Build says.

### Using them on a run

Once your machines have arrived, Train and Experiment offer one choice: **use them, or leave them on customers**.

- **If used, their compute goes in first**, and you rent only what they can't do, at today's price. A run or an experiment no bigger than what they have costs no rent.
- **It takes only what it needs, and the rest stays on customers.** An experiment of 50k on a new cluster leaves 200k to serve with that quarter.
- **What's left can also go to another job in the same quarter.** Once it's all used, they're busy until the next, when they go back to customers.
- **What each choice would save is shown.** On the run it's the rent avoided, plus what the part that stays on customers would save. On customers it's what they'd all save. Both go by last quarter's sales.
- **The choice starts on whichever saves more**, and follows the size as it changes until you choose for yourself. Each of the two actions remembers your choice until the quarter ends. A size you couldn't pay to rent in full starts on the machines, since nothing else makes it possible.
- The slider goes as far as your cash and your machines will. Keep the machines on customers and it goes as far as your cash. From Q1 2023 it also stops at the compute that's left, and its last step is exactly the most that both allow. A size that would take all your cash is never where it starts: you have to choose it.
- A run too big to rent [uses what machines it must](#the-limit-on-compute), even if you leave them on customers.
- **Where the compute came from makes no difference to what comes out**: the reading, the score, the likely score and the chance of a spike go by size alone.
- **Killing returns half of the unspent rent**, and nothing for the machines. The compute they gave is used up until next quarter.
- Once they've worked, [runway](#owning-machines) counts the rest of this quarter with only what's left of them on customers. So a company that's profitable with all its machines still shows a short runway if it can't pay for this one quarter.
- With no machines here, there's no choice to see. If they've all been used, it says they're busy until next quarter.
- **Jobs use up one cluster at a time, oldest first.** It makes no difference to what anything costs. It only decides how many clusters the office and the training overlay show at work, and the view of your machines says how much compute that is.

Compute that customers don't need saves nothing where it is, so using it on a job always pays. The rest saves the full market price on a run, but only a dollar for each unit of compute on serving, and less than that once usage grows. So with enough customers to fill your machines, serving wins once rents are below their 2017 price, and a run wins in a shortage, when rents are always above it. A new cluster on a big run in Q1 2020 saves $196k, or $392k in a shortage. Fully used by serving it saves $250k in either.

### Selling them

Selling is a way to fund one last run, and it hurts. You can sell a cluster at any time in a quarter, even the last and even with no focus left, and the cash is yours at once. So you can sell and start a run with the money in the same quarter.

- **A cluster fetches 40% of the normal price times the share of its first compute that it still gives.** That's $400k when it arrives, $380k a quarter later and $265k after two years. The shortage doubles what a new one costs, but doesn't raise this.
- **They go one at a time, the oldest first.** You don't pick, as every cluster costs the same to run and the oldest gives the least. When their ages differ, the button says it's the oldest that goes.
- **It takes a second step, like Retire**, because there's no undoing it. The first shows the cash and the runway you'd have next to the runway now, the upkeep you'd stop paying, and what serving would cost you again.
- From that quarter the cluster needs no upkeep and serves nobody.
- **Once any of your machines have worked on a run or an experiment, none can be sold until the next quarter**, even if the job took only some of their compute. Nor can any still on their way until they arrive. The second step says so. Like everything else, selling has to wait while a run is in progress.
- **At the end, your score includes your share of what your machines would sell for**, just as it does of the cash, and the end screen says how much that came to. Any still on their way would count at what they'd fetch on arrival. The valuation that investors and the board see never counts them.

The settings are `clusterPrice`, `clusterUpkeep`, `clusterCompute`, `clusterAgeing` and `resaleShare` in `CONFIG`. In the rules, `machineCompute` says how much compute your machines give this quarter, and `savedOnServing` what they save. `freeCompute` says what they still have to give, `machinesGave` what jobs have taken, `machinesWorked` whether any have worked this quarter and `machinesBusy` whether it's all used. `clustersAtWork` counts the clusters a job used, `machinesWouldSave` says what each choice would save and `betterOnRun` which to start on. `booked` is the company as a run would leave it. `resalePrice` is what a cluster sells for, wherever that's needed, `nextToSell` the one that would go, and `machinesWorth` what they'd all fetch. Scripted players that buy them are in the [balance check](#what-owning-machines-is-worth).

## Data centres

From Q1 2023 you can build your way out of [the limit on renting](#the-limit-on-compute). A data centre takes a year to arrive, so you're betting on how much compute you'll need by then. Too small and you turn customers away. Too big and it can sink the company.

| | |
|---|---|
| Sizes | 2.5M, 5M or 10M of compute in its first quarter |
| Price | $4.5M for each 1M of compute: $11.25M, $22.5M or $45M. [The shortage](#5-when-compute-runs-short) doesn't change it |
| Paid | Half when it's ordered, half when it arrives |
| Focus to order | 2 |
| Can be ordered | From Q1 2023 to Q4 2025. Any later and it would arrive after the end |
| Arrives | Four quarters later |
| Ageing | It gives 5% less each quarter after its first, as a cluster does |
| Upkeep | $100k a quarter for each 1M it was built to give, from when it arrives, used or not |
| Sells for | 40% of its price in its first quarter, so $4.5M, $9M or $18M, then 5% less each quarter |

**The price isn't the one in the spec**, which was $3M for each 1M, and it has gone up twice. Guessing too big has to be a real mistake. [The trial](https://github.com/barnabyg/aiStart/issues/59) found that at $3M, a scripted player that ordered one of the biggest at once did as well as one that built sensibly: 1.02 times its median score. At $4M it did clearly worse, until there were [contracts](#big-customers-contracts) to fill the space with. Then it was level again, so now it's $4.5M. The figures are in [Signing contracts](#signing-contracts).

- **The second payment is taken as the quarter before it arrives comes to an end**, once that quarter's sales are in. It can't be put off, and an order can't be cancelled or sold. A company that can't cover it has run out of cash, and the usual rule closes it. The end screen then says what the payment took, or what had gone into a data centre that never arrived.
- **[Runway](#owning-machines) counts both what's still to pay and the upkeep to come**, each in its own quarter, from the moment you order. While there's something to pay, the top of the page says so.
- **An order bets the company by the same test as [a run](#betting-the-company), counting both payments**: they come to half the cash or more, and once they're made there's less than two quarters of runway. The button then says "Bet the company". It allows for what sales bring in over the year, going by last quarter's.
- **While one is still to be paid for, a run is judged the same way.** Its two quarters are counted from after the last payment. Otherwise money put by for a data centre would look like money to spare.
- **Once it's here it does all that clusters do**: it joins the pool, works on runs, and saves what serving customers costs. Jobs use up clusters first and then data centres, oldest first, which makes no difference to what anything costs.
- You can own as many as you like, each ageing from its own arrival, and clusters can still be bought.
- **Selling one works as it does for [a cluster](#selling-them)**, with the same second step, which also says if you'd have to turn customers away without it. The oldest goes first, whatever its size, as there's only room for one button.
- The final score counts them at what they'd sell for. The valuation doesn't.
- **Runs can be bigger than 32M once there's room for them.** The listed sizes go on to 100M, and the last step is always the most that your cash and what's left allow.
- Build says what it costs now and later, when it arrives, what it gives, [what it would do for you](#what-theyre-worth-to-you), and what it leaves. It says so in red if the money left wouldn't stretch to the second payment. If ordering bets the company, it says how much of the runway comes after that payment, as that's what the test counts. It joins the list of actions in Q1 2023 and goes once it's too late to order one.

**They were left out before on purpose.** The spec for training runs and compute, [issue 43](https://github.com/barnabyg/aiStart/issues/43), ruled them out along with chip brands and power supply. Back then you could rent any amount, so they would only have been a bigger cluster. Now there's a limit to escape, and a stretch of the game that needs a bigger bet.

The settings are `centreSizes`, `centrePrice`, `centreUpkeep`, `centreFrom` and `centreDelay` in `CONFIG`, with `clusterAgeing` and `resaleShare` shared with clusters. In the rules, `arrivalOf` says when one arrives, `arrivedCentres` and `comingCentres` which are here and which aren't, and `dueAtTheEnd` what falls due as this quarter ends. `machinesHere` lists everything that gives compute, in the order jobs use it up. `isBet` is the test for runs and orders alike. All but the price are still first guesses. How scripted players get on with them is in [Building and the cloud deal](#building-and-the-cloud-deal).

## The headquarters

From Q1 2024 you can build a headquarters: somewhere to spend millions once money has stopped being scarce. It's the action called **Office**, and it goes up in three stages, always in the same order.

| Stage | Price | What the office looks like once it's open |
|---|---|---|
| Lobby | $6M | Marble floor, green walls with gold along the top, and a gold statue of the cat |
| Laboratories | $9M | A building next door with something on the boil |
| Roof garden | $12M | A hedge and trees along the tops of the walls |

- **It attracts good people, so every experiment and run goes 30% further for each stage that's open.** That's added up across stages, so all three make it 90%, and multiplied by what researchers and efficient training do. Serving customers takes as much compute as before.
- A stage opens the quarter after it's paid for, and the next can't be started until then. Each costs $200k a quarter to run once it's open.
- **You can't sell it, but half its price counts in the final score**, multiplied by your share like the rest. The valuation leaves it out. If the company fails, it's worth nothing.
- None can be started in the last quarter. One started in the quarter before opens too late for another run, and the panel says so in red.
- **The panel says what the stage would do for you**: what your last run would count as if you did it again, and its likely score, with the stage and without. It goes only by your own evidence, as [the likely score](#the-likely-score) always does.
- Decoration alone would be a trap. Cash counts in full in the final score, so anything that does nothing lowers it.

The settings are `headquarters`, `headquartersFrom`, `headquartersBoost`, `headquartersUpkeep` and `headquartersKeeps` in `CONFIG`. How scripted players get on with it is in [Building a headquarters](#building-a-headquarters).

## Buying a rival

Once a game, a rival called Gosling Labs runs out of money and is for sale for two quarters. It costs $45M, all at once, and comes over when the quarter you buy it in ends. It's the biggest single bet in the late game, and unlike the headquarters it can be a bad one.

- **Its customers add anything from nothing to 60% to your sales**, with every amount as likely as any other. They buy whatever you sell, so they're worth more to a company with good products. 10% of them leave each quarter after the first.
- **They need compute like anyone else.** If there isn't enough, you turn away more customers than before. The panel says what they'd need and what that would leave, in red if it's too little.
- **It brings a 2.5M data centre that works at once.** A new one costs $11.25M and takes a year. It's yours to run, sell and count in the final score like any other, and $11.25M of the price is counted as its cost.
- **You can look at its books first**, for $1M and 1 focus. They say what its customers would add, give or take 8 points. The action is called **Audit**, and goes once it's done. The panel then says what that's worth a quarter, by last quarter's sales.
- If you don't buy it, it closes, and the news says so.
- Its people bring their own office cat, a white one.

The settings are those that start with `seller`, `booksCost` and `booksMargin` in `CONFIG`. How scripted players get on with it is in [Whether to buy the rival](#whether-to-buy-the-rival).

## Chips of your own

From Q1 2024 you can pay to have a chip designed for your own machines. It costs $20M, all at once, and is ready a year later. From then on **every cluster and data centre you own gives more compute**, and so does any you add.

| Design | Chance it works | Extra compute if it does |
|---|---|---|
| **Safe** | Certain | 60% |
| **Bold** | 50% | 150% |

- **It's worth more the more you own**, and the more customers you'd otherwise turn away. The panel says what your machines would give with it, counting any on order, as they'll all be here first. It also says what that would save or earn if it were here now, and what the same sales will need by the time it's ready. That need is a range, as for [a data centre](#data-centres), because how fast usage grows is hidden.
- **A bold design that fails leaves you with nothing.** You can pay again for either design, if there's still time for it to be ready. Once one works there's no replacing it.
- Only one is designed at a time, and the last quarter to start is Q4 2025, for the last quarter of the game.
- Forecasts count on a safe design from the day it's ready. They never count on a bold one, so nothing gives away how it will go.
- Its price goes on what your machines have cost, and what it adds goes on what they've brought in. It changes neither what they sell for nor what they cost to run, and it's worth nothing by itself at the end.
- They have the cat's paw print in the middle. It walked across the drawings.

The settings are those that start with `chip` in `CONFIG`, and `chipsWould` is behind what the panel says. How scripted players get on with it is in [Whether to design chips](#whether-to-design-chips).

## The cloud deal

From Q1 2024 a cloud giant offers compute now for a slice of the company. It's a way through for a company that can't wait, and it buys time without solving anything.

| | |
|---|---|
| Offered | Once, from Q1 2024 to Q3 2026 |
| Focus | 2 |
| Compute | 4M a quarter for six quarters, starting with the next |
| Price | 8% of the company: whatever share you had, you keep 92% of it |

- **It costs no rent, and what isn't used in a quarter is lost.** It joins [the pool](#the-limit-on-compute) like any other compute.
- **It goes in first, ahead of your own machines and of renting, on runs and on customers alike.** Your bills come to the same whichever of the first two leads. The deal does because it can't be sold or ended. So what your machines are said to save is what you'd really lose by selling them, and any that a job leaves idle can still be sold that quarter.
- On customers it covers the serving bill as [machines](#owning-machines) do: the share of the bill that it covers of the need. The quarter's summary shows what it saved on a line of its own.
- **It isn't a funding round.** It brings no money, no board and no new target, and makes no difference to when you can raise next.
- It adds nothing to the final score. You end with a smaller share of whatever the company is worth.
- **Runway counts it a quarter at a time**, and counts the full bill again once it's over.
- **The offer says how many quarters it would really last.** Signed after Q2 2025 it can't give all six before the game ends, and it says so in red. In the last quarter it's gone, as nothing would arrive in time.
- When the deal can do a whole run or experiment, there's no choice of what your machines do. They stay on customers.
- Killing a run doesn't bring the deal's compute back that quarter.
- The offer leaves the list of actions once it's taken. The view of compute then says how much it gives, how much of that is in use and when it ends, and the summary of its last quarter says that it's over.

The settings are `dealFrom`, `dealCompute`, `dealQuarters` and `dealShare` in `CONFIG`, all still first guesses. In the rules, `dealCompute` says what it gives this quarter and `dealGave` what jobs have taken. `unrented` is the one place that puts the deal and your machines in order. `savedByDeal` is what it saves on customers, `dealDates` the quarters it covers and `stakeAfterDeal` what you'd still own. The figures for a player that takes it are in [Building and the cloud deal](#building-and-the-cloud-deal).

## Big customers' contracts

From Q1 2023 a big customer offers a contract every quarter: a fee, for compute you promise it. **Break the promise and you pay for it.** They're here because the late years were too quiet. In a trial, a player that used everything else had nothing but gigs in about two quarters of every five from 2023 to 2025, and four in five of 2026.

| | |
|---|---|
| Offered | One every quarter, Q1 2023 to Q4 2026. It's gone when the quarter ends |
| Focus | 1 |
| Compute | 15–45% of what can be rented that quarter |
| Fee | $0.62M to $1.85M a quarter for each 1M of compute, in every year |
| Length | Two to four quarters, starting with the one it's signed in |
| Needs | A text model that scores at least so much, from 15 below the best rival's to 5 above. It's checked only when you sign |
| Breaking it | No fee that quarter, two quarters' fees to pay, and it's over |

- **No fee is more than a quarter of what your products could have sold last quarter**, if they'd served everyone. A bigger offer comes in smaller, at the same price, and a company that sold nothing gets none. In the trial, contracts without this cap rescued companies that were failing: they came to two thirds of ordinary play's sales, and took its median from about 6,000 to 27,000. With it, the median was under 9,000. It goes by what customers wanted, so a quarter given up to a big run doesn't shrink the next offer.
- **Promised compute comes out of [the pool](#the-limit-on-compute).** Contracts are served when the quarter ends: after runs and experiments, before any other customers, and the oldest first. The cloud deal goes in first, then your own machines, and you pay that quarter's rent for the rest.
- **One that can't be served in full is broken.** It takes no compute, which leaves it for the others and for ordinary customers. If you can't pay for breaking it you're bankrupt, by the usual rule. Nothing softens this.
- **A run may still take compute that's promised.** Train and Experiment say first whose contract it would break and what that costs, and their sizes include the biggest that keeps every promise. Selling machines says so too.
- **Fees count as sales for the board**, in what it judges, in what lets you raise again and in the target it sets for a new round. **Investors ignore them**, because none lasts a year. So do the valuation, the final score and the figure for revenue. Counting them made nearly every late offer worth signing. Sign and Raise both say so, and so does the end screen.
- The price stays the same as rent falls, so a contract pays better in 2026, when there's least else to do.
- **[Runway](#owning-machines) counts each contract until it ends**: its fee, what serving it costs and what your own compute saves on that. One you're about to break counts as what breaking it costs.
- A contract can't be ended early, but the end of the game cuts it short, and the offer says so.
- **Sign says what the contract would add to this quarter's cash or take from it**, by last quarter's figures. That's more than the fee less the rent: compute of your own that goes to a big customer no longer serves the others, whose bill can grow by more than the rent, and any you'd have to turn away take their sales with them. It says whose figures those are, and that the answer is rougher when customers would be turned away: usage and markets have moved on since. In 1,200 games of the player that uses everything new it was right to within $1k about half the time with room for everyone, though out by $500k or more one time in ten. When some would be turned away it was typically out by about $580k.
- **An offer is dealt before the game starts, from its own random stream.** So a seed keeps everything else it had, and nothing you do changes which offers come, only how the cap shrinks them. Nothing hints at those to come. Every customer is invented, none asks twice, and their names say nothing about the offer.
- The quarter's summary has the fees, what serving them costs at that quarter's rent and anything paid for a broken promise, each on its own. What your own compute saves on them is in the lines for machines and the cloud deal.

The settings are `offersFrom`, `offerSize`, `offerPrice`, `offerScore`, `offerQuarters`, `offerCap` and `breakFees` in `CONFIG`, and the customers are in `customers.ts`. In the rules, `offerNow` is this quarter's offer, `noSigning` why it can't be signed and `contracted` the company once it has been. `contractsIn` lists those running and `promised` adds up their compute. `keepPromises` is the one place that serves them, and says what they bring in and what's left for everyone else. `poolLeft` still counts what's promised, as a run can take it. `wouldBreak` says which a run of some size would break, `signingMakes` what signing does to the quarter's cash, and `boardSales` what the board counts. The figures above are from the trial. Those for the finished rules are in [Signing contracts](#signing-contracts).

## Rivals and revenue

- The **frontier** is the best rival model. It starts at 16 and rises 1.5 each quarter, reaching 62.5 by Q4 2024 and 74.5 by the end. With the best architecture, matching those takes a run that counts as 4.2M and one that counts as 10.6M. [Efficient training](#research) and extra researchers get there with less.
- Revenue depends on how your model compares with the frontier, so a product fades unless you retrain.
- The base market is $350k a quarter, growing 5% a quarter. A share is capped at 50%, and level with the frontier earns 25%.
- Serving customers costs 25% of revenue, or less once efficient serving is finished, plus 10 points for a product at high effort. Your own [machines](#owning-machines) can cover some or all of that. Cash, runway and the quarter's summary all count what's left. Runway assumes that what's still on sale will sell as it did last quarter, and leaves out anything you've retired.
- **Rivals research too.** From the quarter they adopt a technique, the best rival's quality for each product includes half of what that product could get from it. Researching early gives you a big lead that later shrinks. Never researching leaves you behind.
- What rivals gain never depends on what you have finished or how you run your products.
- The headline names the technique but never says how strong it is. On screen, a rival's quality counts the technique at your own latest reading of it, or as solid (marked "?") if you have none.
- Adoption doesn't change the frontier itself, so it doesn't affect your valuation or score directly.
- Otherwise rivals appear only as headlines when the frontier moves, apart from the one that [comes up for sale](#buying-a-rival). They don't act on their own yet. Buying that one doesn't slow the frontier.

## Funding and the board

- Investors value you on your benchmark score. The final score uses true capability.
- Valuation = $3,000k + 12 × quarterly revenue + $250k for each capability point above (frontier − 8).
- Raising early is possible but expensive in ownership. Waiting for a strong model risks running out of cash.
- You can raise **up to three rounds**, at least six quarters apart. After the first, the quarter that has just ended must also have met the board's target. When a round isn't open, Raise says what would open it.
- Every round follows the same rules: it dilutes you, sets a new target, and restores the board's confidence and its four quarters of grace.
- **The second round pays for managers.** You get a fourth focus every quarter from the one after it.
- **What [contracts](#big-customers-contracts) pay counts as sales for the board, and for nothing in the valuation.**
- Four quarters after a raise, the board expects quarterly revenue of $150k or 1.5 times its level at the raise, whichever is higher.
- Board confidence starts at 3. From then on, each quarter below target costs 1 and each quarter on target restores 1. At 0 you're ousted. That takes six quarters at least, so a round raised in the last six carries no such risk.

## Balance check

`npm run balance` plays scripted strategies against the real rules, 5,000 games each. Give it a second number to start from another seed, for a separate set of games.

- **Experiments at two sizes** is the careful player, and plays the whole game: six experiments in two quarters, an early raise, a big first run, research that follows the readings, updates, all four text products and reasoning effort. From 2023 it [weighs every run against its customers](#choosing-between-training-and-customers). It waits out a shortage before replacing a model, though not before training its first of a kind. It raises a small second round, for the managers, only while the first takeoff should at least double what it sells by the time the board looks. The rows starting "…" below it change one thing about that player, except that two also raise more, as they do better that way: $850k for the one that sells in one market, and $1.1M for the one that buys machines in 2017.
- **… and always trains** takes as much compute as it can use or pay for whenever its model is less than 3 points ahead of the best rival, at most every other quarter from 2023. **Always serves customers first** trains whenever it's less than 14 ahead, with only what customers shouldn't need. Neither trains in the last quarter, or lets the board replace it over a run. Their settings are the best of 36 each.
- **… and tests the others again if it falls behind** spends about $600k each on experiments of size 1M, usually two of them, from 2023, if all the compute there is wouldn't put its own architecture 5 points ahead. Then it goes with whichever looks best.
- **… and bets everything when money is short** puts all but $100k into a run whenever it has less than eight quarters of runway and is behind the best rival. That nearly always includes its first run.
- **… and buys machines** puts its spare focus and cash into a cluster once it should bring back at least 1.2 times its price by the end and leave $500k. It works that out from last quarter's sales, how fast markets grow, the chance of a takeoff and, from 2023, how fast usage grows, all of which a player can see. It takes that for the middle rate until it has seen enough to know. It puts them on a run when that saves more than serving would, or when it couldn't pay for a run without them. It sells one once it should bring in less than it fetches, or when it has less than two quarters of cash. It buys its first late in 2020 on average, and about five in all.
- **… and buys machines in 2017** also buys a cluster straight after its first raise, in Q3 2017, and asks for $1.1M instead of $550k to pay for it.
- **Trusts cheap experiments**, **Always picks Attention** and **Knows the answer** play the same way but choose an architecture differently. The last two never raise money, which suits them best, so they never get the fourth focus.
- **… and adds images** starts on images as soon as they open: six more experiments, a run that should put it 20 points ahead of the best image rival, an image generator, and another run each time rivals get close. **Adds audio** and **adds video** do the same with those, aiming 30 points ahead. **Adds images and video** does both, and **tries everything** does all three. From 2023 they weigh every kind of run against the others, and stop selling in a modality once being spread thin costs more than it brings in. Every other player sticks to text.
- **… and builds when it expects to run short** orders a data centre from 2023, one at a time, once its customers and a run to match the best rival would together take more compute than it could get by the end of the data centre's first year. It takes the smallest that would cover that, or the biggest it can pay for if none would, and only with the money for both payments in hand. The money for the second is put by from then on.
- **… and always builds the biggest at once** orders 10M whenever it can make the first payment. **Builds the biggest at once, but only one** stops after the first.
- **… and takes the cloud deal** signs as soon as it's offered. Every other player leaves the deal alone, and only the ones that use everything new build as well.
- **… and sells agents** launches them in the first quarter it can, unless the compute they take would earn more from everything else. It takes them off sale when that comes to more than a launch costs. Apart from the ones that use everything new, every other player leaves them alone.
- **… and uses everything new** weighs its runs, builds, sells agents and chooses between contracts. It signs one if the rest of the game should bring in more with it than without, by the same plan it weighs runs with, and never if that would mean breaking a promise. It orders a data centre, one at a time and with both payments in hand, when one should bring in more than it costs. It also tests the other architectures again if it falls behind. It leaves the cloud deal alone. The rows below it each change one thing: it **signs no contracts**, **signs every contract it can**, **builds one of the biggest at once** instead, **sells no agents**, **never tests the others again**, **never takes agents off sale** once it has launched them, **adds video** or **tries every modality**.
- **Ordinary play** is closer to someone's first few games. It experiments as carefully, but never researches, sells only what any model can run, takes no notice of a shortage and doesn't plan for the end. **… and signs contracts** takes any that Sign says would add to this quarter's cash, looks no further than that, and keeps its runs small enough to serve them.

| Strategy | Bankrupt | Ousted | Median score | Top 10% score | Found the scaler | Focus used per quarter after launch | Without gigs | Quarters after launch with no action | Or nothing but gigs |
|---|---|---|---|---|---|---|---|---|---|
| Only consults | 0% | 0% | 3,400 | 3,400 | n/a | n/a | n/a | n/a | n/a |
| All in, no reserve | 21% | 50% | 0 | 9,492 | 33% | 0.2 | 0.2 | 89% | 89% |
| Ordinary play | 0% | 32% | 6,141 | 28,428 | 73% | 0.8 | 0.4 | 47% | 77% |
|   … and sells in both markets | 0% | 22% | 24,418 | 70,494 | 73% | 0.7 | 0.4 | 51% | 75% |
|   … and signs contracts | 0% | 32% | 7,914 | 34,853 | 73% | 1.0 | 0.6 | 30% | 58% |
| Trusts cheap experiments | 0% | 1% | 36,441 | 51,580 | 0% | 3.9 | 1.0 | 0% | 40% |
| Always picks Attention | 0% | 0% | 93,859 | 259,847 | 34% | 3.0 | 0.9 | 0% | 42% |
| Experiments at two sizes | 0% | 5% | 179,652 | 214,248 | 74% | 3.7 | 1.1 | 0% | 37% |
|   … and pushes through spikes | 0% | 15% | 177,796 | 216,470 | 74% | 3.7 | 1.1 | 0% | 38% |
|   … and kills poor runs | 0% | 14% | 176,121 | 213,679 | 74% | 3.7 | 1.2 | 0% | 34% |
|   … and bets everything when money is short | 0% | 5% | 179,318 | 213,487 | 74% | 3.7 | 1.1 | 0% | 36% |
|   … and always trains | 0% | 5% | 177,328 | 212,349 | 74% | 3.7 | 1.1 | 0% | 38% |
|   … and always serves customers first | 0% | 5% | 172,822 | 212,189 | 74% | 3.7 | 1.0 | 0% | 39% |
|   … and tests the others again if it falls behind | 0% | 5% | 184,417 | 214,395 | 100% | 3.7 | 1.1 | 0% | 35% |
|   … and buys machines | 0% | 5% | 181,602 | 216,034 | 74% | 3.7 | 1.2 | 0% | 37% |
|   … and buys machines in 2017 | 0% | 5% | 155,309 | 185,745 | 74% | 3.7 | 1.3 | 0% | 34% |
|   … and sells in one market | 0% | 21% | 83,553 | 101,856 | 74% | 3.7 | 1.0 | 0% | 40% |
|   … and only retrains | 0% | 11% | 80,051 | 105,756 | 74% | 3.7 | 0.4 | 0% | 77% |
|   … and raises only once | 1% | 5% | 181,096 | 217,969 | 74% | 3.0 | 1.0 | 0% | 38% |
|   … and raises a third round | 0% | 31% | 159,504 | 208,818 | 74% | 3.7 | 1.2 | 0% | 32% |
|   … and adds images | 0% | 5% | 199,269 | 239,800 | 74% | 3.7 | 1.5 | 0% | 30% |
|   … and adds audio | 0% | 5% | 203,488 | 242,833 | 74% | 3.7 | 1.4 | 0% | 30% |
|   … and adds video | 0% | 5% | 242,058 | 290,230 | 74% | 3.7 | 1.4 | 0% | 29% |
|   … and adds images and video | 0% | 5% | 239,604 | 289,513 | 74% | 3.7 | 1.7 | 0% | 25% |
|   … and tries everything | 0% | 5% | 234,689 | 284,802 | 74% | 3.7 | 2.0 | 0% | 19% |
|   … and builds when it expects to run short | 0% | 5% | 184,862 | 213,980 | 74% | 3.7 | 1.2 | 0% | 33% |
|   … and always builds the biggest at once | 59% | 5% | 0 | 183,974 | 74% | 3.7 | 1.3 | 0% | 24% |
|   … and builds the biggest at once, but only one | 42% | 5% | 27,685 | 210,676 | 74% | 3.7 | 1.2 | 0% | 28% |
|   … and takes the cloud deal | 0% | 5% | 183,561 | 212,860 | 74% | 3.7 | 1.2 | 0% | 33% |
|   … and sells agents | 0% | 5% | 187,291 | 267,271 | 74% | 3.7 | 1.2 | 0% | 33% |
|   … and uses everything new | 0% | 5% | 268,211 | 322,976 | 100% | 3.7 | 1.6 | 0% | 9% |
|   … and uses everything new, but signs no contracts | 0% | 5% | 240,859 | 290,093 | 100% | 3.7 | 1.3 | 0% | 28% |
|   … and uses everything new, but signs every contract it can | 1% | 5% | 234,592 | 293,294 | 100% | 3.7 | 1.7 | 0% | 3% |
|   … and uses everything new, but builds one of the biggest at once | 12% | 5% | 259,468 | 332,490 | 99% | 3.7 | 1.6 | 0% | 8% |
|   … and uses everything new, but sells no agents | 0% | 5% | 220,933 | 254,593 | 100% | 3.7 | 1.5 | 0% | 7% |
|   … and uses everything new, but never tests the others again | 0% | 5% | 256,429 | 322,400 | 74% | 3.7 | 1.5 | 0% | 14% |
|   … and uses everything new, but never takes agents off sale | 0% | 5% | 274,682 | 324,848 | 100% | 3.7 | 1.6 | 0% | 10% |
|   … and uses everything new, and adds video | 0% | 5% | 309,311 | 380,737 | 100% | 3.7 | 1.9 | 0% | 8% |
|   … and uses everything new, and tries every modality | 0% | 5% | 297,569 | 370,987 | 99% | 3.7 | 2.4 | 0% | 6% |
|   … and launches everything at once | 1% | 5% | 177,427 | 213,791 | 74% | 3.7 | 1.1 | 0% | 35% |
|   … and researches learning from feedback first | 0% | 4% | 180,019 | 214,964 | 74% | 3.7 | 1.1 | 0% | 38% |
|   … and researches longer context first | 0% | 5% | 177,721 | 213,079 | 74% | 3.7 | 1.1 | 0% | 37% |
|   … and researches reasoning effort first | 0% | 4% | 176,698 | 212,004 | 74% | 3.7 | 1.1 | 0% | 38% |
|   … and researches tool use first | 0% | 5% | 179,652 | 214,248 | 74% | 3.7 | 1.1 | 0% | 37% |
|   … and researches efficient serving first | 0% | 4% | 179,804 | 215,134 | 74% | 3.7 | 1.1 | 0% | 38% |
|   … and researches efficient training first | 0% | 4% | 179,846 | 214,892 | 74% | 3.7 | 1.1 | 0% | 38% |
|   … and researches in the best set order | 0% | 4% | 179,940 | 215,156 | 74% | 3.7 | 1.1 | 0% | 38% |
| Knows the answer | 0% | 0% | 242,768 | 288,047 | 100% | 3.0 | 0.9 | 0% | 42% |

The last four columns count only quarters that begin with a product on sale. "Without gigs" leaves out consulting, which the better players do with any focus they have left. "No action" means no focus was used at all, and "Or nothing but gigs" adds the quarters in which consulting was all the player did. "n/a" means the player never launches.

The careful player, year by year:

| Year | Can afford to match the best rival | Lost | Without gigs | Nothing but gigs |
|---|---|---|---|---|
| 2017 | 100% | 0.0% | n/a | n/a |
| 2018 | 50% | 0.0% | 1.6 | 11% |
| 2019 | 87% | 3.7% | 2.5 | 1% |
| 2020 | 93% | 1.0% | 1.5 | 0% |
| 2021 | 92% | 0.1% | 1.4 | 0% |
| 2022 | 88% | 0.0% | 1.3 | 1% |
| 2023 | 84% | 0.1% | 0.8 | 46% |
| 2024 | 73% | 0.0% | 0.1 | 92% |
| 2025 | 73% | 0.0% | 0.3 | 87% |
| 2026 | 73% | 0.0% | 0.1 | 94% |

"Can afford to match the best rival" counts the games in which, at the start of some quarter that year, its spare cash would buy a run expected to match the frontier with the architecture it picked. It doesn't pick the best one every time. "Lost" is the share of games that ended that year.

### Targets

**All of these were measured again with the limit on compute and the game going on to 2026**, on two sets of 5,000 games, one of them never used for tuning. The figures are the range across them. `npm test` checks the ones marked with a star too, on 1,000 games. [Choosing between training and customers](#choosing-between-training-and-customers) has the targets that came with the limit, [Building and the cloud deal](#building-and-the-cloud-deal) those for the two ways round it, and [Signing contracts](#signing-contracts) those for contracts. [Playing on to 2026](#playing-on-to-2026) puts those together. **Nine are missed here.** None has been tuned away, and scripted players can't show whether they matter to people.

| Check | Target | Measured | |
|---|---|---|---|
| Careful player can afford a run that matches the frontier at some point in every year * | In most games | 49–50% of games in 2018, 72–100% in other years | **Missed, only just**, in 2018. It was 51–52% before a rollback cost half the run. `npm test` checks for half in the other years, and for 43% in 2018, as 1,000 games can be a few points out |
| Careful player goes bankrupt or is ousted * | 2–12% | 5.1–5.2% | Met, **with help**: this player raises less in its first round, $550k where it was $650k, and the usual chance of a spike is 30% where the spec had 25%. See [what tuning changed](#what-tuning-changed). `npm test` checks for 2–8%, as 1,000 games can be out by a point or two |
| Ordinary play goes bankrupt or is ousted * | No more than 30%, and 35% since the game went on to 2026 | 32% | Met. It was 19% when the game ended in 2024 |
| Killing poor runs compared with never killing, careful player * | Within 1.25 times | 1.02 times | Met |
| Buying machines when they look worth it compared with always renting, careful player * | Within 1.25 times | 1.01 times | Met |
| Buying machines in 2017 compared with always renting * | Lower median | 12–14% lower | Met |
| Quarters with nothing but gigs or no action in 2022, 2023 and 2024, buying machines compared with always renting * | Lower in each year | 1%, 44–45% and 91%, against 1%, 45–46% and 92% | Met, but **only just in each**: about a point. It was 9 points in 2023 before usage grew, as machines now cover less and it buys fewer. In 2025 and 2026 it's the other way round, by 1–3 points. `npm test` checks 2023 |
| Focus used per quarter after launch without gigs, careful player | At least 2 of 4 | 1.1 | **Missed** |
| Quarters after launch with nothing but gigs or no action, careful player | 5% or less | 37% | **Missed**. It's 11–12% in 2018 and 0–1% a year from 2019 to 2021, and `npm test` guards the first three together |
| The same, knowing the best architecture | 10% or less | 42% | **Missed** |
| Selling in both markets compared with one, ordinary play | Within 1.25 times | 3.9–4.0 times | **Missed** |
| Selling in both markets compared with one, careful player | Within 1.25 times | 2.1–2.2 times | **Missed** |
| Selling in one market is about as safe as in both, ordinary play | Lost within 5 points | 32% against 22–23% | **Missed** since the game went on to 2026. `npm test` skips it |
| Researching compared with only retraining * | Higher median | 2.2 times | Met |
| Best and worst first technique, of six * | Within 1.25 times | 1.02 times | Met |
| Following the readings compared with the best of all 720 set orders | Higher median | 0.2–0.8% lower | **Missed**: they are level. The best order was found before compute was limited, and wasn't looked for again |
| Launching everything at once compared with the careful player | Lower median | 1.2% lower in one set and 0.1% higher in the other | **Missed**: they are level |
| Adding images compared with staying with text, careful player * | Within 1.25 times | 1.11–1.12 times | Met |
| Trying every modality compared with the best focused player, who adds video * | Lower median | 2.5–3.0% lower | Met. It was 10–11% before compute was limited |
| Trying every modality compared with staying with text * | Higher median | 1.31–1.32 times | Met |
| Adding images and video compared with video alone * | Within 1.1 times | 1.01 times | Met |
| Going into any other modalities * | Lost in less than 20% of games | 5% | Met |
| Adding video compared with staying with text, careful player | No target was set | 1.35 times | Well above the 1.25 set for images |
| Knowing the answer compared with the careful player * | Clearly higher median | 35–37% higher | Met. It was 53% higher in the shorter game |

About the misses:

- **Real work after launch.** By about the start of 2023 every technique is finished and all four text products are on sale. After that there's only the odd training run, so most quarters from 2024 on are nothing but gigs. **The limit made that worse for everyone who goes into other modalities.** While they took no notice of their customers, they filled 2025 and 2026 with runs that turned everyone away. Now that they weigh each run, few are worth it. Nothing here fills those years: [contracts](#signing-contracts) are what does. The table shows quarters with nothing but gigs, over the first set. `npm test` guards 2018 to 2020 for the careful player, at least 1.5 focus of work a quarter, and 2021 to 2024 for the one that tries everything.

  | Careful player | 2022 | 2023 | 2024 | 2025 | 2026 | Whole game |
  |---|---|---|---|---|---|---|
  | Stays with text | 1% | 46% | 92% | 87% | 94% | 37% |
  | Buys machines | 1% | 45% | 91% | 89% | 95% | 37% |
  | Adds images | 0% | 10% | 70% | 88% | 89% | 30% |
  | Adds audio | 0% | 11% | 68% | 84% | 93% | 30% |
  | Adds video | 1% | 1% | 65% | 88% | 92% | 29% |
  | Adds images and video | 0% | 0% | 37% | 86% | 91% | 25% |
  | Tries everything | 0% | 0% | 7% | 64% | 86% | 19% |

- **Money in 2018.** The figures here are from the game that ended in 2024. Raising more in 2017 makes a company safer, and costs it a little at the end. This player raises $550k, which leaves it just short. Raising $600k would meet both this target and the one about losing: it can afford a matching run in 2018 in 57–58% of games and is lost in 2.7–2.8%, with a median 0.3–0.6% lower. Raising $500k has the same median as $550k, but is lost in 9.1–9.4% of games and can afford a matching run in only 39–40%. The player wasn't changed to make the target pass.
- **One market against both.** This check was met in ordinary play when only one market took off. Now that both do, selling in one gives up a whole takeoff. `npm test` no longer checks the target. It checks only that one market still beats playing safe in ordinary play.
- **One market is no longer about as safe as both**, and it isn't for want of compute: with no limit on renting the figures are the same. Ordinary play never researches. If it also picked a weak architecture, it's about 30 points behind by 2025, and one market no longer brings in the $150k a quarter that a board asks for at the least. Two still do. Of all the ways tried to mend it, only a minimum of about $75k would: 13% against 10%, where $100k gives 21% against 15%. That would undo [the board's half of what tuning changed](#what-tuning-changed), so it was left alone.
- **Following the readings.** Even with 32 quarters there was time to finish every technique, so the order matters less and less. The same goes for launching everything at once.

What it shows:

- Careful experimenting beats guessing and hindsight at the median, but doesn't guarantee success. Always picking Attention does have the better top end, because it saves the cost of experimenting and is right a third of the time.
- Playing safe survives and achieves little.
- Research and the products it opens are worth a lot. Which technique comes first hardly matters, and efficient training is as good a start as any.
- The second round is a matter of taste. Its managers find a use, but what they add doesn't quite repay the share of the company it costs: raising only once has a median 1–2% higher, though it's lost slightly more often.
- **A third round is a gamble.** It has a median 11–12% lower, and the board ousts 31% of those players. Someone already selling in both markets can't count on growing by half in four quarters.
- Going broad is much better than selling in one market. For the careful player one market also means being lost in 21% of games.
- **Images are worth going into, but skipping them is a respectable way to play.** They're worth 11–12% to the careful player. How far ahead it aims and how much it spends hardly matter.
- **They have to be learned.** The same player trying each architecture at images only once does no better than one that stays with text.
- **Audio is worth about the same as images**, 13–15% more than text.
- **Video is the best choice after text**, worth about 35% more, or 15% once a company uses everything new. The video studio has the most demand of any product and its rivals start late. A company that skips it can still do well, but not as well. Most of this comes from the studio's demand. When the game ended in 2024, at 1 instead of 1.5 it was worth about 24% more than text, and at 0.75 about the same as images.
- **A third modality is a matter of taste, but not for long.** Images and video together score about 1% less than video alone, and trying everything 3% less. Both have more to do up to 2024, but they get there by [swapping one modality for another](#choosing-between-training-and-customers), not by selling in three.
- Ordinary play has a median of 6,100–6,300 and is ousted in 32% of games, so the game is still winnable for a beginner. One that puts everything into its first run, with no reserve, is lost in more than half its games.
- Pushing through a spike is a gamble with a slightly lower median and many more oustings. Killing poor runs costs about 2% at the median, but it's lost in 14–15% of games against 5%: what comes back is only half of what's unspent, and there may not be enough for another try.
- **A bad run can sink even a careful company.** When the game ended in 2024, one whose first run came through without a spike was lost in 0.1–0.2% of games. One that had to roll it back was lost in 16–17%. For ordinary play the figures are 9–10% and 31–33%.
- **Betting everything is no better than being careful.** The medians are within 1% of each other, and it's lost in 5–6% of games.

What it doesn't show:

- Whether any of this is fun. Only people playing it can show that.
- The value of hiring researchers. The careful player did no better when it hired some.

**How many decisions a game takes:** the careful player makes about 139 actions in a game, 92 of them gigs. With the pauses in training runs and ending each quarter, that's about 195 choices, or 103 without the gigs. When the game ended in 2024 it was about 154, or 90. One that uses everything new makes about as many, but only 73 are gigs, so it's 122 without them. Ordinary play makes about 91, partly because more of its games end early.

**A known shortcut:** the family that does worst in an experiment of size 50k is almost always the scaler. A player who notices this from the end screen needs three cheap experiments, finds the scaler nearly every time, is hardly ever lost, and has a median of about 195,500, 9–10% above the careful player's. This was already true before Stage A. No scripted player in the table uses it.

### Playing on to 2026

The game used to end in 2024. Rivals, markets, the price of compute, usage and the limit on renting all carry on at the same rates, and **nothing about the rules changed**. A game played by the same actions is the same to the end of 2024 as it was, and `npm test` checks that. Only things that would have come after the old end are now allowed, such as raising a round or buying machines late in 2024.

**These are all the targets for the years with limited compute**, measured together once everything was in place, on two sets of 5,000 games. The second was never used to choose anything. No number in the rules had to change this time. "Only just" means that a small change could undo it. The sections below have the details.

| Check | Target | First set | Second set | |
|---|---|---|---|---|
| Always training compared with always serving customers first | Medians within 1.25 times | 1.03 times | 1.02 times | Met |
| Weighing the two compared with each of those | Higher median than both | 1.3% and 4.0% higher | 0.7% and 2.9% higher | **Only just** |
| Careful player turns customers away at some point in 2025 or 2026 | In most games, and not in every quarter | 53%, and never in every quarter | The same | **Only just** |
| Careful player goes bankrupt or is ousted | 2–12% | 5.1% | 5.2% | Met |
| Ordinary play goes bankrupt or is ousted | No more than 35% | 32% | 32% | Met |
| Building when it expects to run short compared with never building | Medians within 1.25 times | 1.03 times | 1.03 times | Met |
| Always building the biggest at once compared with that | Lower median, and lost more often | 0, and 64% against 5% | 0, and 65% against 5% | Met |
| Building one of the biggest at once compared with building sensibly, both with everything new | The same | 0.97 times, and 17% against 5% | 0.96 times, and 18% against 5% | The median **only just** |
| Taking the cloud deal compared with leaving it | Medians within 1.25 times | 1.02 times | 1.03 times | Met |
| Selling agents compared with leaving them alone, careful player | Higher median, by no more than 1.5 times | 1.04 times | 1.04 times | Met |
| The same, both with everything new | The same | 1.21 times | 1.22 times | Met |
| Trying every modality compared with the best focused player | Lower median | 3.0% lower | 2.5% lower | Met |
| The same, both with everything new | The same | 3.8% lower | 4.0% lower | Met |
| Choosing between contracts compared with signing none, and with signing every one it can | Higher median than both | 1.11 and 1.14 times | 1.11 and 1.15 times | Met |
| Offers it could sign that it turns down | At least 1 in 5 | 31% | 32% | Met |
| Ordinary play with contracts compared with without | Medians within 1.5 times | 1.29 times | 1.29 times | Met |
| Quarters with nothing but gigs or no action in 2023, 2024 and 2025, uses everything new | 20% or less in each | 9%, 9% and 14% | 9%, 9% and 15% | Met, but [not by every good player](#what-fills-the-late-years) |
| The same in 2026 | 40% or less | 38% | 39% | **Only just, and doubtful**: see [below](#what-fills-the-late-years) |
| The claims about experimenting | Still pass | Pass | Pass | Met |

**A focused player is one that sells in text and at most one other modality.** The best of them adds video, with or without everything new. The two comparisons keep apart, because contracts and agents are worth more than any modality: a player that uses everything new and stays with text beats one that tries every modality without them.

### What fills the late years

**The target for empty quarters is met by the player it was set for, and missed by most of the others that play about as well.** Both sets of games are in each range.

| Uses everything new | Median, next to the first row | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|
| Quarters with nothing but gigs | 1 | 9% | 9% | 14–15% | 38–39% |
| … if it never tests the other architectures again | 0.95–0.96 times | 12% | 21% | 29–30% | 53% |
| … if it never takes agents off sale | 1.02 times | 9% | 9% | 15–16% | 48% |
| … if it takes the cloud deal as well | 0.97–0.98 times | 9% | 4% | 8% | 47% |
| … if it builds when it expects to run short, not when it pays | 0.95 times | 6% | 12% | 23% | 44% |
| … if it adds video | 1.15 times | 0% | 8% | 20% | 30–31% |

- **2026 passes because of a habit that costs the player score.** It judges agents a quarter at a time, so it often takes them off sale around a run or for a contract, and launches them again in 45% of its games. In 2026, bringing them back is all it does in 4% of quarters. Leaving them on sale is better, by 2% at the median and by an average that's nine times what luck would explain, and then 48% of 2026 is empty. So count 2026 as missed. The player was left as it was, and both are in the report.
- **2024 and 2025 pass because it tests the other architectures again.** About one company in four has picked a weaker one by 2023. If it stays with that, most offers are out of its reach.
- **Much of what's left is one click.** This is the share of its quarters with more in them than gigs, signing a contract or bringing agents back:

  | | 2023 | 2024 | 2025 | 2026 |
  |---|---|---|---|---|
  | Something more to do | 55–59% | 57% | 26–27% | 24–25% |
  | Nothing but signing a contract | 34–35% | 34% | 56–57% | 28–29% |

  In 2023 that's mostly research and building, in 2024 building, and launching agents and hiring for them, in 2025 building and training, and in 2026 only training.

**Money still stops mattering, from about 2025.** The figures are medians: cash at the end of a quarter, and the size of a run of any kind.

| | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|
| Cash, careful player with no limit on compute | $25M | $43M | $68M | $97M |
| Cash, careful player now | $24–25M | $43–44M | $63–64M | $86–88M |
| Cash, uses everything new | $20–21M | $37–38M | $66–67M | $103–104M |
| Size of a run, careful player with no limit on compute | 18M | 27M | 32M | 32M |
| Size of a run, careful player now | 7.4M | 9.6M | 10.1M | 11.4M |
| Size of a run, uses everything new | 5.7M | 10.7M | 13.7M | 16.7–16.8M |
| Runs a year, uses everything new | 0.5 | 0.5 | 0.5 | 1.0 |

- **Compute is what's scarce now.** The player that uses everything new turns customers away in 38% of the quarters of 2025 and 54–55% of those of 2026, and no longer trains at the biggest size there is.
- **Cash isn't.** Renting everything there is costs $5–6M a quarter. It has less than that at the start of 9–10% of the quarters of 2023, under 1% of those of 2024, and almost none after. Only a data centre can use up what it has, and the last can be ordered in Q4 2025.

[Planning ahead](plan.md#late-techniques-tried-and-dropped) was tried for these years and dropped. More generous contracts would only add clicks.

### Choosing between training and customers

These are the targets for the limit on compute, on two sets of 5,000 games. **No number in the rules had to change to meet them.** What changed is how the scripted players play.

| Check | Target | Measured | |
|---|---|---|---|
| Always training compared with always serving customers first * | Medians within 1.25 times | 1.02–1.03 times: 175,800–177,300 against 172,100–172,800 | Met |
| Weighing the two compared with both of those | Higher median | 177,000–179,700: 0.7–1.3% above always training, and 2.9–4.0% above always serving | Met, **but only just**. `npm test` checks that it's above always serving, and at least level with always training |
| Careful player turns customers away in 2025 or 2026 * | In most games, and not in every quarter | In 53% of the games it finishes, and never in every quarter | Met, **but only just**. `npm test` checks for 45%, as 1,000 games can be a few points out |
| Careful player goes bankrupt or is ousted * | 2–12% | 5% | Met |
| Ordinary play goes bankrupt or is ousted * | No more than 35% | 32% | Met |
| A company with a weaker architecture has a way to do well after 2023 * | Has one, or the figures say not | A median of 170,400–172,100 if it tests the others again, and 53,600–56,800 if it doesn't | Met |

- **The careful player is the one that weighs the two.** Each quarter from 2023 it works back from the end of the game to what a model of each score would be worth, allowing for the luck of a run, spikes and whatever should replace it. It sets that against the rent and the customers turned away while it trains, and starts the run that should do most, or none. It goes by its own evidence, what's shown of rivals and markets, and usage as it has seen it. Until it has seen enough of that to know the rate, it takes the middle one.
- **The choice is real, but it hardly matters.** Playing the same games, weighing beats always training by about 1,200–1,400 on average, which is five or six times what luck would explain, and still under 1% of the score. Other ways of weighing weren't tried. The likely reason all three do about as well is that a run costs a single quarter's customers, and they all come back.
- **A weak architecture isn't the end.** Its owner is stuck 18 to 29 points behind if it stays. Two more experiments at a bigger size cost about $1.2M, nearly always find the best architecture, and bring it within 9–12% of a company that had it all along.

**Turning everyone away was what used to go wrong.** Going on to 2026 broke three checks, all of which pass again. The first figures are from before the players took any notice of their customers.

| | Before | Now |
|---|---|---|
| Trying everything: median, and lost | 17,700–25,100, 45–48% | 233,900–234,700, 5% |
| Adding images and video: median, and lost | 110,000–112,200, 35–38% | 238,500–239,600, 5% |
| Adding images: median, and lost | 157,100, 16–17% | 198,900–199,300, 5% |
| Careful player: median, and bankrupt | 163,300–164,200, just under 1% | 177,000–179,700, 0.1–0.2% |

- **They took the whole pool for nearly every run.** Of the boards that lost patience with these players from 2023 on, 98–99% did so after quarters that turned away more than half of their customers, in 1,000 games each. Now they leave a run alone if Train says it would have the board replace them.
- **They counted on sales they wouldn't make.** They kept back what the bills came to less 60% of last quarter's sales, even for a run that left nobody to sell to. All of the late bankruptcies came in the quarter of such a run. From 2023 they count on none.
- **They sold in three modalities at once, and nobody can keep up that many.** With no limit, adding images to video cost about 1%. With the limit, keeping both on sale cost about 15–20%, in 300–500 games, and still did when usage didn't grow at all: it's the runs that don't fit. So from Q1 2023 they sell in whichever set of modalities should earn most over the rest of the game, and that's hardly ever more than two. The one that tries everything sells in three in 86% of the games it finishes in Q4 2022, in none a quarter later, and in 2% at the end. **That's how a third modality passes its check: it's worth starting, but not worth keeping.**

### Building and the cloud deal

These are the targets for [data centres](#data-centres) and [the cloud deal](#the-cloud-deal), on two sets of 5,000 games, the second never used to choose anything. **All of them are met.** They were measured again when [contracts](#signing-contracts) put the price up from $4M to $4.5M. That touched only the players that build.

| Check | Target | Measured | |
|---|---|---|---|
| Building when it expects to run short compared with never building * | Medians within 1.25 times | 1.03 times: 182,700–184,900 against 177,000–179,700 | Met |
| Always building the biggest as soon as it can compared with that * | Lower median, and lost more often | A median of 0, and lost in 64–65% of games against 5% | Met |
| The same, but only once * | The same | 0.15 times in one set and 0.11 in the other, and lost in 47–49%. At $4M it was 0.88 and 0.43, and 41–43% | Met |
| Taking the cloud deal compared with leaving it * | Medians within 1.25 times | 1.02–1.03 times: 182,600–183,600 | Met |

| Building data centres | Builds | Sunk by the second payment | Quarters with one here that it's partly idle | Of its compute, unused |
|---|---|---|---|---|
| When it expects to run short | 78–79% of games | 0.0% | 23% | 7% |
| Always the biggest | 87% | 59–60% | 63–64% | 22% |
| The biggest, but only once | 87% | 42–44% | 59% | 19% |

The notes below are from 2,000 games in each set.

- **The sensible rule wasn't picked for its score.** It asks what the spec's own table does: will customers and a run that matches the best rival fit in what there is? Everything in it is on screen, or worked out from what is. It was the first one tried, and stayed when another did better. Planning for a run 5 points ahead instead gives a median 1% higher, and looking only at the quarter it arrives in gives one 4% lower. Counting customers alone builds in 17–19% of games, and does no better than never building. So all of them are within the target.
- **It nearly always builds small, and late.** Of what it orders, four in five are the 2.5M one, and about 60% of its orders come in 2024.
- **Going big at once is a bet, and a bad one.** A company that orders the biggest the moment it has $22.5M needs another $22.5M within the year, and in more than two games in five its sales don't bring that in. The ones that pull through do hardly any better for it: about 1% more at the median than building sensibly in the same games.
- **$3M is too cheap.** Building the biggest once then has 1.04–1.05 times the median of building sensibly, though it's lost in 25–28% of games. At $4M it's 0.88 times in one set and 0.26 in the other, and 42–44%. At $4.5M it's 0.12–0.15 times, and 48–49%. The median jumps about because it falls between the companies that go under and those that don't. Always building the biggest ends with a median of 0 at any of these prices, so it's the one that builds only once that tests this.
- **With contracts it's a closer thing**, as they fill the space. At the median it's 2–4% below the better of the two sensible ways of building, the one that asks what pays, but up to 2% above the one that asks what will run short. It's lost far more often than either.
- **It matters when you sign.** The player signs at once because that's the plainest way to take the deal. Waiting until customers and a run wouldn't fit in the next quarter gives a median 2–4% below never signing. That's typically in Q3 2025, too late to get all six quarters. Doing both, building sensibly and signing at once, is worth up to 2% more than doing neither, and less than building alone.
- **Building is worth more to a company that needs more compute, but doesn't run away with it.** It adds 14–16% to the median of a player that sells agents, 14% to one that uses everything else that's new, and 6% to one that adds video. The deal adds 2–4% to the first and takes 1–2% from the last.
- **Neither fills the late years by itself.** That's what contracts are for. Quarters after launch with nothing but gigs go from 37% to 33% for a player that does either.

### Building a headquarters

**It's a close call, which is what it's for.** Both players use everything new and add video, over the same 1,000 games. One also builds each stage as soon as that would leave it $5M once any data centre is paid for.

| | Without | With a headquarters |
|---|---|---|
| Median score | $311M | $315M |
| Average score | $297M | $295M, give or take 1 |
| Lost | 4% | 4% |
| Median cash at the start of Q4 2025, once it has acted | $78M | $60M |
| Median cash at the end | $133M | $114M |

- It's built in 96% of games, usually all of it between Q1 and Q3 2024. The score is better with it in 46% of those, and typically 1% lower. Building with the last dollar does about as well.
- **What it's worth depends on how much training is left to do**, which is the player's to judge.
- Before these settings it was a waste of money. Making runs go 20% further a stage and keeping none of its price, it cost 4–9% of the score, depending on when it was built. Those trials were over 200 games each.
- **It doesn't use up the late money by itself.** $114M is still a lot to end on.

### Whether to buy the rival

**Without its books it's a coin toss, and with them it's a good bet.** All three players use everything new and add video, over the same 750 games. One buys the rival as soon as it can pay. The other looks at the books, and buys if they say 30% or more.

| | Never buys | Buys blind | Looks first |
|---|---|---|---|
| Median score | $315M | $312M | $316M |
| Average score | $298M | $300M | $304M |
| Average gain | – | $1.5M, give or take 1.3 | $5.2M, give or take 1.0 |
| Buys it in | – | 69% of games | 33% |
| Better for having bought it | – | 50% | 62% |
| Lost | 5% | 5% | 5% |
| Median cash at the end | $137M | $120M | $127M |

- **A wrong call costs real money.** For the player that buys blind, by what the customers turned out to add:

  | Customers add | 0–10% | 10–20% | 20–30% | 30–40% | 40–50% | 50–60% |
  |---|---|---|---|---|---|---|
  | Typical change in score | −6.3% | −2.3% | +1.1% | +0.4% | +9.4% | +11.3% |
  | Better for it | 15% | 38% | 55% | 53% | 69% | 72% |

- Where to draw the line matters little. Buying at anything from about 20% to 35% by the books does about as well.
- **It's still worth it alongside a headquarters**: an average of $5.2M more, give or take 0.9, than the headquarters alone. That player can afford it less often, and buys in 21% of games.
- It was first tried at $40M with customers adding up to 40%. How many there were then hardly mattered: buying was typically 4% worse at one end of the range and 2% better at the other.

### Whether to design chips

**Paying at once is little better than a coin toss, and it pays to wait until you own enough.** All six players use everything new and add video, over the same 750 games. Those that wait work out what a design should bring in by the end of the game, and pay once that's more than its price.

| | Never | Safe at once | Safe when it should pay | Bold at once | Bold when it should pay | Whichever should pay |
|---|---|---|---|---|---|---|
| Median score | $317M | $317M | $320M | $320M | $324M | $322M |
| Average score | $293M | $298M | $296M | $300M | $299M | $298M |
| Average gain | – | $4.4M ± 1.2 | $2.6M ± 0.8 | $6.5M ± 1.9 | $5.7M ± 1.2 | $5.0M ± 1.1 |
| Pays for a design in | – | 94% of games | 38% | 94% | 40% | 43% |
| Typical change when it does | – | +0.5% | +3.0% | +1.6% | +0.7% | +1.5% |
| Better for having done so | – | 53% | 63% | 54% | 51% | 54% |
| Lost | 6% | 6% | 6% | 6% | 6% | 6% |
| Median cash at the end | $134M | $126M | $132M | $126M | $133M | $133M |

- **The bold design earns more on average and is felt more.** For the player that waits for it, one that works typically adds 18% to the score and one that fails takes off 6%.
- **Safe suits a company that already owns a lot.** With 10M or more of data centres built or ordered, it typically adds 4.8% against 1.0% for the bold one. With 5M to 7.5M there's little between them, at 1.3% and 0.7%.
- **It's still worth it on top of a headquarters and the rival**: an average of $4.1M more, give or take 0.9.
- **It doesn't use up the late money.** Chips that work earn their price back, so there's about as much left at the end.
- Dearer and stronger chips were tried first, at $30M and $40M, and a careful player hardly ever paid for them. At $20M with 40% and 100% more compute, paying at once lost money. Those trials were over 200 games each.

### Selling agents

Measured with the player that sells them, against the careful player it's based on, on two sets of 5,000 games. When it launches and drops them is from 2,000 of each.

| Check | Target | Measured | |
|---|---|---|---|
| Selling agents compared with leaving them alone, careful player | Higher median, by no more than 1.5 times | 1.04 times: 184,500–187,300 against 177,000–179,700 | Met |
| Lost | No target was set | 5.1–5.2%, the same as without them | |
| Launches them as soon as it can * | In nearly every game that lasts until then | In every one of the 81% of games in which it could, and within a quarter in 86–87% of those. The rest wait until agents should earn more than their compute would elsewhere. Nearly two in three launch in Q1 2024 | Met. `npm test` checks 50 games |

- **They fill the pool.** The player turns customers away in 24% of the quarters of 2025 and 39% of those of 2026. Without agents it's 12–13% and 9%.
- **It matters when to stop, unless there's more compute to be had.** The careful player's median is about 2% lower if it never takes them off sale, though still above never selling them. For a player that uses everything new it's [2% higher](#what-fills-the-late-years).
- **They do get switched off and on.** Of the games in which it sells them, the careful player takes them off sale in one in five and brings them back in 12%. The player that uses everything new does it far more, as it has more to fit in: off in 47–48% of all its games and back in 45%, two times in three within two quarters. That's cheap, at $60k and 1 focus, but it isn't a trick worth learning, as leaving them on sale scores more. Nor is dropping them for good: that's 10% worse.

### Signing contracts

These are the targets for [big customers' contracts](#big-customers-contracts), on two sets of 5,000 games, the second never used to choose anything. Except in ordinary play, everyone here starts from the player that uses everything new. **All of them are met, two of them only just, and the one for 2026 [only because of a habit that costs the player score](#what-fills-the-late-years). One number in the rules had to change**: data centres went from $4M to $4.5M for each 1M.

| Check | Target | Measured | |
|---|---|---|---|
| Choosing between contracts compared with signing none * | Higher median | 1.11 times: 267,500–268,200 against 240,900–241,400 | Met |
| The same, compared with signing every one it can * | Higher median | 1.14–1.15 times: against 233,100–234,600 | Met |
| Offers it could sign that it turns down * | At least 1 in 5 | 31–32%: 22–24% a year up to 2025, and 59–60% in 2026 | Met |
| Ordinary play with contracts compared with without * | Medians within 1.5 times | 1.29 times: 7,900–8,100 against 6,100–6,300. Lost in 32% either way | Met |
| Building one of the biggest data centres at once compared with building sensibly * | Lower median, and lost more often | 0.96–0.97 times, and lost in 17–18% of games against 5% | Met, but the median **only just** |
| Selling agents compared with leaving them alone * | Higher median | 1.21–1.22 times | Met |
| Quarters with nothing but gigs or no action in 2023, 2024 and 2025 * | 20% or less in each | 8–9%, 9% and 14–15% | Met |
| The same in 2026 * | 40% or less | 38–39%, or 48% if it never takes agents off sale | Met, but **only just, and doubtful** |

| Uses everything new | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|
| Nothing but gigs | 8–9% | 9% | 14–15% | 38–39% |
| The same, signing no contracts | 43–44% | 44% | 69% | 85% |
| Nothing but signing a contract, gigs aside | 34–35% | 34% | 56–57% | 28–29% |
| Of its sales, from contracts | 27% | 32% | 37% | 29–30% |

- **Contracts fill the late years, but often with a single click.** In more than half of the quarters of 2025, signing is all there is to do. The choice is real, as signing everything or nothing costs 10–13% of the score. It still isn't a busy quarter.
- **They bring in 32% of its sales from 2023 on**, 35% in ordinary play, and 40% for a player that signs them all.
- **A promise is only broken by someone who isn't looking.** The player that chooses never breaks one. Letting it break one whenever a run should be worth more has it do so in 7% of games, and makes no difference to its median, on 2,000 games in each set. The player that signs everything breaks 1.5% of its contracts, in 20–21% of its games. That typically costs 8% of the cash it had, and 1–2% of those games are lost within a year. So a broken promise stings, but hardly ever ends a company.
- **They don't rescue anyone.** Ordinary play is lost about as often with them, and one that sells in both markets has 1.34–1.35 times its median, on 2,000 games. So the cap on fees stayed where it was.
- **Why data centres cost more now.** At $4M, all of these targets were met by the player that uses everything new. But the careful player with contracts, which neither sells agents nor tests architectures again, could build one of the biggest at once and score the same as building sensibly: 221,000 against 221,300, and 220,500 against 219,900. At $4.5M it's 212,500 against 217,300, and 207,000 against 216,200, and it's lost in 33–34% of games against 5%. That costs the player that uses everything new 2–3% of its median, and 3–4 points of its margin in 2026.
- **What else was tried on data centres**, on 1,500 games. $5M leaves nothing but gigs in 42% of 2026, over the limit. A bigger biggest size, of 12.5M or 15M, punishes the careful player's mistake more, but at 15M one of them is level with building sensibly for the player that uses everything new. At 20M it's a clear mistake for both, but it's a different choice from the one the spec describes, and leaves 2026 at 40%.
- **Why it tests other architectures again.** Without that its median is 4–5% lower and its average 17–18% lower. Most offers are out of reach for a company that's stuck with a weak architecture. So it has nothing but gigs in 21% of the quarters of 2024, 29–30% of those of 2025 and 53% of those of 2026. The targets for those years are met by a company that keeps its model good, not by every company.
- **Why it leaves the cloud deal.** Signing that as well lowers its median by 2–3% and leaves 47% of the quarters of 2026 with nothing but gigs. The deal is for a company that can't build, and this one can.

**The earlier targets still pass with contracts signed**, for the careful player with contracts and one change at a time, on both sets of games. None of these players is in the table, as they were only made for this.

| Check | Target | Measured |
|---|---|---|
| Always training compared with always serving customers first | Medians within 1.25 times | 1.02 times |
| Weighing the two compared with both | Higher median | 3% above always training, and 5% above always serving |
| Building sensibly compared with never building | Medians within 1.25 times | 1.08–1.09 times |
| Building one of the biggest at once compared with that | Lower median, and lost more often | 0.96–0.98 times, and 33–34% against 5% |
| Taking the cloud deal compared with leaving it | Medians within 1.25 times | 1.02 times |
| Selling agents compared with leaving them alone | Higher median, by no more than 1.5 times | 1.04–1.05 times |

### The last $1M

This tries the moment the game aims for: $1.1M in the bank, no model yet, a board that has already put money in, and $1M on one last run. The bold player above was kept from training until then and given exactly $1.1M, 3,000 games at a time on three sets. "Saved" means still going at the end of 2024, which is when the game ended then. `npm test` checks that in Q1 2019 the bet saves some companies, and waiting none.

| When | Never training | $1M, rolling back a spike | $1M, pushing on | $500k instead |
|---|---|---|---|---|
| Q2 2018 | 0% | 93–94% | 78–79% | 97% |
| Q4 2018 | 0% | 88–89% | 77–78% | 68–69% |
| Q1 2019 | 0% | 56–58% | 61–62% | 61–64% |
| Q2 2018, having hired two people | 0% | 0% | 0% | 98% |

- **For the starting team it's a good bet in 2018 and a real gamble by 2019.** Even a rolled-back run beats the rivals of the time, but the later it comes, the less often it sells enough to meet the board's target. From 2019 pushing on through a spike saves slightly more companies than rolling back, because half a run is no longer enough. Half the bet is safer in early 2018, much worse late that year, and about as good in 2019.
- **Anyone who has hired can't make it.** The $100k left and one gig don't cover a bigger payroll for a single quarter, however good the model. Half the bet nearly always works.
- **It rarely saves a company that already sells something weak.** Ordinary play, given $1.1M once it misses the board's target, lasts in 38–43% of games after betting $1M in 2019 and rolling back any spike, and 26–28% if it never trains again. In late 2020 the two are level, at 28–30% and 26–31%, because by then $1M catches the best rival only about four times in ten.

### What owning machines is worth

Two players buy machines: one when they look worth it, and one that also buys in 2017. What else was tried here is from before efficient training and before usage grew.

- **Buying at a sensible time is a matter of taste.** It adds about 1% to the careful player's median. It added 1–2% before usage grew, to that and to the median of one that adds video. It's lost exactly as often, because it buys only once it's out of danger. How it judges matters little: asking for anything from 1.05 to 1.5 times the price back, and keeping anything from nothing to $4M, all came within 1%.
- **Buying too many is a mistake.** One that buys a cluster whenever it has the cash, and sells each once it stops paying, has a median 15% below renting.
- **Buying in 2017 costs 12–14%, even played as well as we could find.** It has to sell nearly twice as much of the company before it has a model, and the machines have hardly any customers to serve. Its best plan is to sell them the quarter they arrive. Keeping them for its first run and later customers takes a $1.5M raise, and a median about 18% below renting.
- **Machines nearly always serve customers.** The sensible owner puts them on a run less than once a game. It waits out the shortage before training, as the renter does, so it never uses them when they'd save most.
- **Keeping spare machines on customers changed none of these figures.** Before that rule, any job kept them all busy. These players only train on their machines, never experiment on them, and none of those runs was small enough to leave any spare.
- **Selling is a way out, not a plan.** The sensible owner hardly ever does it. Selling everything to fund the last run of the game made its median slightly worse.

### What efficient training changed

Efficient training was added at its first guesses, and nothing else needed to change. Both columns are from the same four sets of 5,000 games, three of them never used for tuning, and are as they were then.

| | Five techniques | Six |
|---|---|---|
| Careful player, median | 133,800–134,700 | 137,700–138,500 |
| Careful player, lost | 2.4–2.7% | 2.7–2.9% |
| Ordinary play, median | 9,900–10,600 | 9,900–10,700 |
| Ordinary play, lost | 23–25% | 23–25% |
| Buys machines, median | 136,300–137,000 | 139,400–140,400 |
| Always picks Attention, median | 90,900–92,000 | 101,000–103,300 |
| Raises a third round, ousted | 24–25% | 27–28% |
| Knows the answer, median | 174,600–174,900 | 179,300–179,500 |

- **It's worth about 3% to a player that researches everything**, and nothing to one that never does. Deciding by the readings, the careful player starts with tool use, as before.
- **It doesn't make the game safer.** Whether a careful company survives rests mostly on its first run, and that comes before any technique is finished. The careful player is lost slightly more often than before, by 0.2–0.4 points.
- **The best set order started with it**, then tool use, efficient serving, feedback, longer context and reasoning effort. Now that a rollback costs half the run, several orders are up to 0.2% better, too little to tell apart.
- **There's more to do.** The careful player has nothing but gigs in 20% of its quarters after launch, down from 29–30%.

### What cheaper compute changed

Compute that gets 2% cheaper a quarter was added without retuning anything else. These figures are as they were then. The same size costs 22% less by Q1 2020 and 47% less by Q4 2024.

| | Price fixed at 1 | Falling 2% a quarter |
|---|---|---|
| Careful player, median | 116,552 | 135,400 |
| Careful player, lost | 2.4–2.8% | 1.4–1.7% |
| Ordinary play, median | 6,720 | 14,292 |
| Ordinary play, lost | 18–20% | 15–16% |
| Knows the answer, median | 155,845 | 175,229 |

- **Everyone scores more, and beginners gain most.** Ordinary play's median doubles, because later runs that used to fall short of the best rival now reach it.
- **It made the game a little too safe.** The careful player failed less often than the 2% aimed for, until the board's target went up.
- **Going broad costs less.** Trying everything is 9% behind video alone, where it was 15–16%.

### What the shortage changed

The shortage was added without retuning anything else either. These figures are also as they were then.

| | Without a shortage | With one |
|---|---|---|
| Careful player, median | 135,400 | 134,639 |
| Careful player, lost | 1.4–1.7% | 1.5–1.7% |
| Ordinary play, median | 14,292 | 10,754 |
| Ordinary play, lost | 15–16% | 16–17% |
| Knows the answer, median | 175,229 | 174,679 |

- **It hardly touches a player who waits it out.** If the careful player trains whatever the price, its median is about 133,300 instead, 1% lower. A player that waits only while it still leads the best rival does less well than one that always waits.
- **It hurts beginners most.** Ordinary play takes no notice of the price and loses a quarter of its median. If it waited too, its median would be about 40% higher. Just before a rollback cost half the run, that was 13,900–14,400 against 9,900–10,100.
- **So waiting it out was the better answer for every scripted player tried**, once it had a model. That's by 1% for careful ones and about 40% for ordinary play.

### What tuning changed

Last of all, to put more of the harm into bad runs and less into the board:

| Setting | Was | Now | Why |
|---|---|---|---|
| What a rollback keeps of the run's effect (`rollbackKeeps`) | 60% | 50% | A bad run should really hurt. The maintainer decided this on 28 December 2026 |
| The least revenue the board expects after a raise (`boardMinTarget`) | $180k | $150k | Both together were too much. Before efficient training, keeping 50% at $180k had the careful player lost in 7.0–7.2% of games and ordinary play in 29%, right at its limit of 30% |

| | $180k, keeps 60% | $150k, keeps 50% |
|---|---|---|
| Careful player, lost | 2.7–2.9% | 4.8–5.1% |
| Careful player, lost after rolling back its first run | 9% | 16–17% |
| Careful player, median | 137,700–138,500 | 134,800–135,700 |
| Careful player, can afford a matching run in 2018 | 51–52% | 49–50% |
| … and kills poor runs, lost | 6.5–6.8% | 11.0–11.4% |
| Ordinary play, lost | 23–25% | 19% |
| Ordinary play, lost when its first run had no spike | 16% | 9–10% |
| Ordinary play, median | 9,900–10,700 | 8,700–9,100 |
| All in, no reserve, lost | 76% | 52–54% |
| Knows the answer, median | 179,300–179,500 | 177,000–177,500 |

- **A bad first run now costs a careful company nearly twice as many games**, and a good one is as safe as ever.
- **Beginners are lost less often but score 12–15% less.** The board's lower target spares the ones whose runs went well.
- **Two things got worse.** The careful player just misses being able to afford a matching run in most games in 2018. And putting everything into the first run is punished less, because the board asks for less.

Once compute was finished, the board's target had gone up. That's now undone, but it's why the two were weighed together:

| Setting | Was | Then | Why |
|---|---|---|---|
| The least revenue the board expects after a raise (`boardMinTarget`) | $150k | $180k | Cheaper compute had made the careful player too safe. This catches a company whose first run went badly, and hardly touches one whose run went well |

| | $150k | $180k |
|---|---|---|
| Careful player, lost | 1.5–1.7% | 2.4–3.1% |
| Careful player, median | 134,639 | 134,567 |
| Ordinary play, lost | 16–17% | 23–25% |
| Ordinary play, median | 10,754 | 10,560 |
| Knows the answer, median | 174,679 | 174,679 |

Nothing about owning machines needed to change: it met its targets at the first guesses. What else was tried, two or three sets of 5,000 games each:

- **The board's target at other levels.** At $170k the careful player is lost in 1.9–2.4%, either side of the 2% aimed for. At $190k ordinary play is lost in 28–29%, and at $200k in 33%, over the limit of 30%.
- **More spikes.** At 40% instead of 30% the careful player is lost in 2.2–2.3%, but its median falls by 1% and it can afford a matching run in 2018 in only 47–48% of games.
- **Compute that gets cheaper more slowly.** At 1% a quarter the careful player is lost in 2.0–2.2%, but its median falls by 6%.
- **Having the careful player raise $500k.** At the old target it was lost in 3.2–4.2% with a slightly better median. But that changes the player and not the game, and it could then afford a matching run in 2018 in only 40–41% of games.

For training runs that matter:

| Setting | Was | Now | Why |
|---|---|---|---|
| Chance of a spike up to twice the biggest size so far (`spikeChance`) | 25% | 30% | The careful player's first run, about $390k, is within that size, so no other chance touches it. At 25% it was lost in 1.9–2.4% of games, either side of the 2% aimed for |
| What the careful player raises first | $650k | $550k | Its best setting, not a rule. It has the best median of $525k to $650k over four sets of 5,000 games, by about 1.3% over $650k, though the average score is about 1% lower. This did most of the work: at $650k it's lost in about 0.5% |

These figures are from before the price of compute moved. What was tried and left alone:

- **The rest of the rise in spikes.** The most a big leap can reach, and how soon, hardly affect the careful player. Raising them made ordinary play worse for nothing.
- **What killing returns.** From none to all of what's unspent, the player that kills poor runs was lost in about 2% of games and its median moved by less than 1%. That was measured before the two changes above.

For playing on to 2026, only the length of the game changed, from 32 quarters to 40. Data centres were made dearer [before they were built](#data-centres), and nothing about the cloud deal has changed since.

For big customers' contracts:

| Setting | Was | Now | Why |
|---|---|---|---|
| What a data centre costs for each unit of compute (`centrePrice`) | $4 | $4.50 | Contracts gave a company that built too big something to fill it with. Building one of the biggest at once was level with building sensibly for a careful player that signs contracts, at 1.00 times in both sets of games. Now it's 0.96–0.98 times. See [Signing contracts](#signing-contracts) |

Nothing about the contracts themselves had to change, and nothing at all when [everything was measured together](#playing-on-to-2026).

For the modalities:

| Setting | Was | Now | Why |
|---|---|---|---|
| Quality lost for each modality sold past the second (`spreadCost`) | No such rule | 6 points | Without it, trying everything scored about 182,000 against 160,000 for the best focused player. At 5 it already falls below, whatever the players' own settings; 6 leaves some margin |

The demand, opening dates, rivals and training costs of audio and video are as first planned.

For the longer game:

| Setting | Was | Now | Why |
|---|---|---|---|
| Length of the game | 16 quarters | 32 quarters | The longer game itself |
| Second takeoff | None | Q1 2022 to Q4 2023 | The longer game itself |
| Growth of the frontier | 2 a quarter | 1.5 a quarter | At 2 it reached 78 by Q4 2024, which took a run of about $14M to match while a product level with its rival earned about $1.2M a quarter. Ordinary play was ousted in more than half its games. At 1.5 matching it takes about $4.2M |
| Revenue the board expects after a raise (`boardGrowth`) | 2 times | 1.5 times | A company selling in both markets can hardly ever double in four quarters, whenever it raises. A third round got 53% of those players ousted, with a median of 0. The cost is that the careful player now fails a little less, down from about 0.6% of games |
| Largest training run on the slider | 6.4M | 32M | Later runs need it, and a rich player should have something to spend on at the end |

Market growth, the size of a takeoff and training costs didn't need to change.

For Stage A:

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

- Rolling back a spike originally cost 30% of the run's effect, which gave it the better median as well as the lower risk, so it went to 40%. It's now [half](#what-tuning-changed).
- An earlier version gave the plateau family a sudden hard ceiling. Experiments then found the scaler only 41% of the time, so good play went unrewarded. A visibly shallower slope fixed it.

## Screen

One page, no scrolling between decisions:

- **Top:** quarter, cash, quarters of runway, ownership, board confidence. Restart is at the end of the row. It asks first, then deals a new game and opens it with the same letter and garage scene as the first.
- **Left, above:** a live view of the company. The team, racks, board members and lights follow the game, and people remark on what just happened. Machines of your own are low cabinets in the company's orange, in front of the tall dark racks you rent, with the cat asleep on the first of them. Only compute you really rented counts towards the racks. It shows what you own now: one cabinet for each cluster up to six, with amber lights once it has worked on a job this quarter, and tape on the floor for any on their way. [Data centres](#data-centres) stand in the distance above the server room, each on the field it came with. One is a taped-off patch of grass when you order it, goes up a quarter at a time beside a crane, and is orange with its windows lit once it arrives. There's room for six, those that have arrived first, and one that's sold is gone. [A headquarters](#the-headquarters) changes the office itself, a stage at a time, with a stepladder in it while the builders are in. Once [the rival you bought](#buying-a-rival) has moved in, its white cat sits on a yellow box among the desks. Once [chips of your own](#chips-of-your-own) work, there's a gold one with a paw print on the lid of every cabinet and the roof of every data centre. The description for screen readers says how many are lit and how many are going up. Like the cut-scenes, it shows only what the player already knows.
- **Left, between them:** until 2023, your machines, once you've bought some. Until then it takes no room. **There's a small picture for everything you own**, in the company's orange as in the office: a cabinet for each cluster, up to six, and a hall for each data centre, wider the bigger it is. A dotted outline stands for a cluster on its way, and a data centre going up fills its outline a quarter at a time under a crane. Chips of your own have a picture too, with how much more they make everything give, or when they're due. Beside each is the compute it gives, or when it arrives and what's to pay then. With three or more, the pictures stand for the words "cluster" and "data centre", which are still there by pointing and for a screen reader. Then come how much of their compute jobs have taken, [what they brought in](#what-theyre-worth-to-you), what they cost to run, and a button to [sell one](#selling-them) that says what it would fetch.
  - **From Q1 2022 it becomes the view of compute**, which everyone sees. For a year it gives the rule for [the limit](#the-limit-on-compute). From Q1 2023 it has three figures, and a fourth only while [a contract](#big-customers-contracts) is running: the pool, what's promised and until when, with who it's promised to by hovering over it or tabbing to it, what customers needed last quarter with how that compares with the quarter before, and what that leaves, or the share of customers being turned away. They change as you train, retire or turn down effort.
  - **Under those a bar shows the whole pool**: orange for what's your own, blue for the cloud deal and grey for what can be rented. A mark shows how far customers and promises reach into it, and what they need beyond it is striped red. So you can see at a glance how much of your business rests on your own machines. The figures behind it are there by pointing or tabbing to it.
  - Then come the rules for how the limit and usage grow and [the cloud deal](#the-cloud-deal) while it lasts. To make room, a company with a deal, a data centre or a contract sees the rules for growth, with the three usage rates, by hovering over or tabbing to "How needs grow".
  - The office gives up some height for all of it, its type is narrower, and the lines on the board of techniques are closer together. All seven techniques still fit at 1280×720 with a contract, a data centre here and another going up. A company with clusters, a deal, a contract and three data centres at once has to scroll that board.
- **Left, below:** the evidence board, with two views. One plots every experiment and run, finished or not, by size and capability for each family, with a line through those that show how steeply a family [climbs](#the-likely-score) and the climb beside its name. It shows one modality at a time, and once images open there's a button for each. The axis is size, or what each size counts as for video and once efficient training is finished or a headquarters is open. The details under the comparison with rivals on the right follow the same choice. The other shows each technique's progress, the products it helps, its readings and whether rivals have it. A finished technique says so in place of its progress. Opening an action turns the board to the view that bears on it. On short screens Research leaves it to that view to say how strengths are dealt.
- **Centre:** available actions and remaining focus. Ending the quarter with focus left asks first, as it doesn't carry over, and says what a gig would pay. What just happened is told above them. It stays put while the action it came from is open, and otherwise scrolls with the list, so a long account of a quarter never pushes an open action's button out of view. Experiment and Train ask which modality first, once there's more than one. Experiment says that how much an architecture improves with size matters more than any one score and, once images open, that each modality needs its own experiments. Experiment leaves that out once you have machines, to make room for the choice of [what they do](#using-them-on-a-run), which sits under the slider in both. Both have a slider for the [size](#size-and-price), which goes up to the biggest listed size you can pay for today, or from 2023 to all the compute that's left, and show the rent and how today's price compares with Q1 2017's. Under that is which way the price is going, with what's known of [the shortage](#5-when-compute-runs-short): that it's coming and between which dates, then when it ends, then when it ended. From 2023 the line after that says how many [customers the size would turn away](#turning-customers-away), and whose [contract](#big-customers-contracts) it would break, in red if it's any. Train also shows the [likely score](#the-likely-score), the climb it rests on and the chance of a spike as the size moves. Launch lists every product you aren't selling, with what each locked one is missing. Actions past their use fold into a "Less useful now" group at the bottom: Experiment once you sell something in every modality that has opened, Raise after the third round, Scout once it has nothing left to say, Research once every technique is finished, Update once your best model has all it can use too. Experiment can still be used from there.
- **Right:** your model against the frontier, the products on sale and headlines. Once images open, the comparison has a row for every modality that has opened, with your best model's score and the best rival's, so it's plain that training one kind of model doesn't replace another. The panel also says what serving customers costs. Each product shows its revenue last quarter, its quality against the best rival's (from benchmark scores and technique readings, never the hidden truth), a way to retire it and, once you've finished the technique, its reasoning effort. There's room for all eight products at 1280×720. At four on sale, or three once images open, the list and the revenue chart are drawn closer together, and the note about takeoffs goes once both have happened. From five, each product gets a single line under its market, with how far ahead or behind it is and what it earned, and clicking one opens it in full. The note about takeoffs always goes then, as it's also beside Launch, and the chart makes way while a product is open. So does the note about spare engineers and serving costs while you're setting its effort. Agents join the list, here and under Launch, once anyone can sell them. What contracts paid is next to last quarter's revenue, and stands on top of it in the chart in a paler green, as the board counts both.
- **Overlay:** the training run. Beside the curve are the machines doing it, drawn as in the office: tall dark racks for what's rented, orange cabinets for as many of your own clusters as it uses, or both. A data centre fills all six places for cabinets by itself.
- **The end:** opens at the top, with the score and what was true all along, including how fast usage grew, how many customers were turned away, what your machines cost and brought in, what contracts did, how any chips turned out, and what the rival for sale was worth, and the keyboard starts at its title. The button that starts another company is at the bottom.

Changes play out on screen: cash counts through costs and then sales, new readings land on the board, and a loss spike shakes the overlay. All of it is skipped for people who ask their device for less motion.

## Technical approach

- TypeScript in the browser, with no server.
- The simulation is a pure function of state, action and random seed, separate from the interface. This makes games replayable and lets scripted players test balance.
- The build is one HTML file, so it can be sent to someone to play as it is.

## Cut-scenes

Short animated scenes mark the company's firsts. Each plays once per game, takes about 5–7 seconds and can be skipped or turned off.

| Scene | Plays when |
|---|---|
| Day one in the garage | The player starts from the opening letter |
| First GPU rack | First experiment or training run that rents any compute |
| First model in training | First text run starts; shows the chosen architecture reading, with more racks for a bigger run |
| First model says hello | First text run to finish; what it says depends on its benchmark score |
| First picture | First image model to finish; the team's cat sits for it, and how good the likeness is depends on its benchmark score |
| First voice | First audio model to finish; what it says, and what the cat makes of it, depend on its benchmark score |
| First film | First video model to finish; the team watches it together, and how well the cat comes out depends on its benchmark score |
| Ahead of everyone | The first finished text model to score above the best rival |
| A run is lost | The first run lost after pushing on through a spike |
| First finished technique | The last step of the first technique; names it, but looks the same however strong it is |
| First launch | First launch; offices or homes light up, depending on the market |
| First coding product | First launch of either; the customer goes to sleep while it fixes a bug or builds an app |
| First agents | First launch of agents; asked for lunch, they order ten years of it, and the cat starts on Thursday |
| A market takes off | The first time the player is told that a market they sell in has taken off; the queue is made of that market's customers |
| In the black | The first quarter in which sales, after serving costs, cover the running costs; consulting doesn't count. The office is waist-deep in the red until customers' coins rain in and it goes down the drain. Then the bill for the cat's food arrives, and the line on the wall stops just above zero |
| The board arrives | The first raise; the pile of money matches the amount |
| The managers arrive | The quarter their extra focus starts |
| First new hire | The quarter they start |
| First machines | The quarter the first machines the player bought arrive; other people's cats find out how warm they are |
| First data centre | The quarter the first one arrives, not when it's ordered; it opens in a field, a year goes by, and the building goes up around a cow that won't move. The cat tries the racks and sleeps on the warmest. One that comes with [a rival](#buying-a-rival) doesn't count |
| The headquarters opens | The quarter its first stage opens, not when it's paid for; the ribbon won't cut, so the cat pulls it down, and the sheet with it. Underneath is a gold statue of the cat |
| The rival moves in | The quarter it comes over, not when it's bought; its people arrive with boxes and a white cat. The two cats stare at each other, then each pushes a mug off the table, and everyone cheers |
| Your own chips | The quarter they first work, not when they're paid for; the cat walks across the drawings with inky feet, and a year later the chip has a paw print in the middle. A design that fails only makes the news |
| First waiting list | The first quarter in which customers are turned away; the hatch comes down, everyone takes a number, and the cat is served first |
| The cloud giant signs | The cloud deal is signed; a giant leans over the wall for one slice of a cake, and the cat sees to the rest |
| First big customer | The first contract is signed; it unrolls right across the office, you sign the end of it, and the cat initials every clause |
| Endings | Finished (a headquarters that's taller the higher the final score, up to 20 floors), bankrupt or ousted |

No action is followed by more than two scenes. Only the end of a quarter can earn more, and the ones left over play when a later quarter ends, after anything newer. An ending always plays alone, so anything still waiting then is dropped. The first machines and the first data centre never have to wait, so neither scene can play after what it's about has been sold. A takeoff is the only scene that comes before them, and if both arrive in the quarter it's announced, the takeoff waits instead.

The same people turn up throughout: the player in an orange jumper, the same first team, hires, managers and board members. So do a plant and a bicycle. The office cat, a grey tabby, is in every scene, usually minding its own business: it turns up at the garage window on day one and is still there at every ending. A new scene needs it too, and it should be in the last moment. For people who ask their device for less motion, each scene is its last moment as a still picture.

Each scene has sound: footsteps, machines, the cat, and people who talk in the right number of syllables but no words. Good news always brings the same four rising notes. The sounds are made in the browser as they're needed, so there are no recordings and the game is still one file. The scene keeps the time, so sound stops when the scene is skipped and waits when the tab is hidden. It's on to begin with, can be turned off from any scene, and stays that way in later games. The still pictures are silent.

They change no rules. Until the game is over they use only what the player already knows, so a scene can't hint at a hidden truth, and neither can its sound.

# What was never tested

The plan was to have about five people play twice without coaching. The maintainer decided not to, so nobody knows whether most people would:

- hesitate over, or talk through, at least one training run;
- hesitate over at least one choice made after their first launch;
- be able to explain why they lost or won in terms of their own choices;
- play differently the second time;
- ask for another game.

What scripted players could check is in the [balance check](#balance-check) and the [plan](plan.md).
