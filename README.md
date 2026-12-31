# AI Start

A turn-based strategy game about running an AI start-up from 2017 to 2026. See the [design](docs/design/game-design.md) for the whole game and the [plan](docs/design/plan.md) for what comes next.

```bash
npm install
npm run dev      # play it locally
npm run build    # one self-contained file: dist/index.html
npm test         # every test; the balance ones play thousands of games, so it takes minutes
npm run test:quick   # all but the balance tests, in a few seconds
npm run balance  # scripted players, 5,000 games each
```

To run one test file, use `node --import tsx --test tests/office.test.ts`. Adding a file to `npm test` still runs them all.

On Windows, double-click `run.bat` to install what is needed and open the game in your browser.

Add `?seed=123` to the address to replay a particular game's hidden truths, or `?scenes` to watch every cut-scene. Browsers keep a page silent until you click on it, so the first of those has no sound.

- `src/sim`: the rules, with no knowledge of the interface. Every tunable number is in `config.ts`.
- `src/ui`: the screen. Cut-scenes are drawn in code: `milestones.ts` decides when they play and what they say, the `scenes-*.ts` files draw them, and `props.ts` holds the people and furniture they share. Each scene lists its sounds beside its drawing: `sounds.ts` has the noises to choose from and `speaker.ts` plays them. The live office is in `office.ts`.
