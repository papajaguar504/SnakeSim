# SnakeSim: Code Notes

How the code in `space/` works, as of 2026-12-11. It describes the code, not the design (design lives in Brief.md, Spec.md and Roadmap.md). The old Snake game that this repo was forked from was removed on 2026-12-11 and is still in git history.

## Run and test
- Play online: https://papajaguar504.github.io/SnakeSim/space/ (GitHub Pages, serves `master`; updates a minute or so after a push).
- Play: open `space/index.html` through any static server. three.js r160 is vendored in `space/vendor/` (byte-identical to the official npm 0.160.0 build, MIT licence beside it) and loaded through an import map, so nothing comes from the network. No build step, no dependencies.
- Test: `node --test` inside `space/` (Node 22; `node --test tests/` does not work). 67 tests.

## Layout
| Path | Role |
| --- | --- |
| `core/` | The simulation. Pure: no three.js, no DOM, same seed + same inputs = same result. |
| `core/config.js` | Every tuning number. `CONFIG` for the sim, `VIEW` for drawing and input. Frozen. |
| `core/rng.js` | Seeded random numbers: `rng(seed)`, `deriveSeed(master, label)` (one separate stream per subsystem), `randInSphere`. |
| `core/system.js` | Star system generator (`GENERATOR_VERSION` 1, frozen by a golden test) plus orbit maths: `orbitPosition`, `planetAt`. |
| `core/world.js` | The bodies in the loaded system: star plus planets, positions on rails from world time. |
| `core/autopilot.js` | Fly-to: pure maths. Turn to face the target, cruise while far, then fly in the target's own frame (its velocity plus a closing speed that shrinks with distance). Approach mode holds station beside the target; orbit mode fades in a sideways speed and circles it. `sim.js` decides when it runs and cancels it. |
| `core/sim.js` | `createSim`, `step` (flight model), `resetShip`, targeting (`cycleTarget`, `setTarget`, `targetInfo`), time warp (`changeWarp`). |
| `input/controls.js` | Keyboard, mouse and touch into the sim's input object. No game logic. |
| `render/view.js` | Everything three.js: scene, camera, free-look, bracket overlay, click picking. Reads the sim, never changes it. |
| `ui/hud.js` | Text readout. |
| `vendor/` | three.js r160 and its licence. Do not edit. To upgrade, replace the file with the official build and re-run everything. |
| `ui/menu.js` | The right-click menu on a planet or the star. Reports the choice; `main.js` acts on it. |
| `core/science.js` | Real star values and the physics behind the Details window (Kepler period, temperature, zones). |
| `ui/details.js` | The Details window. |
| `ui/list.js` | The system list. |
| `main.js` | Wires it together: fixed 60 Hz step with an accumulator, interpolated drawing. |
| `CONTROLS.md` | The decided controls. Locked by `tests/controls.test.js`. |
| `tests/` | `sim.test.js` (flight, system, orbits, warp, targeting, frozen generator) and `controls.test.js` (real input code driving the real sim). |

## Ideas that matter
1. **Fixed timestep.** The sim always advances in 1/60 s slices. Drawing interpolates between the last two poses (`sim.prev`, `body.prev`), so motion is smooth at any refresh rate.
2. **Two clocks.** Ship time never warps. World time (`worldT`) runs at the time-warp multiplier and only moves planets.
3. **Planets on rails.** A planet's position is a pure function of world time, so warp, saving and loading are trivial. Orbits are circular and tilted a little; period grows as radius^1.5.
4. **A system is data.** `generateSystem(seed, cfg)` returns plain data. One system is loaded at a time. A galaxy later is a list of such records.
5. **Flight model.** Yaw and pitch with eased turn rates, thrust along the nose and sideways, exponential drag, a hard top-speed cap that sheds excess speed smoothly, cruise easing velocity toward the nose, sliding along the boundary sphere.
6. **Scale.** The space has radius 200,000 units; a logarithmic depth buffer keeps near and far objects rendering. JS numbers are doubles, so no floating-origin trick has been needed so far (unverified at the edge of space).

## Guardrails against drift
Advice is not enough, so the rules are checked by machines. All three layers are committed in the repo:
1. **Tests** (`node --test` in `space/`): `architecture.test.js` (layering, core purity, folder structure, pinned three.js hash, no skipped or removed tests, no external URLs in the HTML), `controls.test.js` (decided controls), the golden generator test in `sim.test.js`.
2. **Pre-commit hook** (`.githooks/pre-commit`, enable once per clone with `git config core.hooksPath .githooks`): no commit while any test fails or `space/vendor/` is staged.
3. **Claude Code permissions** (`.claude/settings.json`): vendor edits denied (an `Edit(...)` rule covers every file-editing tool in current Claude Code, so no separate `Write(...)` rules; they trigger a startup warning), force-push and `--no-verify` denied, edits to the controls contract, guard tests, CLAUDE.md, hooks and settings, and any deletion, ask first.
Not covered: render, HUD and main have no behavioural tests, so drift there is only caught by the layering and structure checks and by playing the game.

## Known gaps (as of 2026-12-11)
- Collisions are simple: the ship is pushed out to 20 units above any planet or the star and slides along it. At time warp x1000 a planet moves about 1,600 units per step, so a ship parked next to one can be flung to its far side.
- Render, HUD and main are not covered by tests (the sim and input are).
- HUD rewrites its text every frame.
- Touch cannot pick a target: a touch drag steers, tap-to-pick is not wired, and T needs a keyboard.
