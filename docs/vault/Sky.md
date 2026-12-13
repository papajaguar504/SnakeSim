# The sky
Built 2026-12-13: the Milky Way band (`core/galaxy.js`, numbers in `VIEW.GALAXY`, drawn by `render/galaxy.js`).

## How
For each direction, starlight from a thin disc and a barred central bulge is added up along the line of sight and dimmed by the dust in front of it. The band, the bright side toward the centre and the dark lane come out of that; nothing is drawn by hand.

## Sources
- Bland-Hawthorn & Gerhard 2016, "The Galaxy in Context", https://arxiv.org/abs/1602.07702 : Sun 8.2 kpc from the centre and 25 pc above the plane; thin disc scale length 2.6 kpc and height 0.3 kpc; bulge scales 0.70 x 0.44 x 0.18 kpc at 27 degrees; about 40 magnitudes of dust toward the centre.
- Galactic centre and north pole positions: standard J2000 values (from Claude's general knowledge), so the band is tipped 60 degrees to the planets' plane.

## Simplified or chosen
- The home system is given the Sun's place and tilt in the galaxy.
- Dust layer height (0.1 kpc) is general knowledge; bulge brightness is a rough estimate; screen brightness and tint are by eye.
- No spiral arms, thick disc or halo. Dust clumps are random, so the dark lanes are not the real ones. The background star dots are still spread evenly, not crowded toward the band.
