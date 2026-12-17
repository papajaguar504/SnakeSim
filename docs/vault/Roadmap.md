# SnakeSim: Roadmap

Written 2026-12-11 after a round of research and a read of the prototype (`space/index.html`). This replaces the old turn-based proposal. **Status: the Direction and the order below are approved; the older phase plan further down is Claude's proposal.** Items marked DECIDED repeat decisions already made.

## Direction (DECIDED 2026-12-13)
The game is moving beyond one star system: many generated systems, five factions, and rare worlds to discover and claim.

## Order from here (DECIDED 2026-12-13)
The Commander's general order. Side issues may come in between, and the order may change from time to time.

1. Settle the generation rules (Generation-Rules.md). Design talk, in progress.
2. Generator v3 from those rules, with the audit fixes. Before any saves.
3. Galaxy and travel between systems (Phase E below).
4. New Game: pick a faction; systems show who holds them.
5. Anomalies and scanning (Anomaly-Spec.md).
6. Choose the core loop, then resources, research and favour, so the three choices have effects.

The phases below are the earlier plan, kept for detail. A to C are done.

## What we are building (DECIDED so far)
- A real-time, 3D space game flown in a browser (three.js, no build step), in the spirit of EVE Online's sense of scale and navigation, with Master of Orion 2 flavour for planets and colonies.
- Fluid flight: W/S thrust, A/D turn (or strafe with right mouse), mouse look, hold Space to cruise. Locked in on 2026-12-11.
- Solar systems are big; getting from planet to planet and star to star is a trip you start and monitor, not a hop.
- Planets become a state of the game: orbital insertion burn, then an orbit screen with the planet large and the ship circling it.
- The repo is public. Notes and code only, nothing private.

## What the research says (short version)
Sources are listed at the bottom. "Market-tested" here means these are patterns that shipped, successful games use. I found no sales or market data, so nothing below is a prediction about whether this game sells.

1. **EVE is not a free-flight game.** You command the ship: pick a target, then Approach, Orbit at a range, Keep at Range, or Align and Warp. Double-clicking empty space is the manual option. Your WASD flight is closer to Elite or Freelancer. We keep free flight and add the EVE command layer on top. Both drive the same ship.
2. **Two scales, one rule.** EVE loads a local "grid" (typically about 16,000 km across) whenever you arrive somewhere, flies it at sublight speed, and crosses between grids by warp. Warp needs you to be lined up and near full speed, and align time depends on ship mass. Our version: a small local space, plus a warp/cruise between places that starts with an align and ends at a set distance from the target.
3. **Big coordinates need care.** Star Citizen had to move to 64-bit positions to avoid jitter at large distances. JavaScript numbers are already 64-bit, and as far as I know three.js does its camera-relative maths on the CPU, so we should get this nearly for free. That is from my own knowledge, not from the research. A headless test rendered cleanly at about 87,000 units, but a still image cannot show shimmer, so judge it by eye in motion. Revisit if we go orders of magnitude bigger.
4. **Planets are on rails.** The standard approach (Kerbal-style games, many indie devs) fixes each planet to a Kepler orbit worked out from orbital elements, so its position is a function of time. Only the ship is integrated step by step. Time warp is standard, and is capped near bodies or during burns. Elite Dangerous also tracks elliptical orbit elements per body.
5. **Generated universes must be frozen.** Elite's creators have said that changing the generator would alter the whole galaxy. So: generate from a seed with a version number, and never silently change the generator after saves exist.
6. **Fixed timestep, simulation apart from drawing.** The common advice for browser games is a fixed-step simulation (e.g. 60 per second) with rendering separate, which gives determinism, testing and time warp. This is also how your other projects are built (pure Core, seeded, tested).
7. **Scope kills space games.** Every space-sim postmortem I found says the same thing: build one complete small loop first, and integrate systems as you go instead of building them in isolation. These are mostly blog postmortems of mixed quality, so treat this as common advice, not hard data. It matches your CornerStoreSim vertical-slice rule.

## Where the code stood before Phase A (space/index.html, 281 lines; this list is history, see Phase A for the fix)
Good, keep: the flight model and feel, the cruise, free-look camera, camera-relative chase offset, dust and sky for motion cues, seeded RNG, log depth buffer.

Gaps against the research:
- **One file, one loop.** Simulation, input, camera and drawing are tangled together. Fine for a prototype, wrong for what comes next.
- **Variable timestep.** Time per frame is capped but not fixed, so runs are not reproducible and time warp is not possible.
- **No game clock.** Orbits need a simulation time separate from wall time.
- **No data model.** Planets are three.js meshes. They should be plain data (id, kind, orbit, size) that the renderer draws.
- **Input drives the ship directly.** EVE-style commands need an action layer (approach, orbit, keep range, warp) that keys, mouse, UI and autopilot all share.
- **No targeting or overview list.** No selection, no range readouts.
- **No game states.** The orbit screen and maps need a state machine (flying, orbiting, map, paused).
- **Cruise is a speed override.** It does not align, slow down at the destination, or stop you flying through a planet.
- **No tests.** Everything has been checked by headless flight scripts only.
- **Dead code in the repo root.** The old Snake game (`index.html`, `snake.js`, leaderboard files) is unused. Removing it needs the Commander's yes (already in Backlog).

## Principles for every phase
- **Decided controls are locked.** `space/CONTROLS.md` lists the controls the Commander has decided, and `space/tests/controls.test.js` enforces them through the real input code and the real sim. Run `node --test` in `space/` before every commit and every artifact publish. Never change a listed control without his explicit yes.
1. Pure, deterministic simulation in `core/` (no three.js, no DOM). Rendering, input and UI are thin layers over it.
2. Fixed timestep with an interpolated render. One sim clock, with a time-warp multiplier.
3. All tuning numbers in one config file. Scale is a config question, not a code question.
4. Plain data objects for bodies, ships and systems. No class hierarchies, no ECS until we feel the pain.
5. Everything generated comes from a seed plus a generator version.
6. Each system ships with tests (`node --test`, no dependencies) and a flight script that still passes.
7. Every phase ends playable, then the Commander checks it. No new phase starts on an unplayable build.
8. No build step. Plain ES modules served as files, so GitHub Pages hosting stays trivial.

## Phases
Sizes follow the Backlog tags: S small, M medium, L large.

### Phase A: Foundation (M). DONE 2026-12-11
Result: `space/` is now modules (`core/`, `render/`, `input/`, `ui/`, `main.js`), a fixed 60 Hz step with interpolated drawing, a sim clock with a time-scale field, a separate seeded stream per subsystem, and 13 `node --test` tests (run `node --test` inside `space/`). In headless Chrome the new build matched the old build's flight to within 1 unit on six scripted manoeuvres. Original plan:
Split `space/index.html` into modules: `core/` (ship, flight model, clock, config, seeded RNG), `render/`, `input/`, `ui/`. Fixed-step loop with interpolation. Sim clock with time warp. First `node --test` tests: flight is deterministic for a seed and a recorded input list; same seed gives the same sky. Feel must be identical to today, and that is the pass condition.

### Phase B: One star system (M). Star first, then trimmed navigation. Re-ordered 2026-12-11
Why first: the Commander does not want an EVE clone. The game loads ONE star system at a time, with a star at the centre and planets orbiting it. Everything else (targets, travel, planet screens, the galaxy) hangs off that. See the decision note in Backlog.
- The system is plain data from a seed (`GENERATOR_VERSION` 1): star type (M, K, G, F or A) sets colour, size and brightness; about six planets on circular orbits, tilted a little; period grows as radius to the power 1.5.
- Planets are on rails: position is a pure function of world time. Time warp (`,` and `.`, x1 / x10 / x100 / x1000) speeds up the world only; the ship's physics never changes.
- One point light at the star colours and lights everything. Orbit rings are drawn faintly.
- Tests: same seed same system, 200 seeds all sane, orbit radius holds, planet returns after one period, warp scales world time but not the ship, spawn faces planet 1.
- Still open inside this phase: ellipses (add once circles are solid), moons, planet names beyond "Planet N".
- Status: first piece built 2026-12-11 (star, six planets on rails, warp, HUD, 21 tests).

### Phase C: Trimmed navigation (M)
Kept: select a target (click or a short list), range and bearing readouts with target brackets, **fly to target** with automatic slowdown at a set distance, **orbit** at a range.
Dropped from the old EVE-style plan: keep-at-range, the full overview list, combat commands, align-and-warp timing, a top-down system map unless it turns out to be needed.
Status: step 1 (select target: click or T, Esc clears; bracket, edge marker, range and bearing readout) built 2026-12-11. Step 2 (fly-to, G key: face the target, cruise, slow smoothly, stop above the surface; any manual input cancels) built 2026-12-11. Planet orbit speeds stay at their original ~50 to 100 units/s (Commander's call), so fly-to flies in the target's own frame (matches its velocity) and then holds station beside it until the pilot takes over; this is also the base for orbit. Cruise speed is now 1000. Step 3 (orbit, O key: fly in, then circle the target at 800 units or one radius above the surface, whichever is larger, 90 units/s in the target's frame, works on moving planets) built 2026-12-11. Phase C is complete.
Test: scripted flights check that fly-to arrives and slows at the set distance and orbit holds its range.

### Next, before Phase D
1. Right-click orbit menu (`Orbit-Menu-Spec.md`). Steps 1 and 2 (click detection, the menu with a single Orbit item) built 2026-12-12; the three rings built too.
2. Star-dependent generator: planet types, distances, orbital speeds and moons (Commander, 2026-12-12; see System-Concepts.md).

### Phase D: Planet state (M)
State machine (flying, orbiting, map, paused). Orbital insertion burn: a short scripted burn and approach, then the orbit screen with the planet large and the ship circling. Action menu on that screen with placeholders only. Leaving orbit returns you to space at the planet.

### Phase E: Galaxy and star-to-star travel (L)
A seeded galaxy of systems (generator version frozen once saves exist), a galaxy map, and long-range travel: choose a destination, set the course, and the ship auto-travels while you watch a monitoring HUD, with time warp. One system is loaded at a time; a galaxy is a list of system records, and arriving rebuilds the scene from the new record behind the cruise tunnel. Decided 2026-12-13: systems are connected by naturally occurring wormholes that can be kept stable and locked (Generation-Rules.md); how that fits the long-range course described here is Open. Status: the galaxy layer's first piece is built (2026-12-16): `core/galaxy.js` makes exactly 8,000 systems from master seed 420 with every world and star kind at least once, and `core/genesis.js` makes Genesis (Generation-Rules.md, Galaxy). The wormhole network is built too (`core/wormholes.js`, two-way, connected, 1 to 6 links per system). Wormholes now sit in their systems with blinking lights and are listed and flown to (2026-12-16); the game opens in galaxy system 315. Jump through a wormhole is built (2026-12-16: transition, arrival at the partner wormhole). Not built: wormholes on the system map, locking, the galaxy map. Open details: where interstellar cruise may start (clear of the star) and what the edge of a system becomes. Needs the decision on what the galaxy holds (Backlog Q4).

### Decision gate before Phase F: pick the core loop
Do not build gameplay on top of navigation until the Commander picks one small loop and its first version. EVE's loop is trade, mine and fight. MoO2's is colonise, research and fight. Candidate for a first slice: explore and scan planets, found a colony, earn income, upgrade the ship. Backlog Q4 to Q6 and Q9 are answered here, one at a time.

### Phase F: First gameplay loop (L)
The smallest version of the chosen loop, end to end, with a win or lose condition.

### Phase G: Saves, polish, hosting (M)
Save and load from a seed plus an action log or a state snapshot, sound, art pass, tutorial, GitHub Pages.

## Explicitly not doing (for now)
- Multiplayer or an EVE-style persistent economy.
- Real n-body gravity. Planets stay on rails.
- Landing on planet surfaces for now (wanted later: Commander, 2026-12-12; see Backlog).
- Multiple ship types, fleets and a combat system, until the loop gate.
- Anything in the Snake game.

## Sources
- EVE navigation, grid and warp: https://wiki.eveuniversity.org/Advanced_Piloting_Techniques , https://wiki.eveuniversity.org/Manual_Piloting , mirrored pages on on-grid maneuvering and in-system navigation (https://mov-edx-aex.github.io/sc-wiki-clone/On-grid_maneuvering.html , https://mov-edx-aex.github.io/sc-wiki-clone/In-system_navigation_and_maneuvering.html)
- Large coordinates: https://starcitizen.tools/User:DocAndy/Sandbox/p04 , https://gamersnexus.net/gg/2622-star-citizen-sean-tracy-64bit-engine-tech-edge-blending
- Elite Dangerous orbits and generator stability: https://forums.frontier.co.uk/goto/post?id=5935112
- Orbits on rails and time warp: https://mogacreative.itch.io/orbital-dogfight/devlog/134173/orbit-on-rails-solved , https://the-nope-slope.itch.io/orbits/devlog/359967/cheesing-keplers-laws-for-better-performance , https://pkg.go.dev/github.com/jasonfen/terminal-space-program@v0.8.6
- Fixed timestep and simulation/render split: https://abratabia.com/threejs/game-loop.php , https://abratabia.com/game-architecture/
- Scope and vertical slices: https://www.wayline.io/blog/ambitions-end-one-more-feature-sunk-space-sim , https://www.wayline.io/blog/spacebound-souls-scope-kills-indie-teams
