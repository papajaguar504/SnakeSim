# Star system concepts (ideas, not decided)
Started 2026-12-12; early ideas, some since built. What a generated system may contain is now decided in Generation-Rules.md.

## Commander's ideas
- Planets have moons. A moon can be selected and orbited like a planet.
- Flying from a planet's orbit to its moon takes a noticeable time at normal top speed (now 200 km/s).
- Most systems have at least one asteroid belt.
- Comets.
- Maybe rogue planets that pass through a system once.
- Lagrange points of different body pairs as places where fleets fight.
- Systems may need more room to fit all of this.

- Different planet types, which influence moon count, moon composition and travel times.
- Eventually landing on planets.
- Space stations orbiting planets, and sometimes moons.
- Every orbiting body (moon, station and so on) can be selected and has Fly to.

## Notes (Claude)
- Moons and comets can stay "on rails" like planets (position is a function of time). A rogue planet can too, on an open path.
- Real Lagrange points are five per pair of bodies (L1 to L5), so they can be worked out from the two bodies' positions. L4 and L5 are the stable ones.
- The High ring (6.6 radii) sets how close a moon can sit without being inside it: up to about 9,200 units around the biggest gas giant today.
- Do this in the same generator rework as the star-type physics item in the Backlog, before saves exist.

## Moon spacing
Commander (2026-12-12): the closest moon is about 1 minute away at normal top speed (100); farther moons take longer; moon orbits never intersect; realism, but it is a game.

Replaced by real moon distances under scale B (Scale-Options.md). Earlier formula: moon n (1 = closest) orbits the planet's centre at `6.6 * planet radius + 6000 * 1.6^(n-1)`.
- From the High ring that is about 60, 96, 154 and 246 seconds for moons 1 to 4.
- Separate circular radii, so paths cannot intersect. The 1.6 spacing is close to Jupiter's large moons (from memory).
- Farther moons move slower (Kepler).
- Consequence: a gas giant with 4 moons spans about 34,000 units in radius. Planets are only about 7,000 apart at the inner edge today, so planet spacing must grow to fit each planet's moons.
- The 1 minute is manual flight. Fly to uses cruise and would be much quicker.

## Open questions
1. Which planet types, and how does each set moon count, moon composition and spacing?
2. Real proportions or compressed ones? (Real distances are mostly empty space.)
3. What does an asteroid belt do in play: scenery, hazard, resources, cover?
4. Which of these comes first?
