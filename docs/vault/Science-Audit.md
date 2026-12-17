# Science audit
2026-12-12. Where the game departs from real science.

**Re-read against the code, 2026-12-16 (end of generator v3).** Checked: sections B (#20, #22), C, D (D1, D2, D7, D9, D13, D14), E, G and the moon rules, against `core/` and the `render/` shaders. Not re-checked: D3, D4, D5, D8, D10, D11, and whether `Credits.md` holds every study used in stages 3 to 8. Updated below: sections D, E and G. The one real gap left is **G4** (orbit speed round a pulsar), which needs the Commander's decision. Section letters: the moons audit is now H (it was a second G).

## A. The star system gaps: fixed in generator v2 (2026-12-12)
The audit found 16: no distance scale, wrong sizes, stars too alike and too evenly mixed, the same layout around every star, gas giants and rocky planets on the wrong side of the snow line, two planet types, no moons or belts, and gravity that did not agree with itself. All are addressed by the rebuild at scale B (1 AU = 2,500,000 units). Tests in `space/tests/sim.test.js` hold the main ones.

## B. Deliberate departures: each needs the Commander's yes, or a fix
The science rule says a departure must be chosen and recorded. Only warp is approved so far.

| # | Departure | Detail |
|---|---|---|
| 17 | Faster than light | Warp only (approved, below). Normal flight and cruise are slower than light: 0.07 % (200 km/s, about the Parker Solar Probe's record 192 km/s) and 10 %. Still unreal: cruise speed, and accelerating to these speeds in about a second. |
| 18 | Flight model | The ship slows when you let go, has a top speed, and in cruise goes where the nose points. In real space it would coast. |
| 19 | No gravity on the ship | Orbits and station keeping are flown by the autopilot under power. |
| 20 | Faster orbiting | Planets and moons move in real time. The ship circles 5.87 x faster than real gravity would (never over the ship's top speed of 200 km/s, except round the star, where a Low orbit reaches about 2,500 km/s), so a Low orbit of an Earth-size world takes 15 minutes instead of 88 (Commander, 2026-12-13). |
| 21 | Lighting | Starlight does not fade with distance, so far planets stay visible. |
| 22 | Star colours and lighting | Star colours follow Harre & Heller 2021 (fixed 2026-12-13), and tint the starlight. Still a departure: all stars light planets equally strongly. Partly out of date (2026-12-16): planets round both stars of a pair are also lit by a second light scaled by the stars' brightness ratio (Generation-Rules.md, pairs and triples); the rest is unchanged and not re-checked in `render/view.js`. |
| 23 | Reference frame | Inside a sphere of influence (Laplace, d x (m/M)^0.4) the ship is carried with that body and flying is measured against it, as mission design does (patched conics). Simplified: gravity still does not pull the ship, so a ship at rest hangs beside the planet instead of falling. |
| 24 | Genesis | The one system with a Sun-like star and three large Utopia worlds in its habitable zone (Invented; Commander, 2026-12-16; Generation-Rules.md, Genesis). Utopia itself is already Invented; this adds a rare find with no real-world basis. The three worlds sit about 12 mutual Hill radii apart (not 30) so they fit the zone. |

**Approved 2026-12-13 (Commander): the nebula sky** (Sky.md). Real nebula colours, far brighter than the eye would see and placed for looks; no Milky Way.

**Approved 2026-12-12 (Commander): faster-than-light travel.** It is a game, so the ship needs a "warp" concept to cover distances in game time. Scientific basis: the Alcubierre warp metric (1994), a solution in general relativity that needs exotic negative energy and has never been shown to be possible (from Claude's general knowledge; paper: https://arxiv.org/abs/gr-qc/0009013). First version built 2026-12-12. Warp cannot be stopped from inside (Commander, 2026-12-12), in line with the horizon problem: an observer in the ship cannot create or control a warp bubble on demand (Alcubierre and Lobo, "Warp drive basics", https://arxiv.org/abs/2103.05610). Departures: our ship still starts the bubble itself, and a later technology will let it drop out. Two further game choices in it: planets and stars stay clearly visible from inside the bubble (only the screen edges distort), and the ship passes through anything in the way.

## C. Smaller simplifications
- Orbits are perfect circles. Their tilts follow Orbit-Tilts.md. Planets spin and tilt (Spin-and-Tilt.md), giants are flattened, but there are no seasons.
- Temperature assumes one reflectiveness for every world and no atmosphere.
- The odds of gas giants and of each living world, moon counts and where the first planet sits are game choices. Planet counts, spacing and size likeness follow Generation-Rules.md, with its approved departures.
- Rocky mass uses radius^3.7 (Zeng et al. 2016, from Claude's general knowledge).
- The snow line is scaled by brightness only; the habitable zone also by the star's temperature.
- The orbit ring names (LEO, GPS, GEO) use Earth's proportions for every body.

## D. Audit of 2026-12-13
Measured over 20,000 generated systems; the plan to fix them is in Backlog.md. Points 1, 2, 3, 5 and 9 rest partly on Claude's general knowledge.

| # | Finding | State |
|---|---|---|
| D1 | 71 % of living worlds keep one face to the star but are painted with latitude climate bands | Open, stage 4 |
| D2 | 60 % of the rotating living worlds are tilted 54 to 126 degrees (poles get more yearly sun than the equator) but have polar ice | Open, stage 4 |
| D3 | Giant planets lean up to 30 degrees but their moons orbited nearly flat | Fixed 2026-12-13: they circle over the planet's equator |
| D4 | The asteroid belt's rocks stood still | Fixed 2026-12-13: each goes round at its Kepler rate |
| D5 | Orbiting from above or below circled a point that was not the planet's centre | Fixed 2026-12-13: every orbit is centred on the body |
| D6 | Gas giant mass and size are rolled separately (0.18 to 6.6 g/cm^3; Jupiter 1.33, Saturn 0.69) | Fixed 2026-12-14: size follows mass (Chen & Kipping 2017, pinned to Jupiter, +/-5 %). Simplified: heat from a near star, which puffs giants up, is left out |
| D7 | Habitable zone 0.95 to 1.67 AU was the preprint's; the published paper gives 0.99 to 1.70 AU, and limits depend on star temperature (https://arxiv.org/abs/1301.6674) | Fixed 2026-12-13 (generator v3). A stars use the 7200 K end of the fit |
| D8 | The autopilot circled at up to 459 km/s, above the ship's 200 km/s | Fixed 2026-12-13, except round the star |
| D9 | 24 % of planets with moons are close enough to be locked to the star, where tides would likely have removed them | Fixed 2026-12-14: locked planets have no moons. Simplified: one lock line for all (Generation-Rules.md, Moons) |
| D10 | Every ice world has Europa's cracked shell, which needs tidal heating | Fixed 2026-12-13: only ice moons close to a giant are cracked |
| D11 | No eclipses or shadows; no Milky Way | Eclipses fixed 2026-12-13. Milky Way built, then removed: the Commander chose a nebula sky (Sky.md) |
| D12 | No double stars; 0.1 % of neighbouring planets too close to be stable; 0.7 % of giants with moon systems over five times heavier than the usual 1 in 10,000 (Canup & Ward 2006) | Spacing fixed 2026-12-13 (mutual Hill radii); moon weight fixed 2026-12-14. Double and triple stars built 2026-12-15 (generator v3, pairs and triples) |
| D13 | Space dust specks exist only to show motion | A game choice, awaiting a yes |
| D14 | Desert worlds' look has no checked source | Open, stage 5 |

## E. Audit of 2026-12-13, second pass: planet options and star balance
Asked by the Commander before other systems are generated. Game figures are measured over 20,000 generated systems. Read: `core/` (not rng.js and world.js beyond their use), `render/view.js`, `surface-kinds.js`. Not re-read: `surface.js`, `nebula.js`, the `ui/` files and `main.js`. The asteroid belt gets its own audit.

**What existed when this was written (2026-12-13).** Lava, barren, toxic, desert, temperate, jungle, ocean, utopia, ice, ice giant, gas giant, asteroid. There was no "exotic" type ("exotics" is only a resource). Since then (2026-12-15) sub-Neptune and the Exotic kinds Super-puff, Iron, Stripped core, Steam, Hycean and Diamond are built. Utopia is 0.04 % of planets, about 1 system in 400, never round M or A stars. Star types drive planet count, giant odds, living-world odds and every zone.

**Star mix.** M 76 %, K 14 %, G 6 %, F 3 %, A 0.5 %: already the real proportions, so most random systems are red dwarfs. Changing that for play is a departure that needs a yes.

| # | Finding | State |
|---|---|---|
| E1 | No sub-Neptunes. Only 1.4 % of planets are 2 to 3.5 Earth radii and none 4.5 to 9, though 2 to 3 Earths is one of the two main groups of close-in small planets (radius gap at 1.5 to 2) | Fixed 2026-12-15: sub-Neptunes built (generator v3 stage 5; `BY_STAR[..].subneptune`, `CONFIG.SUBNEPTUNE`) |
| E2 | M stars get fewer planets than G stars (6.0 against 7.0). Surveys find about 3.5 times more small close-in planets round M than round F, G and K (Mulders 2015, read second hand) | Fixed 2026-12-13: M gets 5 to 9 planets, G and K 4 to 8 (`planets.js`) |
| E3 | Giant planets far too common: chance per system M 8, K 20, G 35, F 50, A 65 %. Johnson 2010: about 3 % (M) to 14 % (A) | Kept 2026-12-14 as an approved departure. Johnson counts only giants within 2.5 AU, so "far too common" overstated it (Generation-Rules.md) |
| E4 | Missing kinds of star: white dwarfs, red giants, O and B (brown dwarfs dropped 2026-12-15), and double or multiple stars (about 27 % of M dwarfs, roughly half of Sun-like stars) | Fixed 2026-12-15: white dwarfs, red giants, pulsars, blue giants, pairs and triples built (generator v3 stages 7, 8 and pairs and triples). Not built: a second star's eclipses |
| E5 | No rings, though all four giants of the Solar System have them (general knowledge) | Fixed 2026-12-14: generator v3 stage 4; faint rings are recorded but not drawn |
| E6 | A giant close to its star is painted like Jupiter | Open (no rule for it found in the code, 2026-12-16) |
| E7 | Night sides get a faint fill light (not recorded before); background stars are random dots | Game choices, awaiting a yes |

Candidates for an "Exotic" type: iron world (candidates seen), stripped giant core (candidates), hycean ocean world (hypothetical, disputed), carbon world (theory only).

Section B still matches the code (re-read 2026-12-16; #22 is partly out of date, see below). Section D's open items are now D1, D2, D13 and D14; D6, D7, D9 and D12 were fixed later.

Sources for E: https://arxiv.org/pdf/1703.10375 (radius gap), https://arxiv.org/pdf/1005.3084 (giants by star mass), https://arxiv.org/pdf/1610.05765 or https://arxiv.org/pdf/1801.08543 (occurrence reviews), https://arxiv.org/pdf/2412.12264 (M dwarf multiples), https://en.wikipedia.org/wiki/List_of_planet_types (exotic candidates).

## F. Wormholes (Commander, 2026-12-13; decided, not built)
Systems are connected by naturally occurring wormholes that can be kept stable and locked.

- Theory: general relativity has traversable wormhole solutions, but they break the usual energy conditions, so need "exotic" matter (Visser 1989, https://arxiv.org/abs/0809.0907, after Morris, Thorne and Yurtsever).
- Natural ones: proposed as possibly formed during Big Bang inflation, and searchable by how they would bend starlight (Cramer et al. 1995, https://arxiv.org/abs/astro-ph/9409051).
- Observed: none. Neither paper reports one.
- **Approved departure:** that they exist, sit in reach of star systems, and can be held stable and locked. The last is game fiction.

Look (2026-12-16, Invented): a dark sphere ringed by 8 blinking lights; no lensing; sizes are game choices because a throat's size is free in the theory (Morris & Thorne 1988, abstract read). The network of links between systems (two-way, connected, 1 to 6 each, mean about 3.1) is Invented too, built 2026-12-16 (Generation-Rules.md, Wormhole network). Both abstracts were read only in part. Read the papers before designing how a wormhole looks or behaves.

## G. Gaps in the plan (2026-12-14)
Found while planning galaxy and faction work. None is built; each is in Backlog.md.

**Approved departure (Commander, 2026-12-14):** wormholes sit past the outermost planet, marked by large, stationary, blinking lights. The lights are invented. That they stay still, when anything there would orbit the star, is Claude's reading of "stationary".

| # | Gap |
|---|---|
| G1 | Claim unit conflicts: Anomaly-Spec.md and the backlog say claim a planet; the 2026-12-14 goal says claim systems. **Settled 2026-12-14:** both; see Factions.md, Claiming |
| G2 | Wormholes go past the most distant planet, but some systems may have no planets (O and B giants are "usually none"). **Settled 2026-12-14:** see Generation-Rules.md, Wormholes |
| G3 | The playable edge is 160 AU. The outer planet limit is 35 AU x star mass, so a 20-Sun star could reach about 700 AU. Wide pairs have the same risk. **Fixed 2026-12-15 (stage 8):** the edge `CONFIG.R` is 1,200 AU |
| G4 | A 1.4-Sun neutron star with today's low-orbit floor and speed-up would give about 50,000 km/s (calculated with a 12 km radius). Needs a per-star floor and speed cap. **Fixed 2026-12-16 for pulsars only (Commander):** every ring round a pulsar is 100,000 km up and the ship circles at its top speed, 200 km/s (`CONFIG.PULSAR_ORBIT_KM`; `orbitRange` and `orbitSpeed` in `core/autopilot.js`; the world marks the star with `orbitMinKm`). Before: no cap for a star and a flat `ORBIT_FLOOR`, about 51,000 km/s (arithmetic, 17 % of light speed). **Departure:** 100,000 km and the 200 km/s cap are game choices, not physics (real speed there is about 1,400 km/s). **Also decided 2026-12-16 (Commander):** Fly to a pulsar stops 20,000 km away (`CONFIG.PULSAR_STOP_KM`), and its right-click menu has one Orbit entry, the 100,000 km ring, still on O. All of this is for pulsars only. **Kept as they are, on purpose:** white dwarfs (by arithmetic about 16,000 km/s in Low orbit) and ordinary stars (about 2,500 km/s). Companion stars are never evolved (a test checks it), so there are no companion pulsars. Not checked in a browser |
| G5 | The habitable zone fit covers 2600 to 7200 K. White dwarfs, red giants and others need sourced zones, temperatures and snow lines before generator stage 7. **Addressed 2026-12-15:** white dwarf (Agol 2011), red giant (Lopez et al. 2005) and the pulsar have cited or labelled zones in `core/science.js`. The red giant's 20 solar radii and 4,500 K are still "general knowledge, not checked" |
| G6 | What the ship does at rings is undecided. Low and tilted orbits can cross them |
| G7 | Stage 2 lowers giant odds, and exotics come only from gas giants and Utopia. Systems with exotics measured 13.9 % of seeds 1 to 20,000; estimated to fall to roughly 8 or 9 %. **Closed 2026-12-14:** the odds stay as built |
| G8 | No rules for how non-player factions claim or expand, or whether they do |
| G9 | World time starts at 0 each game. A persistent galaxy must save it |
| G10 | "Stage" means two things: the science fix plan (1 to 5) and generator v3 (1 to 9). Clearer names are needed |

## Sources
- Star values: Mamajek table, https://www.pas.rochester.edu/~emamajek/EEM_dwarf_UBVIJHK_colors_Teff.txt
- Star numbers: https://www.pas.rochester.edu/~emamajek/memo_star_dens.html (percentages calculated here from its densities for M to A)
- Zones, small planets, giants: see Planet-Types.md
- Sun and Earth sizes, light travel time: standard values, from Claude's general knowledge

## Orbital floors and ship size (Commander, 2026-12-12)
- With air: 20 scale heights, scaled by the planet's gravity. Scale heights: NASA fact sheets (https://nssdc.gsfc.nasa.gov/planetary/factsheet/). Check: SLATS held 167.4 km over Earth using its engine (Guinness World Records). The factor 20 comes from that one case, so other worlds are estimates; Cassini flew about 1,700 km over Saturn, the rule gives 1,190 km.
- Without air: 50 km, the Lunar Reconnaissance Orbiter mapping orbit (https://ntrs.nasa.gov/api/citations/20160008718/downloads/20160008718.pdf).
- Giants are flattened (Spin-and-Tilt.md), but the floor and collisions treat them as a ball as wide as the equator. Not modelled: radiation belts, rings, mountains. The star has no floor yet (heat would set it).
- The ship is a 22 m frigate, 20 % of the space station's 109 m (a game choice; the station figure is from Claude's general knowledge).

## H. Moons audit (2026-12-14, Commander's request; generator v3 stage 3)
No moon outside the Solar System is confirmed (https://arxiv.org/abs/2609.07320, abstract read), so every moon rule rests on the Solar System and on theory. Measured over 20,000 systems with the locked and solid-world rules built.

| Rule | Science | Verdict |
|---|---|---|
| Locked planets: none | Stellar tides remove large moons close in (Barnes & O'Brien 2002, abstract read: shown for giants, no useful limit past 0.6 AU); large moons are unlikely in M dwarf habitable zones (https://arxiv.org/abs/2511.03625, abstract read); impacts close to a star leave weak moon-forming disks (https://arxiv.org/abs/2608.04512, abstract read) | Supported. Simplified: very small moons could survive |
| Large moon on 1 in 6 heavy solid worlds | Elser et al. 2011: 1 in 12, range 1 in 45 to 1 in 4 | Approved boost, inside the range. Newer work leans rarer (review in arXiv:2609.07320, introduction read) |
| Large moons at any planet size | Nakajima et al. 2022 (https://arxiv.org/abs/2312.15050, abstract and results read): rocky planets over 1.6 radii and icy planets over 1.3 cannot form a large moon | Fixed 2026-12-14: no large moon past those sizes, ocean worlds counted as icy |
| Tiny moons on 1 in 5 of the rest | No study read. Mars's moons have radii of 11 and 6 km (ESA) | Game choice. Departure: ours are 127 to 380 km, 12 to 35 times wider than Phobos, so they can be seen |
| Giants: many moons | Jupiter, Saturn and Uranus; Canup & Ward 2006 simulations give a median of 4 large ones | Supported: ours average 4.1 (gas) and 3.5 (ice giant) |
| Giants: moons weigh 1/10,000 of the planet | Canup & Ward 2006 (read): 1.1 to 2.5 in 10,000 for Jupiter, Saturn, Uranus | Fixed 2026-12-14: every giant's total is 1 to 2.5 in 10,000 |
| Orbits inside 0.45 Hill radii | Domingos et al. 2006 | Supported |

Result, measured before the size limit: 7.7 % of solid planets have a moon (1.8 % a large one); 34 % of systems have at least one solid planet with a moon, 10 % a large one. In the Solar System 2 of 4 rocky planets have moons, both unlocked.
