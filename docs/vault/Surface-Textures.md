# Planet surfaces

Built 2026-12-13 for every planet, moon and asteroid type. Utopia is an invented world (a recorded departure from the science rule); the Commander approved its look 2026-12-13: Earth-like, turquoise shallows, many island chains, lush green land, thin cloud. Recipes: `space/render/surface-kinds.js`; numbers and colours: `VIEW.SURFACE.kinds`.

## How
`space/render/surface.js`: a lit material whose colour is worked out per pixel by the graphics card. Noise is added in ever finer layers only while a layer is bigger than a pixel, so it is detailed from low orbit and does not shimmer from far away. Each planet's pattern comes from the master seed (`surface <body id>`); the generator is untouched. Numbers and colours: `VIEW.SURFACE` in `core/config.js`.

## What it is based on
| Feature | Source |
| --- | --- |
| About 71 % ocean | NOAA, https://globalocean.noaa.gov/?p=102 |
| About two thirds cloud, counting thin cloud | King et al. 2013, IEEE TGRS 51 (MODIS), https://modis-atmosphere.gsfc.nasa.gov/sites/default/files/ModAtmo/King_et_al.2013.pdf |
| Dry belt near 30 degrees latitude (Hadley circulation) | NOAA JetStream, https://www.noaa.gov/jetstream/global/global-circulations |
| Terrain as a fractal (each finer layer 2^-0.5 as strong) | Turcotte 1987, JGR 92, E597 (read from abstracts and citations, not the full text) |

| Barren rock and asteroid: craters in all sizes, numbers going as 1 / diameter^2; dark lava plains | Lunar equilibrium crater counts, slope about -2 (e.g. Minton et al. 2019, Icarus; arXiv 1902.07746) |
| Barren ice: reddish-brown crack network, few craters | NASA on Europa, https://science.nasa.gov/photojournal/ (PIA23166, PIA23872) |
| Old ice: heavily cratered, not reworked, far from its giant (also ice planets). Cracked ice only within 13 planet radii (a chosen line between Europa 9.6 and Ganymede 15) | NASA on Callisto, https://science.nasa.gov/jupiter/moons/callisto/facts |
| Lava: dark crust, glowing lakes and cracks, sulfur stains | Juno observations of Io's lava lakes, arXiv 2410.10688 |
| Toxic: unbroken pale yellow sulfuric acid cloud, faint swirls | NASA on Venus, https://science.nasa.gov/photojournal/venus-from-mariner-10/ |
| Gas giant: light zones and darker belts along latitude, oval storms | Jupiter's belts and zones (standard astronomy texts) |
| Ice giant: blue-green from methane, faint bands | Methane absorbs red light (standard astronomy texts) |
| Desert: rust dust, darker rock, canyons, craters, polar caps | Mars (general knowledge; no source checked) |
| Utopia: island chains in winding lines | Volcanic island arcs where plates meet and hotspot chains, USGS This Dynamic Earth, https://pubs.usgs.gov/gip/dynamic/understanding.html and https://pubs.usgs.gov/gip/dynamic/hotspots.html |
| Utopia: turquoise shallows | Bright sea floor seen through clear shallow water, as on the Bahama Banks, NASA Earth Observatory, https://science.nasa.gov/earth/earth-observatory/water-turbidity-in-the-bahamas-13880/ |
| Jungle and ocean | The temperate recipe with other numbers; Jungle is an invented type |

## Eclipses (2026-12-13)
A planet is shaded by its moons and a moon by its planet: each pixel works out how much of the star's disc is still showing (`sunShare` in `core/science.js`, the same sum in `surface.js`), so the umbra, penumbra and ringed eclipses come out of the real sizes and distances. NASA, https://science.nasa.gov/eclipses/geometry/ . Only the star's direct light is blocked. Simplified: no limb darkening, no air bending light into the shadow (a real eclipsed moon turns red), no moon on moon, and the ship is not shaded. Frame rate: no clear change (gas giant and home planet filling a 1278 x 1270 window, readings swing by about 9 ms). The home planet has had no moon since 2026-12-14 (moon rules), so eclipses are seen at other worlds.

## Simplified or chosen by eye
- Utopia's chains are noise lines, not plate boundaries; its continents are flattened so the chains show; no dry belt and a raised snow line.
- Colours, cloud shapes, the storm and equator cloud belts, snow and ice limits, ocean streaks.
- No seasons. Clouds lie flat on the surface and turn with it, with no weather movement.
- No relief shading (tried, it drew a grid). The blue air is painted on the disc; there is no glow beyond the edge.
- Fine layers read a 128^3 block of random numbers (2 MB) to keep the frame rate up.

## Cost by type (2026-12-13)
Milliseconds per frame filling a 1278 x 1270 window from low orbit, same machine: temperate 38, desert 52, barren 45, ice 41, lava 37, gas 30, ice giant 30, toxic 23. All surfaces are built at load, which takes about 2 s. Utopia was added later and its cost is not measured.

## Measured (2026-12-13, 1278 x 1270 window, one machine)
Low orbit looking straight down: about 34 frames a second. Medium orbit: about 51. Before the planet fills the view: about 58.

## Tried and dropped (2026-12-13): draw the large features once, reuse them
Coarse layers baked at start-up into two cube maps (1024 per face, about 100 MB), only fine layers live. The picture matched from orbit, but low orbit showed square blocks about the size of one stored point (cause not found) and the gain was not clear: about 26 to 31 frames a second looking down, 30 to 36 at the start view, with readings swinging by about 9. The code was not committed; it is in the local `git stash` on the owner's machine.
