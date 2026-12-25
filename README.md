# Spaday
A collection of calm, tactile games, built with Phaser 4 and TypeScript.

- `npm install`, then `npm run dev` to play locally, `npm test` for the puzzle rules, `npm run build` for `dist/`.
- `src/core` holds what every game shares: sound and vibration, saving, bubbles, screen density.
- `src/hub` is the bathtub home screen.
- `src/games/thread` is Wordspool, the word solitaire. `words.ts` holds the themes and `logic.ts` the rules, level maker and solver.
- `src/games/rummage` is the hidden object game. `items.ts` and `props.ts` are the art, `places.ts` lays out the scenes, and `logic.ts` hides things using the props' silhouettes, so nothing asked for is ever out of sight for good. Raise `LAYOUT` in `logic.ts` after moving props.
- `src/games/decant` is the sorting game. `logic.ts` has the rules, level maker and solver and no drawing code.
- `src/games/hunch` is the trick puzzle deck. `puzzles.ts` has one entry per puzzle (question, hints, setup); `HunchScene.ts` runs the card and the touches.
- `src/games/mosslight` is the forest puzzle: twelve things to handle, each hiding a word. `logic.ts` has the words and letter shapes, `toys.ts` the puzzles.
- `src/games/overgrown` is the match-3 game. `logic.ts` has the rules, `levels.ts` makes the levels, and `gardenArt.ts` draws the garden that stars restore.
- `src/games/jangle` is the linked bangles game. `logic.ts` has the rules and solver, and `make.ts` writes the sixty levels in `levels.ts`: run `node src/games/jangle/make.ts` after changing either (a few minutes).
- `src/games/clutch` is the dinosaur pack game. `data.ts` has the lands, dinosaurs and prices, `logic.ts` runs the world with no drawing code, and the test plays the whole journey with a simple bot and prints how long it took.
- To add a game: write a Phaser scene, add its panel and shelf entry to `index.html`, and list it in `src/games/index.ts`. Shelf art is drawn in a `viewBox` of about 210 by 170 and stands on its bottom edge. Tests in `test/*.test.mts` run by themselves.
- Every push to `main` is tested, built and published to https://mitchhymel.github.io/spaday/ by `.github/workflows/pages.yml`.
