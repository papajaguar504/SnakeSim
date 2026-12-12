# Science audit
2026-12-12. Where the game departs from real science. No code changed.

Game figures come from `space/core/` and from generating 5,000 seeds. "1 AU = 40,000 units" is the stand-in scale, so every AU figure below depends on it.

## A. Fix in the star system rework

| # | Gap | Game today | Real | Step |
|---|---|---|---|---|
| 1 | Distance scale | none; 40,000 units stands in for 1 AU | one consistent rule | Scale |
| 2 | Sizes | G star 8 x a rocky planet (4,000 vs 500 units) | Sun is about 109 x Earth | Scale |
| 3 | Star sizes | red dwarf to white star: 2.7 x | about 5 x (0.36 to 1.79 Suns) | Stars |
| 4 | Star brightness | 0.5 to 1.8 | 0.016 to 12.3 | Stars |
| 5 | How common each star is (M, K, G, F, A) | 31, 23, 23, 15, 8 % | about 77, 14, 6, 3, 0.6 % of these five | Stars |
| 6 | Orbit periods | ignore the star's mass | shorter around heavier stars | Stars |
| 7 | Planet positions | same for every star: first at 0.6 to 0.8 AU, last up to 4 AU | depend on the star and its disc | Planets |
| 8 | Rocky or gas | set by one fixed distance (1.75 AU) | set by the snow line, 0.34 to 9.5 AU | Planets |
| 9 | Red dwarf systems | all rocky planets are beyond the snow line; none ever has a habitable-zone planet | many small planets, some in the habitable zone | Planets |
| 10 | G, F and A systems | gas giants inside the snow line: over half for G, all for F and A | giants mostly form beyond it; a few migrate in | Planets |
| 11 | Gas giants by star | red dwarfs get as many as white stars | more the heavier the star | Planets |
| 12 | Planet count | 5 to 7 for every star | varies; small planets are more common around cool stars | Planets |
| 13 | Planet sizes | rocky 250 to 750 and gas 700 to 1,400 units overlap | giants are far larger than rocky planets | Planets |
| 14 | Planet types | two | many | Planets |
| 15 | Gravity is inconsistent | the pull implied by ring speeds differs from the pull implied by planet orbits, except around K stars | one mass for each body | Planets |
| 16 | Moons, belts | none | common | Moons, Belts |

## B. Deliberate departures: each needs the Commander's yes, or a fix
The science rule says a departure must be chosen and recorded. None of these is recorded yet.

| # | Departure | Detail |
|---|---|---|
| 17 | Faster than light | At 40,000 units per AU, top speed 100 is about 1.25 x light speed and cruise 1,000 about 12 x. Light takes 499 seconds per AU. The answer depends on the scale step. |
| 18 | Flight model | The ship slows when you let go, has a top speed, and in cruise goes where the nose points. In real space it would coast. |
| 19 | No gravity on the ship | Orbits and station keeping are flown by the autopilot under power. |
| 20 | Fast time | A 1 AU orbit takes 50 minutes: about 10,000 x faster than real. Time warp goes further. |
| 21 | Lighting | Starlight does not fade with distance, so far planets stay visible. |
| 22 | Edge of space | A wall at 200,000 units. Real systems have none. |

**Approved 2026-12-12 (Commander): faster-than-light travel.** It is a game, so the ship needs a "warp" concept to cover distances in game time. Scientific basis: the Alcubierre warp metric (1994), a solution in general relativity that needs exotic negative energy and has never been shown to be possible (from Claude's general knowledge; paper: https://arxiv.org/abs/gr-qc/0009013). First version built 2026-12-12. Two further game choices in it: planets and stars stay clearly visible from inside the bubble (only the screen edges distort), and the ship passes through anything in the way.

## C. Smaller simplifications
- Orbits are perfect circles (real ones are slightly oval) and tilt up to about 9 degrees.
- Planets do not spin or tilt. Planet colours are arbitrary.
- The orbit ring names (like LEO, GPS, GEO) use Earth's proportions for every body. A real geostationary height depends on how fast the body spins.

## Sources
- Star values: Mamajek table, https://www.pas.rochester.edu/~emamajek/EEM_dwarf_UBVIJHK_colors_Teff.txt
- Star numbers: https://www.pas.rochester.edu/~emamajek/memo_star_dens.html (percentages calculated here from its densities for M to A)
- Zones, small planets, giants: see Planet-Types.md
- Sun and Earth sizes, light travel time: standard values, from Claude's general knowledge
