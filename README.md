# 🌙 Nightfall Harvest Guard

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/jamete21/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/jamete21/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics game about one golden harvest and the pests
that march on it after dark. Rats, caterpillars, grasshoppers and bats cross an 11×7
moonlit farm toward your crops; a farmer, a scarecrow, a lantern keeper and
a very good dog are all that stand in their way. Survive all five waves —
the last one brings the Boar King — and dawn is yours.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no libraries, pure canvas.

- **Your turn:** click a defender (or press **1–6**). **Blue tiles** are
  where it can move, **red tiles** are its attack range, and pests framed in
  red can be hit right now. Each defender moves once and attacks once, in
  either order. Hover a red pest to see an honest damage forecast before
  you commit — cover, class matchups and the Boar King's hide all count.
- **End Turn** (button or **Space**): the pests act fastest-first, exactly
  as the turn-order ribbon shows. They bite defenders in their way and eat
  the harvest when they reach it. **Esc** deselects, **R** restarts.
- **The squad:** Farmer Bram (melee wall, pitchfork), Scarecrow Sage
  (range 2–3 sniper, +4 vs flying, blind up close), Lantern Keeper
  (plus-shaped fire splash), Guard Dog Pepper (move 5, +5 vs rats).
- **Terrain matters:** fences block pests and give cover (−3 damage taken)
  to units beside them, haystacks give cover but cost 2 to enter, mud
  slows everyone, and bats fly over all of it.
- **Between waves** the Night Market opens: spend bounty coins to recruit
  more defenders, heal the squad, sharpen everyone's tools (+2 damage), or
  mend the harvest.
- **Win** by clearing wave 5. **Lose** if the harvest HP reaches zero or
  every defender falls.

## Layout

- `game/index.html` + `game/src/*.js` — the game: `board.js` (grid, terrain,
  waves), `units.js` / `enemies.js` (the two rosters), `turns.js` (movement
  ranges, forecasts, pest AI, initiative), `render.js` (all painting),
  `hud.js` (panels, turn order, shop), `main.js` (state and input).
- `screenshots/` — four renders of the game itself.
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with the vendored make.fun library.
