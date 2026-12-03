[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/wessmari97/woven-circuit-grand-prix/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/wessmari97/woven-circuit-grand-prix/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

# Woven Circuit — Patchwork Grand Prix

A storybook racing game set in a world sewn from cloth: quilted hills, a button moon,
yarn-ball trees and one long ribbon of road. Pick one of **twelve patchwork racers** —
each drawn in code, each with its own silhouette, paint and temperament — and race three
laps of the Ribbon Loop against seven named rivals.

It borrows a fighting game's manners: a segmented **BOOST meter** that fills on near
misses, drafts and clean passes; big announcement banners (`OVERTAKE!`, `NEAR MISS ×3`,
`FINAL LAP!`, `FINISH!`); and a commentary box along the bottom that narrates the race as
it happens — *THE PASS — slipped past MISO at the Ribbon Bend*.

## Play it

Serve the `game/` folder with any static server and open it in a desktop browser:

```
node serve.ts          # then open http://localhost:8080
```

No build step, no network requests: every file the game loads lives under `game/`.

## Controls

- **← → ↑ ↓ / WASD** — steer, accelerate, brake
- **SHIFT** — spend the boost meter (flames, a wider view, a third more top speed)
- **P** — pause · **R** — restart · **C** — change car (on the results screen)
- **Mouse** — works in the car-select parlour (hover to choose, click twice to race)

## The racing

- **Car select** — 12 cars with TOP SPEED / ACCEL / GRIP meters and honest flavour text.
  Top-speed cars are a handful in the hairpin; grippy cars forgive late braking.
- **The circuit** — the Ribbon Loop: Button Straight, Ribbon Bend, the Quilt Climb,
  Spool Hairpin, Moonlight Mile, the Thimble Esses and the Patchwork Plains, under a
  stitched start gantry and a chequered start line.
- **The field** — 7 AI rivals in roster cars of their own. They brake for corners, wander
  their lanes, give room when caught, and a gentle rubber band keeps the pack close.
- **Racecraft pays** — corners reward braking early; drafting a rival fills your meter;
  threading past one with a whisker to spare fills it faster and starts a near-miss chain.
- **Finish** — a full results table with times and gaps, your best lap, near misses,
  overtakes and top speed.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output and
  writes `dossier.json` with the vendored library (unchanged from the kit).
- `game/index.html` — the page; `game/src/` — the game, one job per file:
  `config.js` constants and palette, `random.js` the seeded RNG, `roster.js` the twelve
  cars and their painters, `track.js` the circuit, `input.js` keyboard and mouse,
  `audio.js` WebAudio bleeps made in code, `effects.js` particles, banners and the event
  feed, `rivals.js` the AI field, `physics.js` the player's car, `render.js` the
  pseudo-3D ribbon road, `hud.js` the race HUD, `screens.js` select/results/pause,
  `race.js` the state machine, `scenes.js` the screenshot scenes, `main.js` the boot.
- `screenshots/` — four real renders of the game (cover first), staged deterministically
  through `game/src/scenes.js` via `?shot=` addresses listed in `shots.json`.

MIT licensed (see `LICENSE`).
