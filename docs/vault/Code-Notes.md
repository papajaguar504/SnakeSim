# SnakeSim: Code Notes

How the code in `space/` works, as of 2026-12-12. It describes the code, not the design (design lives in Brief.md, Spec.md and Roadmap.md). The old Snake game that this repo was forked from was removed on 2026-12-11 and is still in git history.

**Direction (2026-12-13):** the game is moving beyond one system (Roadmap.md). This file describes the code as it is, which still loads one.

## Run and test
- Play online: https://papajaguar504.github.io/SnakeSim/space/ (GitHub Pages, serves `master`; updates a minute or so after a push).
- Play: open `space/index.html` through any static server. three.js r160 is vendored in `space/vendor/` (byte-identical to the official npm 0.160.0 build, MIT licence beside it) and loaded through an import map, so nothing comes from the network. No build step, no dependencies.
- Any generated system: add `?seed=` and a whole number from 0 to 4294967295, such as `space/?seed=123`. The Home button goes back. Without a usable one the game opens the home system (`HOME_SEED` in `core/config.js`).
- Test: `node --test` inside `space/` (Node 22; `node --test tests/` does not work). 235 tests (`architecture.test.js` requires at least that many `test(` blocks).
- Claude Code slash command `/spec-feature <feature>` (`.claude/commands/spec-feature.md`, outside `space/`): reads the rules, separates Decided from Open and proposes a spec for approval before any code.

## Layout
| Path | Role |
| --- | --- |
| `core/` | The simulation. Pure: no three.js, no DOM, same seed + same inputs = same result. |
| `core/config.js` | Every tuning number. `CONFIG` for the sim, `VIEW` for drawing and input. Frozen. |
| `core/rng.js` | Seeded random numbers: `rng(seed)`, `deriveSeed(master, label)` (one separate stream per subsystem), `randInSphere`, `seedFromQuery` (the seed named in the web address). |
| `core/system.js` | Star system generator (`GENERATOR_VERSION` 3, frozen by a golden test; numbers, spacing, sizes and the habitable zone follow Generation-Rules.md): star, planets, moons, asteroid belt. Plus orbit maths: `orbitPosition`, `planetAt`. Sub-Neptunes (stage 5): `subNeptuneMass` and `CONFIG.SUBNEPTUNE`; the generator rolls one from its own stream (`subneptune/v3`, odds `BY_STAR[..].subneptune`) and places it as the innermost planet. Exotic worlds (stage 6c): `CONFIG.EXOTIC` (6 in 100 systems roll one, split by weights) on the stream `exotic/v3`; only the Super-puff, Iron, Stripped core, Steam world and Hycean are built (`hycean`: first planet, distance set by an equilibrium temperature of 250 to 430 K, only round M and K, `CONFIG.HYCEAN`) (`steam`: first planet, its distance set by an equilibrium temperature of 450 to 700 K, `CONFIG.STEAM`) (`strippedcore`: first planet, very close in, `CONFIG.STRIPPED`) (`superpuff` type, placed second from the star inside the snow line; `iron` type, innermost, `CONFIG.IRON.after`; neither with a sub-Neptune); other kinds roll but give nothing yet. |
| `core/galaxy.js` | The galaxy: `generateGalaxy(masterSeed)` gives exactly 8,000 entries (`index`, `seed`, `genesis`, `name`, `faction: null`) from master seed 420 (`CONFIG.GALAXY`). A missing world or star kind (`REQUIRED_TAGS`) is fixed by re-drawing one ordinary slot's seed (never Genesis's, never the only holder of another kind), and the build throws if it cannot. `systemOf(galaxy, i)` gives the full record (Genesis through `generateGenesis`). Not wired into `main.js` yet. `name` is not unique (4-digit S-nnnn designations collide; the naming source is still Open): key by `index`. Generation-Rules.md, Galaxy. |
| `core/genesis.js` | `generateGenesis(seed)`: the one system with a G star and three large Utopia worlds (1.3 to 1.5 Earth radii) in its habitable zone, unclaimed, named Genesis. Built from an ordinary G-star system's planets outside the zone; `generateSystem` is untouched (only `makeMoons` is exported from `system.js`). `CONFIG.GENESIS`. |
| `core/wormholes.js` | `wormholeLinks(galaxy)` returns `{ version, links }`; `links[i]` is the sorted indices system `i` links to. Two-way, connected, 1 to 6 per system (`CONFIG.WORMHOLES`), from its own streams so the galaxy is unchanged. `placeWormholes` puts each of a system's wormholes in space (fixed, past the outermost planet or belt, 45 degrees or more off the plane) and `loadSystem` gives `createSim` a galaxy system's record, seed and placed wormholes. `createWorld` and `createSim` take them as optional extra arguments and add one body of kind `wormhole` each, with no `def`, after the companion stars. `loadSystem` also returns the galaxy `index`. No locking. Generation-Rules.md, Wormhole network. |
| `render/wormhole.js` | A wormhole as drawn: a dark sphere and a ring of blinking lights (`VIEW.WORMHOLE`). |
| `core/spin.js` | Day length, tilt and tidal locking per body; see Spin-and-Tilt.md. |
| `core/planets.js` | Planet types, their resources, and how likely each is by star. |
| `core/world.js` | The bodies in the loaded system (star, planets, moons, asteroid; a body's id is its place in the list), positions on rails from world time, and the home planet. |
| `core/autopilot.js` | Fly-to, orbit, warp and align: pure maths. Warp is timed by distance, not speed-capped; Fly to never warps; Orbit warps first beyond `AUTO_WARP_MIN`. An orbit order keeps its plane (`order.plane`), also when a new ring is chosen round the same body. `sim.js` decides when they run and cancels them. |
| `core/sim.js` | `createSim`, `step` (flight model), `resetShip`, targeting (`cycleTarget`, `setTarget`, `targetInfo`), time warp (`changeWarp`). The jump: `engageJump` (needs a wormhole selected; warps or flies there, `sim.jump = { to, toName, id, phase: 'travel' }`), then phase `transition` (controls dead, ship held still, `jump.t` in ship seconds, Home ignored), and `finishJump(sim, loaded)` (`loaded` is what `loadSystem` returns): only once `t` is at least `CONFIG.JUMP.minSeconds` AND the right system is loaded does it replace the world, seed and index, set `worldT` 0, clear target and autopilot, add 1 to `sim.worldVersion` and put the ship at rest 3 installation radii from the partner wormhole, star side, facing the star. `createSim(seed, cfg, record, wormholes, index)` keeps the galaxy index. |
| `input/controls.js` | Keyboard, mouse and touch into the sim's input object. No game logic. |
| `render/view.js` | Everything three.js: scene, camera, free-look, bracket overlay, click picking. Reads the sim, never changes it. `createView(sim, parent, renderer)` can reuse a renderer; `dispose()` frees the scene (a jump builds a new view on the same canvas). |
| `ui/hud.js` | Text readout: system, star, planets, faction and target first, then speed, nearest body and autopilot. |
| `core/lore.js` | Invented names: the five factions (with their colours) and system designations. No system is claimed yet. |
| `vendor/` | three.js r160 and its licence. Do not edit. To upgrade, replace the file with the official build and re-run everything. |
| `ui/menu.js` | The right-click menu on a planet or the star. Reports the choice; `main.js` acts on it. A wormhole's menu has Warp to, Fly to, Jump to ("Jump to S-0942") and Details; while warping or jumping only Details. |
| `ui/jumpfx.js` | The jump transition overlay: a canvas drawn from the transition timer (streaking stars, a white flash at each end, "Jumping to ..."). `jumpLook` (progress, flash, speed) is pure and tested. |
| `render/rings.js` | Bright rings, drawn over a giant's equator with the planet's shadow on them (bands in `config.js`, `VIEW.RING_BANDS`). Faint rings are not drawn. |
| `render/nebula.js` | The nebula sky, drawn once at load from the system's seed; see Sky.md. |
| `core/science.js` | Real star values, physics formulas, distance text and the Details window rows. |
| `ui/details.js` | The Details window. |
| `render/surface.js`, `surface-kinds.js` | Painted surfaces for every type: shared noise, craters and cracks, then one recipe per family; see Surface-Textures.md. |
| `ui/list.js` | The system list. `reset()` drops its rows when the system changes. |
| `ui/map.js` | The system map (M): flat 2D canvas, top down (screen right is +x, down is +z), its console panel, and `mapSwitch`, which rests the flying controls and puts the list away. Orbit lines come from `orbitPosition`, subdivided near the screen so bodies stay on them at any zoom. A click glides the view to the planet's system (`focusView`, `glideView`) and follows it until dragged. Positions are true scale; only the dots have a minimum size (`VIEW.MAP_DOT`). |
| `main.js` | Wires it together: fixed 60 Hz step with an accumulator, interpolated drawing. Runs the jump: the map closes when a jump starts; one frame into the transition it loads the next system with `loadSystem`; when `finishJump` succeeds it rebuilds the view, list and map for the new world (`sim.worldVersion` changed). |
| `CONTROLS.md` | The decided controls. Locked by `tests/controls.test.js`. |
| `tests/` | `sim.test.js` (flight, system, orbits, warp, targeting, frozen generator), `controls.test.js` (real input code driving the real sim) and `subneptune.test.js` (the sub-Neptune size rule and generation) and `multi.test.js` (pairs and triples: `CONFIG.MULTI`, stable limits, companion bodies) and `evolved.test.js` (white dwarfs, red giants, pulsars and blue giants: own roll `starkind/v3`, stars in `STARS.WD` and `STARS.RG`, numbers in `CONFIG.EVOLVED`) and `galaxy.test.js` (the 8,000 systems, coverage of every kind, the top-up and its failure, Genesis) and `exotic.test.js` (Super-puff ranges and generation, and the Iron radius rule: `ironRadius`, `densityGcc`; Iron is generated since 6d). |

## Ideas that matter
1. **Fixed timestep.** The sim always advances in 1/60 s slices. Drawing interpolates between the last two poses (`sim.prev`, `body.prev`), so motion is smooth at any refresh rate.
2. **Two clocks.** Ship time never warps. World time (`worldT`) runs at the time-warp multiplier and only moves planets.
3. **Everything on rails.** A planet's or moon's position is a pure function of world time. Orbits are circular and tilted (Orbit-Tilts.md: mostly 1 or 2 degrees, up to 60 in a rare disturbed system); periods are real (Kepler).
4. **A system is data.** `generateSystem(seed, cfg)` returns plain data. One system is loaded at a time. A galaxy later is a list of such records.
5. **Flight model.** Yaw and pitch with eased turn rates, thrust along the nose and sideways, exponential drag, a hard top-speed cap that sheds excess speed smoothly, cruise easing velocity toward the nose, sliding along the edge of space.
6. **Scale.** True proportions at 1 AU = 2,500,000 units (one unit is about 60 km). A logarithmic depth buffer handles the range; far bodies are also drawn as dots, placed relative to the camera so they do not jitter. JS numbers are doubles.

## Pulsar orbits
Round a pulsar every orbit ring is `CONFIG.PULSAR_ORBIT_KM` (100,000 km) up and the ship circles at `MAX_SPEED`; Fly to stops `CONFIG.PULSAR_STOP_KM` (20,000 km) away; the right-click menu has one Orbit entry (Commander, 2026-12-16; Science-Audit.md G4). `createWorld` sets `orbitMinKm` on a pulsar's star body; `orbitRange`, `orbitSpeed` and `stopRange` in `core/autopilot.js` and `menuItems` in `ui/menu.js` read it. Pulsars only: white dwarfs and other stars are unchanged. Tests: `tests/evolved.test.js`, `tests/menu.test.js`.

## Generator freeze
`GENERATOR_VERSION` 3 is frozen (Commander, 2026-12-16): generator v3 is complete and signed off. Any change to what `generateSystem` returns for a seed needs the owner's yes, a new version number and a new golden test. Changes outside the generator (such as the pulsar orbit above) do not touch it.

## Reference frame
`frameBody` in `core/sim.js`: the body with the smallest sphere of influence around the ship, else none (the star). Each step the ship is carried by that body's change of velocity; manual flight and cruise work relative to it. Crossing a boundary changes no velocity. `speedOf` is relative to it, `starSpeed` is against the star at real time.

## Guardrails against drift
Advice is not enough, so the rules are checked by machines. All three layers are committed in the repo:
1. **Tests** (`node --test` in `space/`): `architecture.test.js` (layering, core purity, folder structure, pinned three.js hash, no skipped or removed tests, no external URLs in the HTML), `controls.test.js` (decided controls), the golden generator test in `sim.test.js`.
2. **Pre-commit hook** (`.githooks/pre-commit`, enable once per clone with `git config core.hooksPath .githooks`): no commit while any test fails or `space/vendor/` is staged.
3. **GitHub Actions** (`.github/workflows/tests.yml`): the same tests on every push to `master` and every pull request. It reports failures; it does not block GitHub Pages.
4. **Claude Code permissions** (`.claude/settings.json`): vendor edits denied (an `Edit(...)` rule covers every file-editing tool in current Claude Code, so no separate `Write(...)` rules; they trigger a startup warning), force-push and `--no-verify` denied, edits to the controls contract, guard tests, CLAUDE.md, hooks and settings, and any deletion, ask first.
Not covered: render and main have no behavioural tests (the HUD has a small one in `tests/hud.test.js`), so drift there is only caught by the layering and structure checks and by playing the game.

## Known gaps (as of 2026-12-12)
- Collisions are simple: the ship is pushed out to the body's orbital floor (20 units for the star) and slides along it. Warp passes through everything.
- Orbit lines are polygons, so very close up they can miss a planet by a few units.
- Render and main are not covered by tests (the sim and input are; the HUD only lightly).
- HUD rewrites its text every frame.
- Touch cannot pick a target: a touch drag steers, tap-to-pick is not wired, and T needs a keyboard.
