# SnakeSim: Roadmap (PROPOSAL)

**Nothing here is approved or decided, except where it repeats a decision already in the Spec.** It is a starting shape for the Commander to cut up. Each phase would end with a Commander check before the next one starts. Phase content still depends on the remaining answers in Backlog.md.

Decided inputs used below: the ship flies through the VOLUME of the sphere (D10); the game is turn-based (D11); the original author's analytics, reCAPTCHA and server leaderboard calls were removed in commit a5e2ea7 (order, 2026-12-04).

## Phase 0: Housekeeping
- Add the local path and a project README note (credit upstream, keep the MIT notice).
- Fix the merge-conflict markers in `index.html` (not yet ordered).
- Remove the inherited analytics, reCAPTCHA and server leaderboard calls: DONE, commit a5e2ea7 (2026-12-04).
- Decide public or private (Backlog Q15).

## Phase 1: Fly the volume
- Replace the snake with a ship that moves through the interior of the sphere, one turn at a time.
- Generalize the surface physics to 3D movement inside the sphere (see Spec 5.1). Pull the constants into one config.
- Make the space much bigger. Re-normalize vectors so long sessions stay accurate.
- Check how it feels at several scales. This is the "keep the physics" test, now in volume and in turns.

## Phase 2: A populated space
- Stars and planets placed in the volume (exact layout still open).
- Discovering a planet (getting close, a scan, a reveal).
- A minimap or radar, since the space is huge.

## Phase 3: Aliens and combat
- Alien ships that move in the same volume, on the same turn structure.
- Weapons, damage, loss and respawn.
- First combat style, chosen in Backlog Q6 (turn-based; form still open).

## Phase 4: Colonies
- Found a colony on a discovered planet.
- A simple colony screen and output.

## Phase 5: Tech and economy
- Research and upgrades, scaled to what the Commander wants (Backlog Q8).

## Phase 6: Polish
- Saves, sound, art, tutorial, hosting.
