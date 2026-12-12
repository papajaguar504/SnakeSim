# Waypoints and locked-in travel (proposed design, not built)
2026-12-12.

## Commander's requirements
- Manual cruise stays.
- Lock in a destination at normal or cruise speed, then watch or do something else.
- Destinations can be empty space: a spot flown to and marked, or a spot calculated without having been there (halfway between two bodies, a distance past a body), tied to those bodies' gravity.
- Also a locked heading with no destination.

## Real principles used
- A position is always given **relative to bodies**, so it travels with them round the star.
- **Directions from a body** (spacecraft call this the RTN frame): out or in (away from what it orbits), ahead or behind (along its orbit), above or below (out of the orbit plane).
- **Whose gravity:** a body dominates inside its Hill sphere, radius = its orbit distance x cube root (its mass / 3 x the parent's mass).
- **Lagrange points:** L1 and L2 sit about one Hill radius sunward and outward; L3 is across the star; L4 and L5 are 60 degrees ahead and behind. L4 and L5 are stable (given a large enough mass ratio); L1 to L3 need small corrections.

## Three ways to make a waypoint
| Way | You give | Stored as |
|---|---|---|
| Mark here | a name (optional) | offset from the body whose Hill sphere you are in (moon, else planet, else star) |
| Between | two bodies and a percentage (50 = halfway) | that fraction of the line joining them, so it stays there as they move |
| Offset | a body, a direction, a distance | that offset in the body's RTN directions |

Lagrange points appear in the list automatically.

## What the game shows
Name, range, whose gravity holds it, and whether it is stable or the ship must station keep. A point outside every planet's Hill sphere is allowed and labelled as orbiting the star (decided: Commander, 2026-12-12).

## Travel
- **Lock in:** choose 100 (normal) or 500 (cruise). The ship flies there, stops and holds. Any flying key takes over.
- **Warp:** when far enough.
- **Heading lock:** holds course and speed until you take over.

## Build order (proposed)
1. Lock-in travel to bodies at a chosen speed, and heading lock. Can be built now.
2. Mark here, and the waypoint list. Can be built with the system list.
3. Between, offset and Lagrange points. Needs real masses, so after the system rebuild.

## Sources
- Hill sphere and L1/L2: https://www.wikipedia.org/wiki/Hill_sphere
- RTN frame: https://docs.rs/crate/satkit/0.18.0/source/docs/guide/maneuver_frames.md
- L3 to L5 and stability: Claude's general knowledge
