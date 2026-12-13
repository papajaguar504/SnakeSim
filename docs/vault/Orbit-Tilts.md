# Orbit tilts
Built 2026-12-13 (`core/system.js`, numbers in `CONFIG`). Planets form from a flat disc, so their orbits lie close to one plane; later tugs tip some. The Commander approved these ranges.

| Case | Usual | Upper end | Basis |
| --- | --- | --- | --- |
| Ordinary planet | 1.5 degrees | 5 | Fabrycky et al. 2014: mutual inclinations typically 1.0 to 2.2 degrees, https://authors.library.caltech.edu/48599 |
| 3 planets or fewer, or a gas giant beyond the snow line | 8 | 25 | Fewer planets, more tilt: He et al. 2020, https://arxiv.org/pdf/2007.14473 . Distant giants about 12 degrees from inner planets: Masuda et al. 2020, https://arxiv.org/abs/1912.00387 (a newer preprint disputes it) |
| Disturbed system (1 in 50) | 20 to 60, all equally likely | 60 | Upsilon Andromedae about 27, Pi Mensae 35 or more, https://arxiv.org/pdf/2007.08549 |

Sources were read from search summaries, not in full. Solar System check: 0 to 7 degrees, https://nssdc.gsfc.nasa.gov/planetary/factsheet/ .

Not used: planets closer than 5 star radii tip more (about 6.7 degrees; Dai, Masuda & Winn 2018, https://arxiv.org/abs/1808.08475; approved as usual 7, up to 15). The generator places none that close (the nearest in 200,000 seeds was 6.1), so there is no code for it. Add it if a later generator does.

Simplified or chosen:
- The top-down map shows a steep orbit squashed, so in a disturbed system orbits can seem to cross when they do not.
- The measured figures are angles between planets; here they are used as tilts from the system's plane.
- How often a system is disturbed (no reliable rate found), and the exact upper ends.
- The asteroid and the belt keep their small tilt. The real belt is thicker (Ceres 10.6 degrees).
- Orbits stay circles; very tilted real orbits are usually also stretched.

Moons follow the plane of their planet's orbit (a giant's also its equator), and axial tilt and tidal locking are measured from that plane.
