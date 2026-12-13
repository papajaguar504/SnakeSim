# Science audit
2026-12-12. Where the game departs from real science.

## A. The star system gaps: fixed in generator v2 (2026-12-12)
The audit found 16: no distance scale, wrong sizes, stars too alike and too evenly mixed, the same layout around every star, gas giants and rocky planets on the wrong side of the snow line, two planet types, no moons or belts, and gravity that did not agree with itself. All are addressed by the rebuild at scale B (1 AU = 2,500,000 units). Tests in `space/tests/sim.test.js` hold the main ones.

## B. Deliberate departures: each needs the Commander's yes, or a fix
The science rule says a departure must be chosen and recorded. Only warp is approved so far.

| # | Departure | Detail |
|---|---|---|
| 17 | Faster than light | Warp only (approved, below). Normal flight and cruise are slower than light: 0.07 % (200 km/s, about the Parker Solar Probe's record 192 km/s) and 10 %. Still unreal: cruise speed, and accelerating to these speeds in about a second. |
| 20 | Reference frame | Inside a sphere of influence (Laplace, d x (m/M)^0.4) the ship is carried with that body and flying is measured against it, as mission design does (patched conics). Simplified: gravity still does not pull the ship, so a ship at rest hangs beside the planet instead of falling. |
| 18 | Flight model | The ship slows when you let go, has a top speed, and in cruise goes where the nose points. In real space it would coast. |
| 19 | No gravity on the ship | Orbits and station keeping are flown by the autopilot under power. |
| 20 | Faster orbiting | Planets and moons move in real time. The ship circles 5.87 x faster than real gravity would (never over 200 units/s), so a Low orbit of an Earth-size world takes 15 minutes instead of 88 (Commander, 2026-12-13). |
| 21 | Lighting | Starlight does not fade with distance, so far planets stay visible. |
| 22 | Star colours and lighting | Star colours are game choices and all stars light planets equally strongly. |

**Approved 2026-12-12 (Commander): faster-than-light travel.** It is a game, so the ship needs a "warp" concept to cover distances in game time. Scientific basis: the Alcubierre warp metric (1994), a solution in general relativity that needs exotic negative energy and has never been shown to be possible (from Claude's general knowledge; paper: https://arxiv.org/abs/gr-qc/0009013). First version built 2026-12-12. Warp cannot be stopped from inside (Commander, 2026-12-12), in line with the horizon problem: an observer in the ship cannot create or control a warp bubble on demand (Alcubierre and Lobo, "Warp drive basics", https://arxiv.org/abs/2103.05610). Departures: our ship still starts the bubble itself, and a later technology will let it drop out. Two further game choices in it: planets and stars stay clearly visible from inside the bubble (only the screen edges distort), and the ship passes through anything in the way.

## C. Smaller simplifications
- Orbits are perfect circles with small tilts. Planets spin and tilt (Spin-and-Tilt.md), giants are flattened, but there are no seasons.
- Temperature assumes one reflectiveness for every world and no atmosphere.
- Planet counts, spacing, the odds of gas giants and of each living world, and moon counts are game choices that follow the real trends.
- Rocky mass uses radius^3.7 (Zeng et al. 2016, from Claude's general knowledge).
- Every system's zones are scaled by brightness only.
- The orbit ring names (LEO, GPS, GEO) use Earth's proportions for every body.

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
