# Orbit Menu Spec (agreed 2026-12-12; built 2026-12-12, with the speed rule as proposed below)

## What
Right-click a planet or the star and a small menu opens at the cursor. A right-click that moves under 5 px opens it; a right-drag still steers. The game keeps running behind it. Esc or a click elsewhere closes it.

Menu items: **Fly to**, **Orbit: Low**, **Orbit: Medium**, **Orbit: High** (each labelled with its real-world analogue and its distance in units), **Cancel autopilot** (only while one is active).

Keys G (Fly to), O (Orbit, Medium ring) and T (target) stay as keyboard shortcuts and are documented as such in `space/CONTROLS.md` for the game guide. Touch (long-press) is later.

Added 2026-12-12: **Align to**, turns the ship to face the body and tracks it. The ship keeps its speed, along the nose. While travelling in warp the menu offers only Details: warp is a direct shot.

Added 2026-12-12: **Details**, a window about the body (name, type, size, distance in AU, orbital period, temperature, zone).

## Orbit rings (distance from the body's centre, in body radii)
Real Earth figures (from memory, standard values; Earth radius 6,371 km):

| Ring | Real analogue | Real altitude | Centre distance |
| --- | --- | --- | --- |
| Low | LEO, e.g. the ISS | about 400 km (LEO runs to 2,000 km) | about 1.06 radii |
| Medium | MEO, e.g. GPS | about 20,200 km | about 4.2 radii |
| High | GEO, geostationary | 35,786 km | about 6.6 radii |

Since 2026-12-12 (Commander), Low is the body's orbital floor (`orbitalFloorKm` in `space/core/science.js`), and no ring goes below it. The star keeps the radii in the table.

## Speed
Realistic: speed around a body falls with distance as v = sqrt(mu / r), so Low is fastest, Medium about half of Low, High about 40 percent of Low. Bigger and denser bodies are faster at the same relative altitude. Proposed: derive mu from radius and a density class (rocky 1.0, gas giant about 0.25, star about 0.25), anchored so a Low orbit of a 500-unit rocky planet is 90 units/s. Open point: autopilot orbit speed is set directly in the target's frame, so it is not limited by the ship's top speed.

## Stars
Same three rings, scaled by the star's radius. Open consistency work, so stars and planets relate the way real ones do:
1. Rings must lie inside the innermost planet's orbit. Today the generator puts planet 1 at 24,000 to 32,000 units whatever the star, so around a big A-type star (radius 6,000) the High ring (6.6 radii = 39,600) would cut through planet 1's orbit. Fix: scale the system to the star (innermost orbit at least about 8 star radii, spacing following the star's brightness: habitable distance goes with sqrt(luminosity)).
2. Planet speeds. Real planets orbit faster around heavier stars (v = sqrt(GM/a)). Today every star gives the same planet speeds. Commander wants planet speeds kept as they are, so any change must leave G and K type systems as they are now.
   Update 2026-12-12: Commander wants every distance, planet type and orbital speed to depend on the star type, using real physics. Whether G and K systems must still stay unchanged is to be confirmed before the generator work.
   Also found: with planet 1 as close as 24,000, the High ring can cross it around G stars (26,400) and does around F stars (33,000), and the Medium ring can around A stars (25,200), not only the High ring around A stars.
3. Changing the generator means updating the golden test. No saves exist yet, so changing generator version 1 in place is allowed; once saves exist, bump the version instead.
