# SnakeSim Backlog
Updated: 2026-12-15

Sizes and rules: Process.md. S one sitting, M one session, L to be split first.

## Epics
| Epic | Goal |
|---|---|
| GEN | Generate many systems from canon rules |
| GAL | Galaxy and travel between systems |
| FAC | Factions and claiming |
| ANOM | Discover, scan and claim rare worlds |
| ECO | Resources, research, favour, colonies |
| FLY | Flight and navigation |
| UI | Screens and readouts |
| SCI | Science fidelity |

## Now (next up, in order)
**Start here next session (the Commander will say just "continue"):** generator v3, **stage 7: white dwarfs and red giants** (and brown dwarfs). Stage 6 is finished 2026-12-15: five Exotic kinds built (Super-puff, Iron, Stripped core, Steam, Hycean; Hycean only round M and K); Helium and Eyeball were dropped by the Commander (only theories); the Exotic family stays because planetary resources need it. Exotic systems 3.96 %, food worlds 41.86 % over seeds 1 to 20,000. First step, and do only this: read `Generation-Rules.md` ("Which worlds each star can have" and "Stars and combinations"), Science-Audit G5 and the Backlog item on sourced zones for white dwarfs and brown dwarfs. Then research the sources (arXiv or Crossref, never from memory; log each in Credits.md): habitable zone, temperatures and snow lines for white dwarfs, brown dwarfs and red giants; which planets survive; how common they are. Write a proposed rule in Generation-Rules.md, ask the Commander for his yes, and only then build. Plan row: white dwarf = a few survivors (barren, ice, Iron, Stripped core, sometimes a gas giant); red giant = Lava and Stripped core close in, thawing ice worlds and giants far out; brown dwarf = a few small barren or ice worlds. Rules that still hold: generator changes need his yes first (golden test, food-world drop); recount after each piece (food worlds 41.86 %, exotic systems 3.96 %, exotic resource systems 13.8 %); run /code-review at low after each feature; check anything the player can see in a browser (he has not yet looked at the Steam world, seed 319 Planet 1; Stripped core, seed 212; Iron, seed 2804; Super-puff, seed 517; Hycean, seeds 424, 516, 647, 865, all Planet 1; sub-Neptune, seed 1234). Still open and not to be done unless he says: sub-Neptune spin and flattening; whether to bump GENERATOR_VERSION; A stars at 15.7 % against 20 %. One small step at a time, plain words, ask before changing code.
- [ ] [L] GEN: generator v3, stage 6 (exotic worlds), split 2026-12-15. Diamond waits for stage 8 (neutron stars only); Iron and Stripped core round white dwarfs and red giants wait for stage 7; Eyeball needs a day and night look (plan item 4) or an approved plain one
  - [x] [S] 6a: odds decided 2026-12-15 (6 systems in 100 with an ordinary star, separate roll, starting split in Generation-Rules.md); Super-puff and Iron rules decided the same day; the rest still open
  - [x] [S] 6b: Super-puff and Iron size and mass rules in `core/config.js` with tests, not generated, 2026-12-15. Reading Zeng et al. in full showed the Iron radius fit is valid only to core mass fraction 0.4; the Commander chose a blend to the paper's pure-iron column (Generation-Rules.md)
  - [x] [M] 6c: Super-puff generated 2026-12-15 (stream `exotic/v3`, 6 in 100 roll an exotic, Super-puff 1 of 6, second planet inside the snow line, never with a sub-Neptune). Seeds 1 to 20,000: 112 systems, food worlds 42.0 % to 41.9 %, golden seeds unchanged, tests 164. Seen in a browser, seed 517
  - [x] [M] 6d: Iron generated 2026-12-15 (innermost; food worlds 41.98 % over seeds 1 to 20,000, 217 systems; golden seeds unchanged; seen in a browser, seed 2804)
  - [x] [M] 6e: Stripped core researched and built 2026-12-15 (mass 10 to 40 Earths, density 5.5, innermost and very close in; food worlds 41.94 %, 203 systems; golden seeds unchanged)
  - [x] [M] 6f: Steam researched and built 2026-12-15 (GJ 9827 d; mass 2 to 9 Earths, density 2.0 to 2.8, first planet at 450 to 700 K; food worlds 41.95 %, 82 systems; golden seeds unchanged)
  - [x] [M] 6g-Hycean: researched and built 2026-12-15 (Madhusudhan et al. 2021; disputed class; M and K only, Commander; mass 2 to 10 Earths, Teq 250 to 430 K, first planet; food worlds 41.92 %, 70 systems; golden seeds unchanged)
  - [x] [S] 6g-Helium: researched 2026-12-15, then DROPPED by the Commander (only a theory); research kept in Generation-Rules.md
  - [x] [S] 6g-Eyeball: dropped 2026-12-15 by the Commander, with Helium; their weights were removed from `CONFIG.EXOTIC.weights` (exotic systems 3.96 %, food worlds 41.86 %, over seeds 1 to 20,000). Stage 6 is finished apart from Diamond (stage 8) and the white dwarf and red giant rows (stage 7)
- [x] [L] GEN: generator v3, stage 5 (sub-Neptunes), split 2026-12-15, done 2026-12-15. Stages 3 (moons) and 4 (rings) done 2026-12-14
  - [x] [S] 5a: size and mass rule in `CONFIG.SUBNEPTUNE` and `subNeptuneMass`, with tests; not generated, golden test unchanged
  - [x] [S] 5b: decided 2026-12-15: G, K, F 1 in 5, M 2 in 5, A as F, at most one per system; moons by the existing solid-world rule (Generation-Rules.md)
  - [x] [S] 5c: the `subneptune` type in `TYPES`, with the ice giant paint (paler, hazier) and the ice giant's air values, 2026-12-15
  - [x] [M] 5d: generated 2026-12-15: own roll stream, innermost planet inside the snow line, size and mass from the rule. The home system did not move; the golden line for seed 1234 and the sim test's type check were updated with the Commander's yes
  - [x] [S] 5e: recount 2026-12-15, seeds 1 to 20,000: exotics 13.8 % (was 13.9), food worlds 42.0 % (was 40.9). Sub-Neptunes: M 40.2 %, K 19.6 %, G 22.1 %, F 22.7 %, A 15.7 % of 115 (decided 40 and 20)

## Science fix plan (from the 2026-12-13 audit; approved by the Commander)
Work counts are Claude's estimates. One stage at a time, in this order. Findings: Science-Audit.md, section D.
1. [x] Quick fixes, 2026-12-13: belt rocks orbit; giant moons follow the planet's tilt; orbit speed capped at 200 km/s (not round the star); old notes corrected
2. [x] True orbits, 2026-12-13: the autopilot always circles the body's centre, as steep as the angle it arrives from. Left over: on a near-polar orbit the nose swings round quickly at two points, because the ship cannot pitch past straight up
3. [ ] Generator v3, before any saves exist: gas giant size tied to mass; published habitable zone; no moons on close-in planets; lighter moon systems; stable spacing. Moves the home system and updates the golden test: ask first
   Added by the second audit (Science-Audit.md, section E): sub-Neptunes, more small planets round M stars (fewer giants was dropped 2026-12-14). Stage 3 waits for Generation-Rules.md (canon) to be settled with the Commander
4. [ ] Planet climates: tidally locked worlds get a day and a night side; tilted worlds get ice where it belongs. Research first and show the Commander before painting
5. [ ] Looks: done 2026-12-13: ice moon looks, real star colours, eclipses, and a nebula sky (a Milky Way was built and removed). Left: a source for desert worlds. Ice moon looks judged fine in play

Choices rather than fixes (advice, each still needs a yes): gravity, drag and acceleration wait for the gravity discussion; keep faster orbiting, unfading light and space dust and record them as approved; elliptical orbits, seasons and double stars later.

## Science gaps (tag: SCIENCE-GAP)
Places that still fall short of the science rule. Details in Science-Audit.md.
- [SCIENCE-GAP] Departures to approve or fix: flight model, no gravity on the ship, faster orbiting, lighting (Science-Audit.md, section B)
- [SCIENCE-GAP] Simplifications: circular orbits, no seasons, one atmosphere-free temperature, planet counts and type weights are game choices (Science-Audit.md, section C)

## Next
- [L] GEN: generator v3 from the canon rules, with the audit fixes (source: Commander). Order approved 2026-12-13, one session each, sources read before each: 1 planets (number, spacing, similar sizes, habitable zone); 2 gas giants (odds, size from mass); 3 moons; 4 rings; 5 sub-Neptunes; 6 exotic worlds; 7 brown dwarfs, white dwarfs, red giants and the How common roll; 8 O and B giants, neutron stars; 9 pairs, then triples. Stages that move the home system need a yes for the golden test
- [S] GEN: add an Exotic family of worlds, each with its own name (source: Commander)
- [M] ANOM: design what each of the three choices changes: Exploit, Study, Share (names decided 2026-12-13) (source: Commander)
- [M] ANOM: "PLANETARY ANOMALY" red alert in the system list; type reads Unknown until scanned (source: Commander)
- [S] ANOM: orbit limits on anomaly worlds: High, then Medium, then Low (changes controls: record in CONTROLS.md) (source: Commander)
- [M] ANOM: brown and blue shifting cloud cover that draws back after the first scan (source: Commander)
- [M] ANOM: Planetary Scan button and 5 to 15 second scan animation (source: Commander)
- [M] ANOM: a surface for each rare world (source: Commander)
- [M] ANOM: ancient lore shown on first arrival (source: Commander)
- [M] FAC: claim a world for your faction (source: Commander)
- [S] FAC: choose one of the five factions at New Game (source: Commander)
- [S] SCI: decide what asteroid belts do in play, after their own science audit (source: Commander)
- [M] FLY: locked-in travel, heading lock and waypoints, per Waypoints-Spec.md; manual cruise stays (source: Commander)
- [M] FLY: warp steers around bodies; research later makes it faster (source: Commander)
- [M] FLY: Fly to steers around planets and moons (source: Claude, accepted)
- [S] UI: Details window: editable planet name once controlled, scanning (source: Commander)
- [M] ECO: resource web, simple and lined up with planet types (source: Commander)

## Later
- [S] ECO: food is a needed resource, so planets that offer it must be findable (source: Commander)
- [L] GAL: galaxy and star-to-star travel by naturally occurring wormholes that can be kept stable and locked; canon in Generation-Rules.md (source: Commander)
- [L] FAC: faction lore, differences and dealings; sky colours show who holds a system (source: Commander)
- [L] ECO: research, faction favour, colonies (source: Commander)
- [L] ECO: choose the core gameplay loop, then build the first one (source: Roadmap.md)
- [L] UI: title screen with settings, New Game and Load Game; a new game starts in a space station; saves (source: Commander)
- [M] UI: space stations around planets and sometimes moons (source: Commander)
- [L] FLY: gravity on the ship, after the gravity discussion (source: Commander)
- [L] FLY: bigger ships, earned through research (source: Commander)
- [M] FLY: research lets the ship drop out of warp early (source: Commander)
- [L] GEN: comets, rogue planets, Lagrange points as battle sites (source: Commander)
- [L] GEN: black holes, once there is travel between stars (source: Claude, accepted)
- [L] FLY: landing on planets (source: Commander)
- [S] SCI: orbital floor for the star, set by heat
- [S] UI: planet names, elliptical orbits (source: Roadmap.md)
- [S] UI: camera "look at" the selected body; needs a yes (source: Claude)
- [M] UI: player's guide to the controls, from CONTROLS.md (source: Claude, accepted)
- [M] UI: About or Notes screen that lists the studies the game relies on, with authors, titles and links, from Credits.md, so players can read them and the scientists get their credit (source: Commander, 2026-12-15)
- [S] SCI: fill the gaps in Credits.md: the older sources named in Generation-Rules.md and Science-Audit.md that are not yet looked up (Morris & Thorne 1988, Zeng et al. 2019, the ESA page) (source: Claude)

### Galaxy, wormholes and territory (added 2026-12-14)
- [M] GAL: wormhole placement and count; canon in Generation-Rules.md (source: Commander)
- [M] UI: blinking wormhole lights (source: Commander)
- [M] UI: wormholes in the System List with "Jump to" (source: Commander)
- [L] FAC: territories, Home and HUB systems, obvious borders (source: Commander)
- [M] ECO: claim systems for resources. Split decided: 800 per faction and 4,000 unclaimed at 8,000 systems (source: Commander)
- [L] FAC: settle tied systems: fight, buy, steal or abandon; canon in Factions.md (source: Commander)
- [L] FAC: world quest system, with mission quests and espionage (source: Commander)
- [L] GAL: some systems connect to several others, done when the galaxy connections are generated (source: Commander)
- [S] GAL: reference for linking systems: cluster, connect every system with a spanning tree, add bridges between clusters and a few shortcuts, never more than 6 links on a system (source: Google, via chat)
- [M] GAL: faction-held systems named from the holder's list, none used twice (source: Commander)
- [M] GAL: guarantee every world type exists in the final 8,000 systems (decided 2026-12-15, how it works is open). Needs: the full list of types, with expected counts at 8,000 (Utopia about 11, each of the rarest exotics about 32); a rule that tops up any type that comes out at zero, such as forcing the rare type into a set system, without moving the percentages or breaking the frozen generator; a test that checks the final galaxy. Depends on the galaxy layer and on every exotic kind being built (stage 6 to 8) (source: Commander)
- [L] GAL: five faction name lists of about 8,000 each, about 40,000 names (source: Commander)
- [S] GAL: designation for unclaimed systems from a naming source that is actually used, replacing "SS". The current SS-0000 to SS-9999 hash repeats (seeds 1 to 8,000 give 5,835 distinct names) (source: Commander)
- [M] UI: jump transition that covers loading the next system, at least 5 seconds (source: Commander)
- [S] UI: show on the system map that wormholes are far above or below the plane; seen from above they would look among the planets (source: Claude)
- [S] FLY: the nose stops at about 83 degrees up or down; check flying to and facing a wormhole nearly overhead (source: Claude)
- [S] GAL: save world time, which starts at 0 each game; audit G9 (source: Claude)
- [M] FAC: whether and how non-player factions claim or expand; audit G8 (source: Claude)
- [L] FAC: ways to claim a planet: first contact, military conquest, negotiation, colony operations, theft, possibly more; canon in Factions.md (source: Commander)
- [M] FAC: system ownership from claimed planets and moons (source: Commander)
- [M] FAC: claim a system by its star: a short period of stellar research and patrolling; "stellar observation" for systems with no planets, part of the research tree (source: Commander)

### Other audit gaps (added 2026-12-14; Science-Audit.md, section G)
- [S] UI: check planet orbit lines and belt rocks for jitter. They hold large coordinates in 32-bit. Inferred from the code, not reproduced (source: Claude)
- [S] UI: rings throw a shadow on their planet, as Saturn's do (source: Claude)
- [S] GEN: playable edge (160 AU) against the outer planet limit of massive stars and wide pairs; G3 (source: Claude)
- [M] FLY: per-star orbital floor and speed cap, needed before neutron stars; G4. Goes with the star's floor under Later (source: Claude)
- [M] GEN: sourced habitable zones, temperatures and snow lines for white dwarfs, brown dwarfs and others, before generator stage 7; G5 (source: Claude)
- [S] FLY: what the ship does at rings; G6 (source: Claude)
- [S] GEN: sub-Neptune look and spin: check the paint in a browser; spin is treated as a rocky world's, not a giant's; the air uses the ice giant's values (source: Claude)
- [x] GEN: exotics recounted after generator stage 2, 2026-12-14: 13.9 % of seeds 1 to 20,000, unchanged; food worlds 40.9 %, unchanged (source: Claude)
- [S] SCI: clearer names than "stage" for the science fix plan and generator v3 (proposal owed); G10 (source: Claude)

## Chores
- [M] Audit follow-ups: decide on CI (recommend none); throttle the HUD; touch targeting, including long-press for the menu (source: audit)
- [S] Commander to judge in play: eclipses (when one happens), tilted moons, slanted orbits (source: Commander)
- [S] Delete the two old codex branches in the GitHub web UI under Branches (Commander said yes 2026-12-11; the session's proxy blocked it) (source: Commander)

- [S] Q18: Does a game end, and does anything carry over to the next galaxy (rogue-lite)? (source: Commander; Brief.md, Philosophy)
- [x] [S] Q19: How many systems does a galaxy hold? Decided 2026-12-15: 8,000 at most (roughly EVE's size), same percentages (source: Commander)
- [S] Q20: Multiplayer, perhaps one day (source: Commander)

## In Progress

## Open Questions
- [S] Autopilot and cruise speeds, and reaching top speed in about a second (source: Commander)
- [M] Q5: How deep are colonies (a claim, or a MoO2-style economy)? (source: Brief.md)
- [M] Q6: Combat style (tactical screen, automatic, pause-and-plan)? (source: Brief.md)
- [M] Q7: One fixed ship, or ship design? (source: Brief.md)
- [S] Q8: Is there tech and research? (source: Brief.md)
- [S] Q9: Are there aliens beyond the five factions, and how do factions deal with each other? (source: Brief.md)
- [S] Q11: What does winning look like? (source: Brief.md)
- [S] Q13: Platforms: browser only, or keep phone controls? (source: Brief.md)
- [S] Q14: A leaderboard of our own later? (source: Brief.md)
- [S] Q16: Art, names and lore: stand alone, or link to RetroStellar or the story projects? (source: Brief.md)
- [S] Q17: Hosting (GitHub Pages or elsewhere)? (source: Brief.md)

## Recently Done
- [M] FAC: faction source lore copied into factions/ from RetroStellar and Story Writer, not yet reconciled, 2026-12-13 (source: Commander)
- [M] GEN: generator v3 stage 4, rings, 2026-12-14: every giant past the snow line has them, 1 in 4 bright like Saturn's; faint ones are listed in Details but not drawn. No planet or moon changed (source: Commander)
- [M] GEN: generator v3 stage 1, 2026-12-13: published habitable zone, planet counts, Hill-radius spacing, similar sizes, first planet farther out so food can be found. New home system, seed 42283 (source: Commander)
- [S] UI: "Home" button, back to the home system, 2026-12-13 (source: Commander)
- [M] GEN: stage 0, any system opens from the web address (?seed=123), 2026-12-13 (source: Claude, accepted)
- [S] GEN: canon settled, apart from asteroid belts: the split inside each How common level, 2026-12-13 (source: Commander)
- [M] GEN: how common things are (bent for play) and which worlds each star can have, 2026-12-13 (source: Commander)
- [M] GEN: star kinds and groups settled, 2026-12-13: brown dwarfs, white dwarfs, red giants, O and B giants, neutron stars and pulsars, pairs (both kinds), triples; black holes later (source: Commander)
- [M] GEN: new worlds settled, 2026-12-13: Sub-Neptune (ordinary); Super-puff, Iron, Stripped core, Diamond, Steam, Hycean, Helium, Eyeball (Exotic); Rogue later; no Coreless (source: Commander)
- [M] Project documents brought up to date for a many-system game; Process.md and Factions.md added; backlog arranged by epic and size; player joins one of the five factions, 2026-12-13 (source: Commander)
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
