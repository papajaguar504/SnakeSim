# Planet surfaces

Built 2026-12-13: the temperate type only (the home planet). Other types are still plain colours and come after the Commander has judged this one.

## How
`space/render/surface.js`: a lit material whose colour is worked out per pixel by the graphics card. Noise is added in ever finer layers only while a layer is bigger than a pixel, so it is detailed from low orbit and does not shimmer from far away. Each planet's pattern comes from the master seed (`surface <body id>`); the generator is untouched. Numbers and colours: `VIEW.SURFACE` in `core/config.js`.

## What it is based on
| Feature | Source |
| --- | --- |
| About 71 % ocean | NOAA, https://globalocean.noaa.gov/?p=102 |
| About two thirds cloud, counting thin cloud | King et al. 2013, IEEE TGRS 51 (MODIS), https://modis-atmosphere.gsfc.nasa.gov/sites/default/files/ModAtmo/King_et_al.2013.pdf |
| Dry belt near 30 degrees latitude (Hadley circulation) | NOAA JetStream, https://www.noaa.gov/jetstream/global/global-circulations |
| Terrain as a fractal (each finer layer 2^-0.5 as strong) | Turcotte 1987, JGR 92, E597 (read from abstracts and citations, not the full text) |

## Simplified or chosen by eye
- Colours, cloud shapes, the storm and equator cloud belts, snow and ice limits, ocean streaks.
- No seasons. Clouds lie flat on the surface and turn with it, with no weather movement.
- No relief shading (tried, it drew a grid). The blue air is painted on the disc; there is no glow beyond the edge.
- Fine layers read a 128^3 block of random numbers (2 MB) to keep the frame rate up.

## Measured (2026-12-13, 1278 x 1270 window, one machine)
Low orbit looking straight down: about 34 frames a second. Medium orbit: about 51. Before the planet fills the view: about 58.

## Tried and dropped (2026-12-13): draw the large features once, reuse them
Coarse layers baked at start-up into two cube maps (1024 per face, about 100 MB), only fine layers live. The picture matched from orbit, but low orbit showed square blocks about the size of one stored point (cause not found) and the gain was not clear: about 26 to 31 frames a second looking down, 30 to 36 at the start view, with readings swinging by about 9. The code was not committed; it is in the local `git stash` on the owner's machine.
