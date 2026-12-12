# SnakeSim Backlog
Updated: 2026-12-12

## Now (next up, in order)
Goal: get the star system scientifically right before more gameplay. Each step ends playable.
1. Science audit: done 2026-12-12, see Science-Audit.md
2. Scale decided 2026-12-12: B (1 AU = 2,500,000 units) and at most 5 minutes for any warp; not built yet, needs warp and a list of bodies first (Scale-Options.md)
3. [S] Star types use real mass, size and brightness (source: Commander)
4. [L] Planet types and positions follow the star (Planet-Types.md, waiting for the Commander's markup). Changes the frozen golden test; needs the Commander's yes then (source: Commander)
5. [L] Moons, per the rule in System-Concepts.md (source: Commander)
6. [L] Asteroid belts; decide what they do in play first (source: Commander)

## Science gaps (tag: SCIENCE-GAP)
Places that fall short of the science rule. The full numbered list is in Science-Audit.md.
- [SCIENCE-GAP] 1 AU is a stand-in (40,000 units); the game has no real distance scale (source: Commander, 2026-12-12)
- [SCIENCE-GAP] Planet and star sizes are game units that do not correspond to real sizes (source: Commander, 2026-12-12)
- [SCIENCE-GAP] The current layout is unrealistic, for example rocky planets beyond the snow line (source: Commander, 2026-12-12)
- [SCIENCE-GAP] Departures to approve or fix: speed versus light, flight model, no gravity on the ship, fast time, lighting, edge of space (Science-Audit.md, section B)

## Next
- [M] Locked-in travel (normal or cruise speed), heading lock and waypoints, per Waypoints-Spec.md; manual cruise stays (source: Commander, 2026-12-12)
- [M] Warp: first version built 2026-12-12. Speeds set 2026-12-12: warp 3000, cruise 500. Later: research raises warp to 6000. Manual cruise stays (Commander, 2026-12-12). Open: retune for scale B (5 minute cap); steer around bodies instead of passing through them. "Warp to" on the right-click menu. Real flight you can watch, like cruise looks now, passing planets on the way; engine effect on the ship; some visual distortion during warp, nothing over the top (Commander). Proposed to replace Space cruise, not yet decided (needs a yes, it is a locked control). Speed depends on the scale step (source: Commander, 2026-12-12)
- [M] Details window: basic version built 2026-12-12. Still to come: editable planet name once controlled, planet types, resources, mass and gravity, scanning (source: Commander)
- [M] Resource web: how the resources combine; keep it simple but lined up with the planet types (source: Commander, 2026-12-12)
- [S] System list: built 2026-12-12 (L or the button); moons, stations and waypoints are to appear in it as they are built (source: Claude, accepted 2026-12-12)
- [M] Fly to steers around planets and moons in the way; today it flies a straight line (source: Claude, accepted 2026-12-12)
- [S] Time warp near bodies: a ship parked by a planet at x1000 can be flung to its far side (source: Code-Notes.md)
- [M] Space stations around planets, sometimes moons, selectable with Fly to and orbit (source: Commander)

## Later
New ideas go here until the star system is done.
- [L] Comets, rogue planets, Lagrange points as battle sites (source: Commander)
- [L] Landing on planets (source: Commander)
- [L] Roadmap phases: planet orbit screen, galaxy and star-to-star travel, choose the core gameplay loop, first gameplay loop, saves and hosting (source: Roadmap.md)
- [S] Planet names, elliptical orbits, spawn and scale check by flying it (source: Roadmap.md)
- [S] Camera "look at" the selected body; proposed, needs a yes (source: Claude)
- [M] Player's game guide for the controls, from CONTROLS.md (source: Claude, accepted 2026-12-12)

## Chores
- [S] Clicking the star can pick a planet hidden behind it (seen in the browser 2026-12-12)
- [M] Audit follow-ups: decide on CI (recommend none); throttle the HUD; touch targeting, including long-press for the menu (source: audit)
- [S] Update Brief.md and Spec.md: they still say turn-based, and Brief.md should point at this backlog (source: Commander)
- [S] Delete the two old codex branches in the GitHub web UI under Branches (Commander said yes 2026-12-11; the session's proxy blocked it) (source: Commander)

## In Progress

## Open Questions
- [M] Q5: How deep are colonies (a claim, or a MoO2-style economy)? (source: Brief.md)
- [M] Q6: Combat style (tactical screen, automatic, pause-and-plan)? (source: Brief.md)
- [M] Q7: One fixed ship, or ship design? (source: Brief.md)
- [S] Q8: Is there tech and research? (source: Brief.md)
- [S] Q9: Aliens: only enemies, or factions with trade and diplomacy? (source: Brief.md)
- [S] Q11: What does winning look like? (source: Brief.md)
- [S] Q13: Platforms: browser only, or keep phone controls? (source: Brief.md)
- [S] Q14: A leaderboard of our own later? (source: Brief.md)
- [S] Q16: Art, names and lore: stand alone, or link to RetroStellar or the story projects? (source: Brief.md)
- [S] Q17: Hosting (GitHub Pages or elsewhere)? (source: Brief.md)

## Recently Done
- [M] Right-click menu with Fly to, Low, Medium and High orbit rings (speed by distance) and Cancel autopilot, 2026-12-12 (source: Commander)
- [M] Camera stays where you leave it; C puts it behind the ship; mouse wheel zooms, 2026-12-12 (source: Commander)
- [M] Drift guardrails 2026-12-12: architecture tests (layering, core purity, structure, pinned three.js hash, test ratchet), pre-commit hook, Claude Code permission rules in .claude/settings.json, CLAUDE.md first-step note; 65 tests (source: Commander)
- [M] Phase C step 3 done 2026-12-11: orbit on O (fly in, then circle the target at a set range in its own frame; works on planets faster than the ship), 59 tests. Phase C complete (source: Roadmap.md)
- [S] Cruise speed cut to 1000 (was 2000) 2026-12-11; normal top speed stays 100; planet orbit speeds unchanged (source: Commander)
- [M] Phase C step 2 done 2026-12-11: fly-to autopilot on G (align, cruise, match the target's velocity, stop above the surface and hold station, any manual input cancels), 52 tests (source: Roadmap.md)
- [M] Audit follow-ups done 2026-12-11: three.js vendored into space/vendor (verified identical to npm 0.160.0), planets and star are solid (ship stops 20 units above the surface and slides), 41 tests (source: Commander)
- [S] Code audit 2026-12-11: eslint clean (2 cosmetic warnings), no secrets, golden test freezing generator v1, Code-Notes.md rewritten for space/, 38 tests (source: Commander)
- [S] Controls locked down 2026-12-11: space/CONTROLS.md plus 12 input-level tests (A/D turn vs strafe, right-drag steer, left-drag look, click pick, keys, speeds), 36 tests total. Commander reported A/D only strafing; could not reproduce in headless Chrome (source: Commander)
- [S] Phase C step 1 done 2026-12-11: target selection (click or T, Esc clears), bracket with off-screen edge marker, range and bearing on the HUD, 24 tests (source: Roadmap.md)
- [S] Removed the unused old Snake game files (index.html, snake.js, leaderboard, images, notes.md) 2026-12-11; still in git history (source: Commander)
- [M] Star system built 2026-12-11: star at the centre (type sets colour and brightness), six planets on circular rails, time warp on , and . (world only), HUD readouts, 21 tests. Direction set by Commander: one system loaded at a time, not an EVE clone (source: Commander)
- [S] Speeds set 2026-12-11: normal top speed 100, cruise 2000, hard cap restored (the old 34 quirk is gone). Thrust scaled 3.33x so acceleration time is unchanged (source: Commander)
- [M] Roadmap Phase A done 2026-12-11: modules, fixed timestep, sim clock, seeded streams, 13 tests (source: Roadmap.md)
- [S] Real-time decided 2026-12-11: the game flies in real time. Turns may return later only as a pause-and-plan layer for colonies or combat, if wanted (source: Commander)
- [S] Prototype navigation reworked 2026-12-11: W/S thrust and reverse, A/D strafe, arrows and drag to turn and look, all with smoothing, glide on release, slide along the edge of space (source: Commander)
- [S] Turn model decided 2026-12-11: MVP moves the ship a fixed jump per turn (option A). Variable distance with thrust (option B) is wanted later (source: Commander)
- [S] Q12 decided 2026-12-11: tech stack is three.js (WebGL) (source: Commander)
- [S] Q15 decided 2026-12-09: the repo stays public (source: Commander)
- [S] Re-normalized unit vectors and fixed pole-bunching in pellet placement (commit 872e5fd) (source: Code-Notes.md)
- [S] Added a project README note, crediting upstream and keeping the MIT notice (commit a288a6a) (source: Roadmap.md)
- [S] Fixed leftover merge-conflict markers at the end of index.html (commit 8b04638) (source: Brief.md)
- [S] Updated Roadmap.md and Spec.md: marked analytics removal done and pointed Open-Questions references to this backlog (source: Roadmap.md)
- [S] Refreshed Code-Notes.md to master a5e2ea7 and dropped Open-Questions references (source: Code-Notes.md)
- [S] Removed inherited analytics, reCAPTCHA, and server leaderboard calls (commit a5e2ea7) (source: Brief.md)
