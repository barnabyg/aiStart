# Prototype design: 2017–2020

Status: built, not yet playtested. Money is in thousands of dollars unless stated.

## The question this prototype answers

**Is it tense and interesting to decide whether to bet the company on a training run?**

If not, more content won't fix the game. Anything that doesn't help answer this is out of scope.

## Shape of a game

- 16 turns, one per quarter, Q1 2017 to Q4 2020.
- You start with $1,000k, 2 researchers, 1 engineer and 100% ownership.
- You have **3 focus** per quarter: the founder's attention, and the limit on what you can do.
- The game ends at Q4 2020, at bankruptcy (cash below zero), or when the board ousts you.
- Final score: your ownership share × (company valuation + cash).

## Hidden truths

Two things are drawn at random each game and never stated outright until the end screen reveals them.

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

Takeoff is announced at the end of the first quarter the player sells in that market after it happens. If they aren't in it, the game says nothing, so scouting still matters.

## Actions

| Action | Focus | Cash | Effect |
|---|---|---|---|
| **Experiment** | 1 | You choose, from $30k | Noisy capability reading (±2) for one family at that size |
| **Train** | 2 | You choose, from $200k | Produces a model; see below |
| **Launch** | 1 | $60k | Puts your best model into one market, replacing any current product |
| **Scout** | 1 | $20k | Names the market that will take off; right 75% of the time |
| **Consult** | 1 | Earns $90k | Each further gig in the same quarter pays half as much |
| **Hire** | 1 | Salary | Researcher ($45k a quarter) or engineer ($40k); starts next quarter |
| **Raise** | 2 | Up to 50% of valuation | Once per game; dilutes you and sets a board target |

- Each researcher beyond the second makes training budgets go 10% further.
- Each engineer beyond the first adds 25% to product revenue, up to 50%. Once two extra are hired or due to join, no more can be hired, since they would only cost salary.
- Fixed overhead is $20k a quarter, so the starting team burns $150k.

## The training run

The run plays out within the turn, as a loss curve drawn in four parts with three pauses.

1. At each pause you see a forecast of final capability. It narrows from ±8 to ±5 to ±3.
2. You choose to **continue** or **kill**. Killing refunds the unspent budget but not the focus.
3. One run in four hits a **spike**. You then choose to:
   - **Roll back**: lose 40% of the budget's effect.
   - **Push on**: a coin flip between no harm and losing the whole run.
4. The finished model's score is shown as a range. Its true value emerges through sales.

A new model that scores better than your current one goes straight into any live product. One that scores worse is not used.

Every ± is a typical error: about two readings in three land inside it.

## Rivals and revenue

- The **frontier** is the best rival model. It starts at 16 and rises 2.3 each quarter, reaching about 50 by the end.
- Revenue depends on how your model compares with the frontier, so a product fades unless you retrain.
- The base market is $350k a quarter, growing 5% a quarter. A share is capped at 50%, and level with the frontier earns 25%.
- Serving customers costs 25% of revenue.
- Rivals appear only as headlines when the frontier moves. They don't act on their own yet.

## Funding and the board

- Investors value you on your benchmark score. The final score uses true capability.
- Valuation = $3,000k + 12 × quarterly revenue + $250k for each capability point above (frontier − 8).
- Raising early is possible but expensive in ownership. Waiting for a strong model risks running out of cash.
- Four quarters after the raise, the board expects quarterly revenue of $150k or double its level at the raise, whichever is higher.
- Board confidence starts at 3. From then on, each quarter below target costs 1 and each quarter on target restores 1. At 0 you're ousted.

## Balance check

`npm run balance` plays scripted strategies against the real rules, 5,000 games each. The two "…" rows are variations on experimenting at two sizes.

| Strategy | Bankrupt | Ousted | Median score | Top 10% score | Found the scaler |
|---|---|---|---|---|---|
| Only consults | 0% | 0% | 3,760 | 3,760 | n/a |
| Trusts cheap experiments | 0% | 55% | 0 | 4,660 | 0% |
| All in, no reserve | 25% | 15% | 4,523 | 12,511 | 33% |
| Always picks Attention | 0% | 27% | 4,976 | 14,838 | 34% |
| Experiments at two sizes | 0% | 18% | 6,036 | 15,065 | 63% |
|   … and pushes through spikes | 0% | 24% | 6,107 | 15,476 | 63% |
|   … and kills poor runs | 0% | 18% | 6,571 | 15,373 | 63% |
| Knows the answer | 0% | 6% | 11,668 | 18,111 | 100% |

What it shows:

- Careful experimenting beats guessing and hindsight, but doesn't guarantee success.
- Playing safe survives and achieves little.
- Killing poor runs early is worth doing.
- Pushing through a spike is a real gamble: a similar median and a higher top end, but more oustings. Rolling back originally cost 30%, which gave it the better median as well as the lower risk, so it now costs 40%.
- An earlier version gave the plateau family a sudden hard ceiling. Experiments then found the scaler only 41% of the time, so good play went unrewarded. A visibly shallower slope fixed it.

What it doesn't show:

- Whether any of this is fun. Only people playing it can show that.
- The value of hiring researchers. No scripted player does.
- Whether a cleverer strategy breaks the economy.

## Screen

One page, no scrolling between decisions:

- **Top:** quarter, cash, quarters of runway, ownership, board confidence.
- **Left, above:** a live view of the company. The team, racks, board members and lights follow the game, and people remark on what just happened. Like the cut-scenes, it shows only what the player already knows.
- **Left, below:** the evidence board, plotting every experiment and run by size and capability for each family. The player judges the slopes by eye.
- **Centre:** available actions and remaining focus. Actions past their use fold into a "Less useful now" group at the bottom: Experiment after the first launch, Raise once it's done. Experiment can still be used from there.
- **Right:** headlines, product revenue and your model against the frontier.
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
| First launch | First launch; offices or homes light up, depending on the market |
| The board arrives | The raise; the pile of money matches the amount |
| First new hire | The quarter they start |
| Endings | Finished (a headquarters as tall as the final score), bankrupt or ousted |

They change no rules. Until the game is over they use only what the player already knows, so a scene can't hint at a hidden truth.

## Out of scope

Named staff, founder backgrounds, multiple funding rounds, buying hardware, data, safety and trust, acting rivals, open source, events, saving, sound, and anything after 2020.

## How we'll judge it

Have about five people play twice without coaching. It passes if most of them:

- hesitate over, or talk through, at least one training run;
- can explain why they lost or won in terms of their own choices;
- play differently the second time;
- ask for another game.
