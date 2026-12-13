# SnakeSim Backlog
Updated: 2026-12-13

## Now (next up, in order)
The star system rebuild was built 2026-12-12 (generator v2, scale B). Next: the Commander flies it and says what is wrong or missing.
- [S] Decide what asteroid belts do in play; today they are scenery plus one large asteroid (source: Commander)

## Science fix plan (from the 2026-12-13 audit; approved by the Commander)
Work counts are Claude's estimates. One stage at a time, in this order. Findings: Science-Audit.md, section D.
1. [x] Quick fixes, 2026-12-13: belt rocks orbit; giant moons follow the planet's tilt; orbit speed capped at 200 km/s (not round the star); old notes corrected
2. [x] True orbits, 2026-12-13: the autopilot always circles the body's centre, as steep as the angle it arrives from. Left over: on a near-polar orbit the nose swings round quickly at two points, because the ship cannot pitch past straight up
3. [ ] Generator v3, before any saves exist: gas giant size tied to mass; published habitable zone; no moons on close-in planets; lighter moon systems; stable spacing. Moves the home system and updates the golden test: ask first
   Added by the second audit (Science-Audit.md, section E): sub-Neptunes, more small planets round M stars, fewer giants. Stage 3 waits for Generation-Rules.md (canon) to be settled with the Commander
4. [ ] Planet climates: tidally locked worlds get a day and a night side; tilted worlds get ice where it belongs. Research first and show the Commander before painting
5. [ ] Looks: done 2026-12-13: ice moon looks, real star colours, eclipses, and a nebula sky (a Milky Way was built and removed). Left: a source for desert worlds. Ice moon looks judged fine in play

Choices rather than fixes (advice, each still needs a yes): gravity, drag and acceleration wait for the gravity discussion; keep faster orbiting, unfading light and space dust and record them as approved; elliptical orbits, seasons and double stars later.

## Science gaps (tag: SCIENCE-GAP)
Places that still fall short of the science rule. Details in Science-Audit.md.
- [SCIENCE-GAP] Departures to approve or fix: flight model, no gravity on the ship, faster orbiting, lighting (Science-Audit.md, section B)
- [SCIENCE-GAP] Simplifications: circular orbits, no seasons, one atmosphere-free temperature, planet counts and type weights are game choices (Science-Audit.md, section C)

## Next
- [M] Locked-in travel (normal or cruise speed), heading lock and waypoints, per Waypoints-Spec.md; manual cruise stays (source: Commander, 2026-12-12)
- [M] Warp: built 2026-12-12; at scale B it is timed (1 AU in about 45 s, never over 5 minutes). Later: research makes it faster. Open: steer around bodies instead of passing through them (source: Commander)
- [S] Details window: type, size, mass, gravity, distance, period, temperature, zone, moons, resources. Still to come: editable planet name once controlled, scanning (source: Commander)
- [M] Resource web: how the resources combine; keep it simple but lined up with the planet types (source: Commander, 2026-12-12)
- [S] System list: built 2026-12-12 (L or the button); moons, stations and waypoints are to appear in it as they are built (source: Claude, accepted 2026-12-12)
- [M] Fly to steers around planets and moons in the way; today it flies a straight line (source: Claude, accepted 2026-12-12)
- [M] Space stations around planets, sometimes moons, selectable with Fly to and orbit (source: Commander)

## Later
- [L] Factions: a real part of the game (Commander, 2026-12-13). Sky colours should then show who holds a system, as EVE Online's backgrounds mark its regions (source: Commander)
- [L] Title screen with settings, New Game and Load Game; a new game then starts in a space station (source: Commander, 2026-12-13)
- [S] Orbital floor for the star, set by heat (Parker Solar Probe is the real record)
- [L] Bigger ships, earned through research (source: Commander, 2026-12-12)
- [M] Research technology: drop out of warp early. Until the player earns it, warp is a direct shot (source: Commander, 2026-12-12)
New ideas go here until the star system is done.
- [L] Comets, rogue planets, Lagrange points as battle sites (source: Commander)
- [L] Landing on planets (source: Commander)
- [L] Roadmap phases: planet orbit screen, galaxy and star-to-star travel, choose the core gameplay loop, first gameplay loop, saves and hosting (source: Roadmap.md)
- [S] Planet names, elliptical orbits, spawn and scale check by flying it (source: Roadmap.md)
- [S] Camera "look at" the selected body; proposed, needs a yes (source: Claude)
- [M] Player's game guide for the controls, from CONTROLS.md (source: Claude, accepted 2026-12-12)

## Chores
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
- [S] Science audit, second pass (planet options and star balance), and the system list: title line removed, columns sort on click, 2026-12-13 (source: Commander)
- [M] HUD order formalized (system, star, planets, faction, target) and the system list put in columns (type, zone, size in Earths, range), 2026-12-13. Factions named in core/lore.js, invented by design (source: Commander)
- [M] Subtle nebula sky in place of the Milky Way, 2026-12-13; brightness judged good in play, as is the home star's colour; faction colours come with factions (source: Commander)
- [S] "Orbit tilt" line in Details for planets, moons and the asteroid, naming what it is measured from, 2026-12-13 (source: Commander)
- [S] Orbit tilts from research, ranges approved by the Commander, 2026-12-13: Orbit-Tilts.md. Same planets per seed; only the angles changed (source: Commander)
- [S] Utopia world painted, 2026-12-13: checked in a sample render only, as the home system has none (source: Commander)
- [M] Surfaces for all planet, moon and asteroid types, 2026-12-13. The Utopia look was approved the same day (see Now); planet surfaces judged fine in play (source: Commander)
- [S] Gas and ice giants flattened by their spin, 2026-12-13 (source: Commander)
- [S] Spin and axial tilt, tidal locking, shown in Details, 2026-12-13. Gravity on the ship and 3D mountains deferred (source: Commander)
- [M] Painted surface for the temperate home planet, 2026-12-13. Next: the Commander judges the look and frame rate, then the other planet types (source: Commander)
- [M] System map, first version: M or the Map button, true scale with zoom, console panel with Details and orders, 2026-12-13. Next: the Commander tries it and says what to change (source: Commander)
- [S] Orbiting slowed: an Earth-size Low orbit takes 15 minutes (was 10), 2026-12-13 (source: Commander)
- [S] One speed line in the HUD (the against-the-star line is gone); red "Entering warp..." and "Leaving warp..." messages, 2026-12-13 (source: Commander)
- [S] Normal top speed 200 km/s (was 100 units/s, about 6,000 km/s) and speed shown in km/s, 2026-12-13 (source: Commander)
- [S] Time speed-up (, and .) removed; a game starts in Low orbit of the home planet, 2026-12-13 (source: Commander)
- [M] The ship moves with the body whose sphere of influence it is in; speed is measured against it, with the speed against the star underneath, 2026-12-13 (source: Commander)
- [S] O and the Orbit items warp first when the target is over 10,000 units away, 2026-12-12 (source: Commander). Fly to and G did too until the Commander made them cruise only, the same day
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
