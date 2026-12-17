# Generation rules (canon)
Started 2026-12-13. The official rules for what a generated system can contain. Commander: decide and document all of it before other systems are generated. **Decided** is canon. **Open** is not yet a rule, and nothing is built from it.

Science labels: **Found** (observed), **Candidate** (observed, identity not proven), **Theory** (predicted, not seen), **Invented** (game fiction, needs the Commander's yes).

## Decided (Commander, 2026-12-13)
1. Exploration is the point: keep one foot firmly in real space science and allow sci-fi wonder on top of it.
2. There is an Exotic kind of planet.
3. Worlds that scientists currently discuss or think possible are included, not only observed ones.
4. Star variety and star combinations (binaries, white dwarfs and so on) are part of generation and are applied logically.
5. These rules are settled and documented before systems are generated from them.
6. Rare worlds each have their own type name, hidden until scanned: the discovery steps are canon in Anomaly-Spec.md.
7. Sub-Neptune is in, as an ordinary world (not Exotic).
8. Super-puff is in, as an Exotic world.
9. Rogue planets are in, but only once there is travel between stars.
10. Iron and Stripped core are in, as Exotic worlds.
11. Diamond is in, as an Exotic world, rarer than Iron and Stripped core. Which stars can have it: see the table of worlds by star.
12. Steam and Hycean are in, as Exotic worlds.
13. Helium was in, as an Exotic world, then dropped 2026-12-15 (only a theory); Eyeball was dropped completely 2026-12-15. The Exotic family stays. Coreless is **not** included.

## Travel between systems (Decided, Commander, 2026-12-13)
Systems are connected by naturally occurring wormholes. A wormhole can be kept stable and locked, so it is a reliable way to travel. The galaxy is generated with them as its travel method. How they are locked is Open.

### Wormholes (Decided, Commander, 2026-12-14; not built)
- **Where:** 0.25 to 1.0 AU past the most distant planet in the system, never inside any planet's orbit.
- **Angle:** dramatically above or below the planets' average plane, at least 45 degrees and up to straight over or under. The Commander (who said "45 to 145 degrees or whatever"): not everything should happen left or right; space should feel three-dimensional and orbit angles should vary. The distance above is measured in a straight line from the star. **Invented**, a game choice.
- **No planets:** the distance starts at 1 AU for each Sun of star mass, then the 0.25 to 1.0 AU past that (a game choice).
- **How many:** 1 to 6 per system, depending on how the galaxy is generated.
- **Links:** one wormhole per linked system, each leading to one other system, so a system links to at most 6 others. Together they are the galaxy's travel network.
- **Marking:** each has large, stationary, blinking lights, as if the area had been set up for it on purpose. **Invented**.
- **System List:** each appears as an already known, targetable place. Its description names the linked system, for example "(Jump to S-1000)".
- **Jump:** wormholes, and only wormholes, get an extra "Jump to (system)" option where they appear in that list (space/CONTROLS.md).

- **What Jump does:** warps the ship to the wormhole, then plays a dramatic transition that covers the loading of the next system. It lasts until that system is generated, and never less than 5 seconds. Then the player is in the new system and can fly anywhere.
- **Where the ship arrives (Decided, Commander, 2026-12-16; built 2026-12-16):** at rest 3 installation radii (`CONFIG.JUMP.arriveRadii`, 60,000 km) from the PARTNER wormhole, the one in the new system that leads back to the system just left, on the star's side of it, facing the star. Nothing selected, no autopilot, the world clock at 0. A system with no partner (not possible in the galaxy) falls back to a new game.
- **Built as:** `engageJump`, `finishJump` and the transition step in `core/sim.js`; `ui/jumpfx.js` draws the transition (a tunnel of streaking stars, a white flash at each end, "Jumping to S-0942"; an artist's choice, `VIEW.JUMP`). Taking the controls or the Home key before arrival cancels it; once warp has begun there is no abort. During the transition the controls are dead, the ship is held still and Home is ignored. Tests: `tests/jump.test.js`.

### Wormhole network (Decided, Commander, 2026-12-16; built 2026-12-16: the links only)
Code: `core/wormholes.js` (`wormholeLinks`, `linkKey`), numbers in `CONFIG.WORMHOLES`, tests in `tests/wormholes.test.js`. **Invented**: no wormhole has been seen; no source.
- **Two-way:** a link is one wormhole in each of its two systems, each leading to the other.
- **Connected:** every system can be reached from every other.
- **How many:** 1 to 6 links per system. Each draws a target from the weights 1:8, 2:27, 3:30, 4:20, 5:10, 6:5 (a game choice, mean about 3.1). For seed 420 the result is 8.8, 27.1, 29.5, 19.9, 10.5 and 4.7 in 100 systems, mean 3.10, 12,409 links. It does not depend on star kind, and Genesis is treated like any other system.
- **Built as:** derived from the master seed on its own streams (`links/degree`, `links/order`, `links/tree`, `links/pair`), so the galaxy and its golden test are unchanged: a random tree first (each system links to an earlier one that still wants a link), then the links each system still wants are paired at random, never to itself and never twice. The target is a goal, the limits 1 and 6 are hard: a leftover slot that cannot be paired is dropped, and the tree can give an early system one link more than its target, so the measured counts sit within about 1 point of the weights (tested to 1.5). Fewer than two systems throws.
- **Not built, still Open:** locking, wormholes on the system map, and where the player starts (see Backlog: faction home worlds).

### Wormholes in a system (built 2026-12-16)
Code: `placeWormholes` and `loadSystem` in `core/wormholes.js`, bodies of kind `wormhole` in `core/world.js`, `render/wormhole.js`; numbers in `CONFIG.WORMHOLES` and `VIEW.WORMHOLE`; tests in `tests/wormhole-place.test.js`.
- **Placement** as Decided above: past the outermost planet or the belt's outer edge (the farther of the two) by 0.25 to 1.0 AU, straight-line distance from the star; no planet: 1 AU per Sun of star mass first. At least 45 degrees above or below the system's flat plane (uniform in angle, sign random), spread round the star with a little jitter. Fixed in the star's frame (they do not orbit). Companion stars are ignored for the outer edge (Commander, 2026-12-16).
- **A place the ship can use:** the System list shows "Wormhole to S-nnnn" (or "Wormhole to Genesis"), T and a click select it, right-click offers Warp to, Fly to, Jump to and Details, no Orbit and no Align (Commander). It stops 1.5 installation radii out; the ship cannot enter the lit area (collision). Details gives the linked system, distance from the star, angle off the plane and the lit area. Jump to is built (see Jump above).
- **Look (Invented, an artist's choice):** a dark sphere (4,000 km) ringed by 8 blinking lights on a ring of 17,000 km, the whole installation 20,000 km across, the ring facing the star. One bright light chases round every 2.4 s, the rest stay dim. Lights are drawn with a least size on screen so they show from far away. Simplified: no lensing, and the real size of a throat is a free parameter of the theory (Morris & Thorne 1988, abstract read: a traversable wormhole needs a throat with no horizon, held open by matter that breaks the usual energy conditions), so the sizes are game choices.
- **Start:** the game opens in galaxy system `CONFIG.START_SYSTEM` (315, S-6601: a G star, six planets, a living home planet, three wormholes), which is now the home system. A placeholder until the menu and creation sequence exists. Seed 42283 is still reachable with `?seed=42283`.

### System names (Decided, Commander, 2026-12-14; not built)
- Faction-held systems take names from that faction's own list, about 8,000 names for each of the five, so any faction could name every system. Names come from lists, not a generator, and none is used twice.
- Unclaimed systems keep an ID designation, not "SS", modelled on a naming source that is actually used.

Open: which designation source; who writes the faction lists; whether a system gets the same name back each time a faction retakes it; whether names must differ between factions' lists.

Galaxy size (**Decided**, Commander, 2026-12-15): 8,000 systems at most (roughly EVE's size; the comparison is from general knowledge), in place of the 20,000 once given as an example in Brief.md. All percentages in these rules stay as they are; they are per system. Measurements still use seeds 1 to 20,000 for a steadier sample; that is a test sample, not the galaxy size. **Every world type must appear at least once in the final 8,000** (Commander, 2026-12-15): at 8,000 systems the rare kinds have only a few dozen examples each (Utopia about 11, the rarest exotics about 32 each), so a plain draw could leave one out. How it works: see Galaxy below (**Decided and built 2026-12-16**).

Label: **Theory**. No wormhole has been observed. General relativity allows traversable ones, but they need matter that breaks the usual energy conditions (Morris & Thorne 1988; Visser 1989), and one paper proposes they could have formed naturally in the early universe (Cramer et al. 1995). Keeping one stable and locked is **Invented**. See Science-Audit.md, section F.

## Galaxy (Decided, Commander, 2026-12-16; built 2026-12-16)
Code: `core/galaxy.js` (`generateGalaxy`, `systemOf`, `systemTags`, `REQUIRED_TAGS`), `core/genesis.js` (`generateGenesis`), numbers in `CONFIG.GALAXY` and `CONFIG.GENESIS`, tests in `tests/galaxy.test.js`. The generator (`GENERATOR_VERSION` 3) is untouched.
- **Size and seed:** exactly 8,000 systems, always, from one fixed master seed, **420** (the Commander's pick). The same galaxy for every player. A "Generate Galaxy" button with a 72-hour cooldown was proposed and **scrapped** by the Commander (2026-12-16): not planned.
- **Every kind at least once:** every world type that is built (the planet types in `core/planets.js`, asteroid included), every star kind (M, K, G, F, A, white dwarf, red giant, pulsar, blue giant) and the combinations (pair, triple, planets round both stars). Helium and Eyeball were dropped; rogue planets and black holes wait for travel between stars. Rare worlds hidden until scanned still count by their type.
- **How:** each system's seed is derived from the master seed and its index. If a kind is missing, seeds from that kind's own stream are tried (up to `MAX_REDRAWS`) until one has it, and it replaces a slot nobody needs: never Genesis, never the only holder of another kind. So no other kind goes missing, and the percentages barely move. The generator and its records are not changed. The check runs when the galaxy is built (it throws rather than return an incomplete galaxy) and again in the test.
- **Plain draw, for scale:** a type expected about 11 times in 8,000 (Utopia) would be missing about 1 time in 60,000 (Claude's arithmetic), so the top-up is a safety net. For seed 420 nothing was missing.
- **Records stay read-only.** A galaxy holds seeds only; factions and the player claim systems in separate maps keyed by index. Every system has `faction: null` at generation.

### Genesis (Invented, a departure from the science rule; Commander, 2026-12-16; built)
- **One per galaxy**, never zero and never two: the one system with a Sun-like (G) star and **three large Utopia worlds** in its habitable zone, "the perfect system": Utopia worlds have every resource. It is **unclaimed at generation** and named **"Genesis"**. After generation, claiming works as for any system.
- It is one random slot of the 8,000 (own stream `galaxy/genesis`), so the count stays 8,000. For seed 420 it is system 3439.
- **Large** is the top of Utopia's own range: 1.3 to 1.5 Earth radii (Utopia is 1 to 1.5). Everything else about the worlds (mass from radius, 1 to 2 moons, tilt, spin) is as for any Utopia.
- **Built as:** `generateGenesis` takes an ordinary single G-star system from a derived seed, keeps the planets outside the habitable zone (dropping any that would sit closer than the spacing rules allow), and puts the three Utopia worlds in the zone, from 1.04 to 0.96 of its edges. The rest is ordinary: no Exotic world, no other Utopia, planets 4 to 10. It cannot be rebuilt with `generateSystem(seed)` alone; `systemOf` picks the right one.
- **Simplified, a game choice:** the three worlds sit about 12 mutual Hill radii apart, not the usual typical 30, because three at 30 cannot fit in a zone only 1.7 times wide (never under 10, the small-planet minimum). Tested.
- Natural systems never have three Utopia worlds (tested over the whole galaxy: at most one), so Genesis stays unique.
- **Names:** "Genesis" is the one unclaimed system with a real name. The faction name lists (Open, above) must leave it out, as no name is used twice.

## Departure from real science (approved by the Commander, 2026-12-13)
How often things appear is bent for play: common things stay the most common and rare things stay rare, but rare stars and worlds are boosted so the player can actually find them. The Commander: the game would not be exciting without them. 
## How common (Decided, Commander, 2026-12-13)
| Level | Includes | How often |
|---|---|---|
| Rare | Exotic worlds, O and B giants, neutron stars and pulsars, triples | 1 system in 10, all together |
| Uncommon | White dwarfs, red giants | about 1 system in 10, both together, counted separately from Rare |
| Everyday | Ordinary stars, pairs, ordinary worlds | all the rest |

Pairs: about 1 system in 4.

Inside Uncommon (Decided, Commander, 2026-12-13): white dwarfs 7 systems in 100, red giants 3 in 100. White dwarfs are common in real space (139 within 20 parsecs, Hollands et al. 2018, search summary only); red giants are boosted so the player finds them (that they are far rarer is general knowledge, not checked).

Inside Rare (Decided, Commander, 2026-12-13), in 100 systems: ordinary star with an Exotic world 6, triple 2, neutron star or pulsar 1, O or B giant 1. Exotic worlds round white dwarfs, red giants or neutron stars count within those stars' shares.

Departure (approved): triples are much rarer than in real space, where about 1 in 10 Sun-like stars is in a group of three or more (Raghavan et al. 2010, search summary only).

Inside Everyday (Decided, Commander, 2026-12-13), in 100 systems: ordinary single star 55, pair 25. **Brown dwarfs dropped 2026-12-15 (Commander): no source for planets round them, too dim to matter.** The freed 10 went to ordinary single stars (45 to 55), Commander yes 2026-12-15.

Pairs (Decided, Commander, 2026-12-13), in 100 systems: planets round one star 19, round both stars 6. That most known planets in pairs circle one star is general knowledge, not checked.

## Moons (Decided, Commander, 2026-12-13)
| World | Moons | Basis |
|---|---|---|
| Locked to its star | None | tides would likely have removed them (Sasaki & Barnes 2014, for habitable-zone planets round small stars) |
| Rocky and ocean worlds | A large moon on 1 in 6, otherwise small moons or none | estimate 1 in 12, range 1 in 45 to 1 in 4 (Elser et al. 2011, simulations) |
| Giants | All moons together weigh about 1/10,000 of the planet | Canup & Ward 2006 |
| Utopia (Invented) | 1 to 2, as built | game choice |

Large moon size limit (Decided, Commander, 2026-12-14; built): none on a rocky planet over 1.6 Earth radii or an ice or ocean world over 1.3 (Nakajima et al. 2022, https://arxiv.org/abs/2312.15050; counting ocean worlds as icy is a simplification).

Solid and ocean worlds (Decided, Commander, 2026-12-14; built): every unlocked one, ice included (Utopia is as before). A large moon, 0.24 to 0.27 Earth radii, on 1 in 6 of those over half Earth's mass and inside the size limit (Elser et al. 2011 count moons over half our Moon's mass on planets over half Earth's). Of the rest, 1 in 5 have one or two tiny moons (a game choice, no study). Departure: tiny moons are 127 to 380 km in radius, against 11 and 6 km for Mars's (ESA), so they can be seen. The home world need not have a moon.

Giant moon weight (Decided, Commander, 2026-12-14; built): each giant's moons are resized together so their total is 1 to 2.5 ten-thousandths of the planet, the range of Jupiter, Saturn and Uranus (Canup & Ward 2006). Number and orbits unchanged. Stage 3 is complete.

Built 2026-12-14: the locked-planet row, using the same lock line as spin (0.45 AU times the cube root of the star's mass). Simplified: Sasaki & Barnes (abstract read) show that habitable-zone moons cannot last 5 billion years round stars under 0.55 or 0.42 Suns (depending on how the planet takes tides); applying "none" to every locked planet is a game rule.

Departure (approved): large moons are boosted from 1 in 12 to 1 in 6, so the player sees them.

## Rings (Decided, Commander, 2026-12-13)
| World | Rings | Basis |
|---|---|---|
| Gas and ice giants beyond the snow line | All have one. Most faint and dark; 1 in 4 a bright ice ring like Saturn's | all four in the Solar System have rings; 1 in 4 is a game choice from a sample of four |
| Giants inside the snow line | None | game choice: rocky rings are possible in theory (Schlichting & Chang 2011), left out as not worth it |
| Rocky planets | None | game choice |

Rings lie over the planet's equator, close in where tides stop a moon forming. All moons orbit outside them.

Faint rings are not drawn (Decided, Commander, 2026-12-14): true to life they cannot be seen, and drawing them would put rings on screen that players might not understand. Details says "Faint and dark, too faint to see".

Built 2026-12-14:
- Bright rings copy Saturn's C ring, B ring, Cassini Division and A ring, 1.24 to 2.27 planet radii (NASA fact sheet). Opacity follows optical depth and brightness follows albedo; the exact colors are an artist's choice.
- Why there: inside the Roche limit tides stop loose material clumping into a moon, and a fast-spinning planet's equatorial bulge holds rings in its equator's plane (Tiscareno, https://arxiv.org/abs/1112.3305, introduction and section 1.2 read).
- Faint rings reflect about 1.5 % of light and are very thin or narrow (NASA fact sheets for Jupiter, Uranus, Neptune).
- Simplified: every bright ring has Saturn's proportions, ice giants included, though the Roche limit moves with the planet's density and round a very light giant the outer edge would be past it; the Encke gap and the thin outer rings are left out; the planet's shadow falls on the rings, but the rings throw none on the planet; both faces look alike; the ship flies through them (Science-Audit.md, G6).

## Habitable zone (Decided, Commander, 2026-12-13; built)
The published limits of Kopparapu et al. 2013 (https://arxiv.org/abs/1301.6674): moist greenhouse inside, maximum greenhouse outside (0.99 to 1.70 AU for the Sun), moving with the star's temperature and brightness. Replaces 0.95 to 1.67 AU scaled by brightness alone. The paper's fit covers 2600 to 7200 K, so hotter A stars use the 7200 K value (a simplification). Its coefficient table was read; the later erratum (ApJ 770, 82) was not.

## Balance (Decided, Commander, 2026-12-13)
- The rules must allow every planet type to be generated.
- There must be enough food worlds to sustain a game of exploration.
- First planet 0.10 to 0.50 AU round a Sun-like star, scaled by the square root of brightness (a game choice, was 0.08 to 0.28). Measured over 20,000 systems with stage 1: a food world in about 41% of all systems (Sun-like 41%, orange 46%, red dwarf 41%, F 21%, A 3%); every planet type turns up.

## Number and spacing of planets (Decided, Commander, 2026-12-13)
| Rule | Detail | Basis |
|---|---|---|
| Spacing | Neighbouring small planets typically about 30 mutual Hill radii apart, never under 10 (giants below) | Weiss et al. 2018: 93% of Kepler pairs are at least 10 apart, peak near 20; 30 is an approved departure; "never under 10" is a game rule |
| Family likeness | Neighbouring small planets are similar in size | Weiss et al. 2018 |
| Planet count | M 5 to 9, K and G 4 to 8, F 3 to 7, A 2 to 6 | more small close-in planets round M stars (Dressing & Charbonneau 2015); the ranges are a game choice |
| Sub-Neptunes | Odds per star and at most one per system: see Sub-Neptunes below (replaces "about half", 2026-12-15); few planets of 1.5 to 2 Earth radii | Fressin et al. 2013; gap: Fulton et al. 2017 |

Departure (approved, Commander, 2026-12-13): typical spacing 30, not the observed 20, so more systems have a world in the habitable zone and food can be found. Rough estimate for Sun-like stars: about 1 system in 2 has a planet in the zone, against about 1 in 4 at 20. Not every such planet offers food (desert worlds do not).

Spacing with giants (Decided, Commander, 2026-12-13; built): a pair that includes a gas or ice giant is never under 7 mutual Hill radii apart, usually about 12; the 10 and 20 above are for pairs of small planets. Basis: Jupiter and Saturn are about 8 apart, Saturn and Uranus and Uranus and Neptune about 14 (calculated from their masses and distances). The numbers are a game choice from one system. Weiss et al.'s sample is mostly small planets (7.8% over 4 Earth radii).

Chance that a system has a gas giant (Decided, Commander, 2026-12-14; replaces the 2026-12-13 table of 6, 10, 15, 20, 30%):

| Star | M | K | G | F | A |
|---|---|---|---|---|---|
| Chance | 8% | 20% | 35% | 50% | 65% |

These are the generator's odds, unchanged. Departure (approved, Commander, 2026-12-14): a game-design choice, to keep systems interesting with plenty of giants and exotics. How far above real is only partly known:
- Johnson et al. 2010 (3% round M to 14% round A stars) counts only giants within 2.5 AU, so it is not a figure for all giants. The old note here called 6 to 30% "double the observed" from it, which was wrong.
- Fulton et al. 2021: 14.1 giants per 100 stars at 2 to 8 AU and 8.9 at 8 to 32 AU, mostly round stars near the Sun's mass (read in part).
- From that, Claude's estimate is that 15 to 25% of Sun-like stars have a giant, so G at 35% is roughly 1.5 to 2 times real. No all-distance figure was read for the other star types.

Giant size (Decided, Commander, 2026-12-14; built): a gas giant's radius follows its mass, growing as mass^0.59 up to 132 Earths and as mass^-0.04 past it (Chen & Kipping 2017, https://arxiv.org/abs/1603.08614), pinned to Jupiter (317.8 Earths, 10.97 radii), varied 5% either way (a game choice; the paper's scatter is about 15% below 132 Earths and 7% above). Gives Saturn's mass 9.4 radii (real 9.1). Simplified: inflation of hot giants is left out.

## Sub-Neptunes (stage 5)
Size rule (Decided, Commander, 2026-12-15; the numbers are in `CONFIG.SUBNEPTUNE`; built 2026-12-15):
- Radius 2.0 to 3.5 Earth radii, usually about 2.4. Fulton et al. 2017 (https://arxiv.org/abs/1703.10375; all but the interpretation section read) define a sub-Neptune as 1.75 to 3.5, with a typical radius of 2.4 and few planets at 1.5 to 2.0. Simplified: the lower limit is 2.0, so the radius gap stays empty. The upper limit meets the ice giants, which start at 3.5.
- Mass from radius: radius = 0.81 x mass^0.589 (Earths), the Neptunian segment of Chen & Kipping 2017 (https://arxiv.org/abs/1603.08614; Table 1 and sections IV and VI read). The index 0.589 is the paper's. The constant 0.81 is Claude's arithmetic from the paper's table, not a quoted value. Gives about 4.6 Earth masses at 2.0 radii, 6.3 at 2.4 and 12 at 3.5. The paper's scatter of about 15 % is not applied.
- Air: described in words only ("thick air"). The review (Winn 2018, arXiv:1801.08543) gives no hydrogen or helium share, so no number is written.

How many systems get one (Decided, Commander, 2026-12-15; built 2026-12-15): at most one per system, close in (inside the snow line). G, K and F stars 1 system in 5, M stars 2 in 5, A stars as F.
- Why not "about half": the old canon row took that from Winn 2018, whose sentence counts all planets between Earth and Neptune in size within 100 days, super-Earths included. Fulton et al. 2017 find about 0.8 super-Earths for each sub-Neptune.
- 1 in 5: Fressin et al. 2013 (https://arxiv.org/abs/1301.0842; abstract and first part read, the numbers from a summary of its tables): 19.9 % of FGK stars have at least one planet of 2 to 4 Earth radii with an orbit up to 85 days (23.5 planets per 100 stars). The paper finds no significant difference between spectral types for 0.8 to 4 radii.
- M stars 2 in 5: a game choice. Dressing & Charbonneau 2015 (https://arxiv.org/abs/1501.01623; abstract read) find 2.5 planets per M dwarf of 1 to 4 Earth radii with orbits under 200 days, so small planets are clearly more common round M stars; a sum of their table bins (from a summary, Claude's arithmetic) gives roughly 0.8 to 1 planet of 2 to 3.5 radii per M dwarf, a count not a share of stars. Howard et al. 2012 (abstract read) find 2 to 4 radius planets seven times more abundant round the coolest stars than the hottest. Mulders 2015 (about 3 times more small planets round M than F, second hand) was not found.
- A stars have no data: they take the F value.
- Departure: the numbers for K, F and A are not measured separately in anything read.

Moons (Decided, Commander, 2026-12-15; built 2026-12-15): the existing rule for solid and ocean worlds, unchanged. A sub-Neptune is past the large-moon size limit (1.6 Earth radii rocky, 1.3 icy), so it never has a large moon; 1 in 5 have one or two tiny ones (a game choice, no study). Sub-Neptunes locked to their star have none, as for every locked planet. Simplified: the limit comes from rocky and icy planets (Nakajima et al. 2022), not from planets with thick hydrogen air.

Built 2026-12-15 (the roll uses its own stream, `subneptune/v3`, so systems without one start as before):
- Placement: the innermost planet, inside the snow line. A sub-Neptune weighs 5 to 12 Earths, so the Hill-radius spacing puts the next planet over 3 times farther out round a small M star. Tried and measured over seeds 1 to 20,000: after the first planet food worlds fell from 40.9 % to 36.5 %, after the second to 33.1 %; last of the inner planets it had no room (M stars 1 % against 40 %). Innermost gives the decided odds and food worlds 42.0 %. Simplified: real sub-Neptunes mostly orbit at 10 to 100 days, not always innermost (a hot giant can still sit inside it); round an M dwarf one can sit very close in (0.021 AU in seed 1234, locked to its star), where a real planet might have lost its thick air to the star's radiation, which is not modelled (the radius gap's cause, photoevaporation, is left out). A stars fall short (15.7 % of only 115); a likely cause, not checked, is that a star with many giants has no inner place left.
- Size: the radius sits between 2.0 and 3.5, with 2.4 as the middle value (half are smaller); a sub-Neptune does not set the size its neighbours take after.
- Result over seeds 1 to 20,000: M 40.2 %, K 19.6 %, G 22.1 %, F 22.7 % (all against 20 %, or 40 % for M); A 15.7 % of 115 systems, too few to tell. Never two in a system; none past the snow line; exotics 13.8 % (was 13.9); food worlds 42.0 % (was 40.9). The home system, seed 42283, did not change.
- Radius gap: a sub-Neptune never falls in 1.5 to 2.0. Existing solid types still can (jungle to 1.8, ocean to 2.5, so ocean worlds overlap the sub-Neptune range from 2.0); left alone, as changing them would move far more systems.
- Look: the ice giant paint, paler and hazier (an artist's choice). Air: the ice giant's scale height and gravity (simplified: no source for a sub-Neptune's air). Spin: treated as a rocky world's. Details says "Sub-Neptune"; the thick air is in words only.

## Exotic worlds (stage 6)
All five kinds are **Decided** (Commander, 2026-12-15) and built. Code: `CONFIG.EXOTIC` and one `CONFIG` block per kind; tests in `tests/exotic.test.js`. Numbers below are game choices unless a source is named; "Claude's arithmetic" means worked out here, not a paper value.

**Odds and shared rules**
- The "exotic 13.8 %" in the recounts is the *resource* called exotics (a gas giant or a Utopia world), not this family. Recounts call it "exotic resource systems"; its odds stay as built (G7 closed).
- Separate roll, own stream `exotic/v3`: 6 systems in 100 with an ordinary star get one Exotic world; other systems are built as before. Rare shares in the white dwarf, red giant and neutron star rows count inside those stars' shares (stages 7 and 8).
- Weights of the 6 (a game choice, no source): Iron 1.5, Stripped core 1.5, Super-puff 1.0, Steam 0.6, Hycean 0.6. Diamond 0 here (neutron stars only, stage 8).
- One exotic per system. Never with a sub-Neptune or a hot Jupiter. A roll for a kind that cannot be placed (Hycean on a G, F or A star; Diamond) gives none.
- Recount, seeds 1 to 20,000: 793 systems with an exotic (3.96 %): Iron 247, Stripped core 227, Super-puff 147, Steam 86, Hycean 86. Food worlds 41.86 %. Golden seeds 42283, 1234 and 1 unchanged.

| Kind | Mass (Earths) | Radius / density | Place | Air, look, resources |
|---|---|---|---|---|
| Super-puff | 3 to 10, independent of radius | 6 to 10 Earths (density about 0.017 to 0.25 g/cm3, under the 0.3 definition) | Second planet, inside the snow line | Ice giant paint and air values (Details shows a high orbital floor); as a sub-Neptune for resources, spin, moons |
| Iron | 1 to 8, core mass fraction 0.6 to 0.8 | `ironRadius` (below); about 9.5 to 11.6 g/cm3 at 5 Earths | Innermost, inside the snow line | Airless; metals, rare metals; barren paint, darker and bluer-grey |
| Stripped core | 10 to 40, log-uniform | density 5.5 g/cm3: 2.2 to 3.4 Earth radii | Innermost, 0.012 to 0.03 AU x cube root of star mass, locked, no moons | Airless; metals, silicates, chemicals; bare rock paint, warmer brown |
| Steam | 2 to 9, log-uniform | density 2.0 to 2.8 uniform: about 1.6 to 2.9 radii | First planet, Teq 450 to 700 K | Scale height 38 km, gravity 7.5 m/s2, "cloud tops"; water, chemicals; ice giant paint, milky grey, heavy haze |
| Hycean (M and K stars only) | 2 to 10, log-uniform | uniform between 1.1 + 0.9 log10(m) and 1.5 + 1.1 log10(m) (density about 1.8 to 6.9) | First planet, Teq 250 to 430 K | Scale height about 55 km, gravity about 12 m/s2, "cloud tops"; water, gas fuel, chemicals; ice giant paint, blue-green, light haze |

Orbit from temperature: distance = (255 / T)^2 x sqrt(star luminosity) AU for Steam (255 K is Claude's formula for albedo 0.3; puts GJ 9827 d at 0.053 AU); for Hycean (234.3 / T)^2 x sqrt(L) AU (234.3 K = 278.6 K x 0.5^0.25, albedo 0.5, full heat sharing, the paper's way; puts K2-18 b at 0.153 AU, TOI-270 d at 0.072 AU).

**Super-puff**
- Basis: Libby-Roberts et al. 2020 (https://arxiv.org/abs/1910.12988, Tables 10 and 12 read): the three Kepler-51 planets, all under 0.1 g/cm3, radii 6.9 to 9.5, masses 3.7 to 5.7 Earths. Masuda 2014 (arXiv:1401.2885, abstract read): masses 2.1 to 7.6, periods 45.2, 85.3, 130.2 days round a young Sun-like star (about 0.25, 0.38, 0.50 AU, Claude's arithmetic: well inside the snow line). JWST on Kepler-51d (https://arxiv.org/pdf/2505.21358, summary only): 9.32 radii, 0.038 g/cm3. Definition under 30 Earth masses and 0.3 g/cm3: Lee & Chiang 2016, second hand.
- Placement: Marston, Becker & Howe 2026 (arXiv:2606.11330, body read): 34 "cold" super-puffs (under 60 Earth masses, density up to 0.30, periods 5.7 to 542 days) "appear to frequently reside in multi-planet systems"; formation beyond the snow line then moving in is a theory. Hence second planet, inside the snow line. No occurrence rate in any paper; the share is a game choice. The lower mass limit 3 is a game choice, a little above Masuda's lightest.
- Result: 112 systems (0.56 %). Simplified: no haze or inflation physics; the ice giant air gives a far higher orbital floor than the real gravity would.

**Iron**
- Basis: Bonomo et al. 2019 (https://arxiv.org/abs/1902.01316, summary only): Kepler-107 c about 12.6 g/cm3 against 5.3 for its twin; a giant impact is proposed to have stripped its mantle. Schulze et al. 2020 (https://arxiv.org/abs/2011.08893, summary only): a likely iron-rich "super-Mercury"; core fractions are upper bounds. Mercury's core fraction about 0.7 (general knowledge, not checked). No occurrence figure; the 1.5 in 100 is a game choice.
- Radius rule, revised 2026-12-15 (Commander chose the blend): Zeng, Sasselov & Jacobsen 2016 (https://arxiv.org/abs/1512.08827; full HTML read, figures not seen). Their fit radius = (1.07 - 0.21 x CMF) x mass^(1/3.7) is valid only for CMF 0 to 0.4 and 1 to 8 Earths. Using it to 0.8 was wrong (1.43 radii at 5 Earths and 0.7, more than the paper's pure-iron column, Table 2 "100%fe": 0.823, 0.99, 1.176, 1.38 radii at 1, 2, 4, 8 Earths). Now: the fit up to 0.4; above it a straight-line blend to that pure-iron column (log scale between the table's masses). The blend is Claude's; I took "100%fe" as pure iron from its header only. Code: `ironRadius` in `core/system.js`.
- Slot measured over seeds 1 to 20,000 (innermost 41.98 % food worlds, 217 systems; after 1 planet 41.84 %, 215; after 2 41.73 %, 195; after 3 41.72 %, 157). Innermost chosen: no food-world drop, most placed. Result: 247 systems.
- Simplified: solid iron core, no stripping process. Spin and moons as any solid world.

**Stripped core**
- Meaning: the bare heart of a gas giant that lost its gas. Basis: Armstrong et al. 2020 (https://arxiv.org/abs/2003.10314; abstract, main text and start of the TESS section read): TOI-849 b, 40.8 (+2.4/-2.5) Earth masses, 3.45 (+0.16/-0.12) radii, 5.5 +/- 0.8 g/cm3, period 0.7655 days (about 0.0155 AU, Claude's arithmetic), envelope at most 3.9 %. Loss routes: tidal disruption, giant collisions, or never reaching runaway accretion; photoevaporation alone cannot strip a Jupiter-like giant. Runaway accretion expected above about 10 to 20 Earth masses. Rare; no occurrence rate. Uzsoy, Rogers & Price 2021 (arXiv:2105.10001, about half read): one of several origins of ultra-short-period planets; no number used.
- Radius = (mass x 5.51 / 5.5)^(1/3) Earths. Never with a Super-puff or Iron either.
- Simplified: no leftover envelope or stripping process; the 10 Earth lower limit is the runaway threshold. Result: 227 systems.

**Steam world**
- Meaning: a hot, water-rich planet under a thick steam air with no sharp surface (supercritical water below). Basis: Piaulet-Ghorayeb et al. 2024 (https://arxiv.org/abs/2410.03527; abstract, introduction, Table 1 read): GJ 9827 d, 3.02 Earth masses, 1.98 radii, Teq about 620 K, 0.053 AU round a K7 dwarf, water over 31 % of the air by volume. Aguichine et al. 2021 (https://arxiv.org/abs/2105.01102; results as summary only): same planet at about 20 +/- 10 % water; model covers only planets hotter than 400 K. Mousis et al. 2020 (https://arxiv.org/abs/2002.05243; read except figures): supercritical water under steam inflates the radius without hydrogen; K2-38b (8.63 Earth masses, 2.61 radii) is matched. No occurrence rate in any.
- Density 2.0 to 2.8 from GJ 9827 d (about 2.1) and K2-38b (about 2.7), Claude's arithmetic. Air: kT/(mg) at 620 K, 18 amu, GJ 9827 d's mass and radius. The paper reads that no water clouds form, so the real look is unknown (artist's choice).
- Simplified: no interior model; one air for all. Result: 86 systems, about 34 in an 8,000-system galaxy (arithmetic).

**Hycean** (Commander: build it, but only round M and K, `CONFIG.HYCEAN.stars`)
- Meaning: a deep water ocean under a hydrogen-rich air, no land. **The class is disputed; no real planet is a confirmed Hycean.** Basis: Madhusudhan, Piette & Constantinou 2021 (https://arxiv.org/abs/2108.10888; read to end of section 3): mass-radius region and temperature range, "abundant" but no number. K2-18b as one (Madhusudhan et al. 2023, https://arxiv.org/abs/2309.05566) is challenged: Wogan et al. 2024 (https://arxiv.org/abs/2401.11082) say a gas-rich mini-Neptune fits; Shorttle et al. 2024 (https://arxiv.org/abs/2401.05864) say a magma ocean fits. The game treats it as a hypothesis ("Candidate, disputed" in the table below).
- Paper's region, 1 to 10 Earth masses: water 10 to 90 % of the mass, H2 air under 0.1 %; radius at most 1.5 to 2.6, at least 1.1 to 2.0. Candidates: K2-18 b (8.63, 2.51), TOI-270 d (4.78, 2.01); both fall inside the rule's range. Radius lines are straight in log mass through the paper's end values (at 5 Earths the upper gives 2.27 against 2.3).
- Orbit: the paper's inner limit is Teq 210 to 430 K by star; no outer limit (internal heat can keep an ocean liquid). Round a Sun-like star 0.3 to 0.9 AU, in the habitable zone (food-world drop measured at build: 41.95 % to 41.92 %). Air: mean molecular weight 4.0, isothermal 300 to 400 K; radius is the 0.05 bar level. No life modelled (the 2023 DMS hint is the authors' "potential").
- Simplified: no interior model; the paper's tidally locked "Dark Hycean" and "Cold Hycean" are left out. Result: 86 systems.

**Dropped (Commander, 2026-12-15: both are only theories; plenty of other world types). Not to be built unless he says.** Exotic stays as a family, because planetary resources need it. Their weights were removed from `CONFIG.EXOTIC.weights`.
- Helium world: a Neptune-sized planet close in that lost hydrogen and kept helium. Hu, Seager & Yung 2015 (https://arxiv.org/abs/1505.02221): hydrogen escape comparable to the diffusion limit; GJ 436 b a possible case; needs extra conditions. Malsky et al. 2023 (https://arxiv.org/abs/2309.16054, abstract only): planets of 1.6 to 2.5 radii can reach helium fractions above 40 %. No helium-dominated planet is confirmed. The proposed rule (radius 1.6 to 2.5, Teq 500 to 1000 K, pure helium air about 146 km scale height) is in git history (commit 1e4f3a5).

## Which worlds each star can have (Decided, Commander, 2026-12-13)
Game rules. Sources are still to be found for each before building.

| Star | Worlds | Idea behind it |
|---|---|---|
| Ordinary (M, K, G, F, A) | Any, placed by distance from the star: hot close in, ice and giants far out. No Diamond | a mild world round a small star sits close enough to lock |
| White dwarf | A few survivors: barren, ice, iron, stripped core, sometimes a gas giant | the star's death wrecked the inner system |
| Red giant | Lava and stripped core close in; thawing ice worlds and giants far out | it swallowed inner planets and warmed outer ones |
| O and B giants | Usually none; rarely a gas giant far out | short-lived and fierce |
| Neutron star, pulsar | A few dead ones: barren, iron, diamond (Diamond only here) | survivors, or rebuilt from wreckage |

Pairs and triples: no new world rules; each star follows its own row. A planet sits only where its orbit would stay stable: round both stars means well outside the pair; round one means close to that star.

### Stage 7: white dwarfs and red giants (Decided, Commander, 2026-12-15, with Lava and Stripped core kept close in round red giants as survivors; built 2026-12-15)
What the sources say (abstracts only, logged in Credits.md):
- White dwarf: planets inside about 1 AU are engulfed in the giant phase; survivors are further out or were scattered in later (Vanderburg et al. 2020; Veras 2021). The only transiting planet found so far, WD 1856 b, is Jupiter-sized (Vanderburg 2020; Kipping 2023: rocky transiting planets are rare, or hard to find). Agol 2011: a white dwarf under 10,000 K, 0.4 to 0.9 Msun, has a habitable zone of only 0.005 to 0.02 AU for 3 Gyr or more, and only if a planet got there.
- Red giant: close-in planets are engulfed, more easily for massive planets round lighter stars (Villaver & Livio 2009); about 1 star in 10 swallows a 1 to 10 Jupiter-mass planet (O'Connor et al. 2023). The habitable zone moves out to about 2 to 9 AU for a 1 Msun star (Lopez et al. 2005; for 5e8 to 1e9 years of life). Ten red-giant planets sit in the optimistic habitable zone (Chen et al. 2023).
Simplified rule, all numbers are game choices (guesses, not from the papers):
- White dwarf (7 in 100 systems): 1 to 3 planets, none inside 1 AU. Kinds: Barren, Ice, Iron, Stripped core, a gas giant in 1 of 4 systems. The Agol zone is too tight to use: no Temperate or Ocean worlds. Star colour white, temperature 4,000 to 10,000 K (cooling, so the Agol limit holds).
- Red giant (3 in 100 systems): 2 to 4 planets, none inside the star's surface. Close in (under 1 AU): only Lava and Stripped core (the table above; they must be rebuilt or dragged in, because the papers say close-in planets are swallowed). Far out (2 to 9 AU, Lopez): thawing Ice, Ocean and Temperate allowed, plus giants.
- Lava and Stripped core stay close in round red giants, as survivors pushed out and cooked (Commander; Villaver & Livio say close-in planets are engulfed).
- Built as: own roll `starkind/v3` (7 and 3 in 100 of all systems; ordinary stars drawn as before), fixed star values and zones in `STARS.WD` and `STARS.RG` (`core/science.js`, white dwarf 0.6 Msun, 7000 K; red giant 1 Msun, 20 Rsun, 4500 K; radii and temperatures are general knowledge, not checked), placement numbers in `CONFIG.EVOLVED`. White dwarf snow line 5 AU and red giant first planet between 3 star radii and 1 AU are game choices. At most one gas giant, no sub-Neptune, hot Jupiter or other exotic. Counts, seeds 1 to 20,000: white dwarfs 7.03 %, red giants 3.02 %; food worlds 41.86 % to 38.97 %; systems with an Iron, Stripped core, Super-puff, Steam or Hycean world 3.96 % to 7.91 % (white dwarf survivors); systems with an exotics resource 13.85 % to 15.77 % (red giant gas giants). Golden seed 1234 became a white dwarf, so seed 10 replaced it and seeds 30 (white dwarf) and 1238 (red giant) were added.

### Stage 8: neutron stars, pulsars, and O and B giants (planned and built 2026-12-15; the Commander asked for the whole stage to be planned and built in one go)
Shares already Decided (2026-12-13): neutron star or pulsar 1 in 100 systems, O or B giant 1 in 100; world rows in the table above.
What the sources say (abstracts only, logged in Credits.md):
- Pulsar planets are rare: at most about 1 in 100 neutron-star births, and a merger of a white dwarf with a neutron star can build a carbon-rich planet system like PSR B1257+12's (Margalit & Metzger 2016, arXiv:1608.08636). PSR J1719-1438 has a 5.8 ms spin and a companion of about 1 to 3 Jupiter masses in a 2.2 hour orbit, probably a very low-mass white dwarf of helium or carbon-oxygen (van Haaften et al. 2012, arXiv:1203.2919). Diamond is a game extrapolation from both: a carbon-rich world, "Candidate" in the world list.
- Massive stars can have planets, but wide: b Centauri (a 6 to 10 Msun binary) has a giant planet at 560 AU, mass ratio 0.10 to 0.17 % (Janson et al. 2021, arXiv:2112.04833). The BEAST survey is looking at 85 B-type stars (Janson et al. 2021, arXiv:2101.02043).
Rule (every number a game choice unless marked):
- Neutron star, shown as "pulsar" (all known planet hosts are millisecond pulsars; 5.8 ms from van Haaften). Mass 1.4 Msun and radius 12 km are general knowledge, not checked. No light: brightness 0.00001 Suns, so its worlds are dark and cold. 1 to 3 planets, the first 0.15 to 0.25 AU out (PSR B1257+12's planets lie at about 0.2 to 0.5 AU: general knowledge, not checked). Kinds: Barren, Iron, Diamond (weights 2, 1, 2); nothing else, no moons rule changes, no sub-Neptune, hot Jupiter or other exotic. Snow line 5 AU as for a white dwarf; anything out there is ice or a belt as usual.
- Diamond world (new, Exotic, only round a neutron star): radius 0.4 to 1.6 Earths, mass from the rocky relation radius^3.7 (Zeng et al. 2016, as for rock; carbon is not told apart: simplified). Resources: rare metals, exotics.
- O or B giant, one kind "blue giant" (B2 III: O stars not told apart, simplified). Mass 8 Msun (inside the 6 to 10 of b Centauri), radius 7 Rsun, 20,000 K, brightness 7,000 Suns (general knowledge, not checked). Zones are the Sun's edges scaled by the square root of the brightness: habitable 80 to 140 AU, snow line 226 AU (Claude's arithmetic). Most have no planet at all (Commander: "usually none"); 1 in 5 has a single gas giant between the snow line and 560 AU (b Centauri b). A system with no planet starts the player in open space facing the star, no autopilot.
- Built as: rolls `starkind/v3` (cuts 7, 3, 1, 1 in 100), stars `STARS.NS` and `STARS.OB`, numbers in `CONFIG.EVOLVED` and `CONFIG.DIAMOND`, type `diamond` (barren paint in pale violet, an artist's choice). The playable space `CONFIG.R` was raised from 4e8 to 3e9 units (160 to 1200 AU) so the giant at up to 560 AU fits, and `CAMERA_FAR` to 5e9. The HUD and the spawn handle a system with no planet (home is the star). Counts, seeds 1 to 20,000: pulsars 1.07 %, blue giants 0.94 % (about 4 in 5 of them with no planet); food worlds 38.06 %; systems with an Iron, Stripped core, Super-puff, Steam, Hycean or Diamond world 8.70 %; systems with an exotics resource 16.32 %. Not done: pulsar beams; and I did not check whether the drawing lights a pulsar's worlds by its tiny brightness or as for any star (no screenshot taken).

### Pairs and triples (planned and built 2026-12-15; the Commander chose all four steps in one go)
Shares already Decided (2026-12-13): pair 25 in 100 systems (planets round one star 19, round both stars 6), triple 2 in 100. They come from ordinary stars (M to A) that have no Exotic world; evolved stars, pulsars and blue giants stay single.
What the sources say:
- Stability (Holman & Wiegert 1999, arXiv:astro-ph/9809315, equations 1 and 3 read in the full text; fitted to simulations of 10,000 binary periods, valid for mass ratio 0.1 to 0.9, within 4 % typically). With mu = m2 / (m1 + m2), m2 the perturbing star, a circular pair of separation a: a planet round one star stays stable inside a x (0.464 - 0.380 mu); a planet round both stars stays stable outside a x (1.60 + 4.12 mu - 5.09 mu^2). The paper also says systems of several planets stay stable for about a billion years in the inner region.
- How common and how far apart (Raghavan et al. 2010, arXiv:1007.0414, abstract and the period fit read): of solar-type stars 56 % are single, 33 % double, 8 % triple, 3 % higher; the periods of companions follow a log-normal curve with mean log P = 5.03 (P in days) and standard deviation 2.28, a peak of about 300 years; like-mass pairs are preferred. The game's 55 / 25 / 2 is an approved departure (fewer triples).
- Light round a pair (Kane & Hinkel 2013, arXiv:1211.2812, read): the flux is the sum of both stars' black-body fluxes, and Wien's law turns the combined spectrum into one effective temperature for the habitable-zone edges.
Rules (every number a game choice unless marked):
- Own stream `multi/v3`. Of the systems with an ordinary star and no Exotic world, enough become pairs and triples to give 25 and 2 in 100 of all systems. The heavier star is the main star (held still at the centre); the other circles it. Both are drawn from the usual M to A weights (the like-mass preference is not modelled).
- A pair is a circumbinary pair (planets round both) in 6 of 25, else planets round the main star only (a simplification: planets round the lighter star are not made). Orbits are circular, in nearly the same plane as the planets.
- Separation: drawn from the Raghavan period curve (converted with Kepler's law), kept inside a band by drawing again: planets round one star 50 to 200 AU (so at least about 11 AU of room); planets round both 0.05 to 0.5 AU (periods of days to months, like Kepler-16's 41 days: general knowledge). A third star orbits the pair at 5 times the pair's separation or more, between 100 and 1100 AU, drawn the same way (a rule of thumb for stable triples, not checked); it is a plain star, with no planets of its own.
- Planets round one star must lie inside 0.8 of the stable limit (against the companion and, in a triple, against the third star); planets round both start outside 1.2 times the stable limit and inside 0.8 of the limit set by a third star. Fewer planets than a single star's usual count is allowed.
- Planet distances, temperatures and zones for a pair of planets-round-both use the summed brightness and the Wien temperature of the two stars; the orbit speed uses the summed mass. For planets round one star the companion's light is ignored (at 50 AU or more it adds well under 1 % in the habitable zone; farther out it is larger but those worlds are cold anyway: simplified).
- Built as: `CONFIG.MULTI`; `stableRadiusRound`, `stableRadiusOutside` and `combinedTeff` in `core/science.js`; `system.companions` and `system.planetsRound` ('main' or 'both'); companions are bodies of kind `star` with an orbit, added last in the body list so planet ids are unchanged. Counts, seeds 1 to 20,000: pairs 24.6 %, triples 2.0 %, planets round both stars 6.5 % of all systems; food worlds 38.06 % to 37.16 % (round the main star 41 % of those systems, round both 29 %); systems with an exotics resource 16.32 % to 17.27 %. The food test threshold went from 0.37 to 0.34 for this reason. The map fits the planets only; a far companion is off it until you zoom out.
- Drawing: each companion is a star body with its own orbit line, listed and selectable. Planets round both stars are also lit by a second light, as bright as the brightness ratio of the two stars; a far companion adds no light (simplified; no eclipses by the second star).

## Worlds (list settled 2026-12-13)
Already built: lava, barren, toxic, desert, temperate, jungle, ocean, utopia (Invented), ice, ice giant, gas giant, asteroid.

Decided, not built:

| World | Family | What it is | Label |
|---|---|---|---|
| Sub-Neptune | ordinary | between Earth and Neptune, thick air | Found |
| Super-puff | Exotic | giant size, extremely low density (Kepler-51) | Found |
| Iron | Exotic | mostly metal core, little mantle | Candidate |
| Stripped core | Exotic | bare heart of a gas giant that lost its gas | Candidate |
| Diamond | Exotic (rarer) | carbon-rich, diamond interior (PSR J1719-1438 b) | Candidate |
| Steam | Exotic | air of water vapour (GJ 9827 d) | Candidate |
| Hycean | Exotic | deep ocean under hydrogen air | Candidate, disputed |
| Helium | Exotic | air of helium | Theory; **dropped 2026-12-15** |
| Rogue | later, with travel between stars | adrift with no star | Found (general knowledge, not checked) |

## Stars and combinations (list settled 2026-12-13)
Built: M, K, G, F, A single stars, in their real proportions (76, 14, 6, 3, 0.5 %).

Decided, not built:

White dwarf; red giant; O and B giants; neutron star and pulsar (first confirmed exoplanets: PSR B1257+12); pair with planets round both stars; pair with planets round one; triple. Black holes later, with travel between stars.

## Open: the rest
Asteroid belts (own audit first).

## Sources
- https://en.wikipedia.org/wiki/List_of_planet_types
- https://en.wikipedia.org/wiki/Super-puff
- https://en.wikipedia.org/wiki/Iron_planet
- https://en.wikipedia.org/wiki/Circumbinary_planet
- https://www.planetary.org/articles/rings-of-the-solar-system (read)
- https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html , jupringfact.html, uranringfact.html, nepringfact.html (read)
- https://arxiv.org/abs/1112.3305 (planetary rings, Tiscareno; read in part)
- https://arxiv.org/abs/1104.3863 (warm giant rings; abstract read)
- https://arxiv.org/pdf/1005.3084 (giants by star mass, within 2.5 AU; abstract and method read)
- https://arxiv.org/abs/2105.11584 (giants by distance from the star, Fulton et al. 2021; read in part)
- https://arxiv.org/pdf/1706.06204 (spacing and sizes; search summary only)
- https://arxiv.org/pdf/1501.01623 (small planets round M stars; search summary only)
- https://arxiv.org/pdf/1801.08543 (sub-Neptunes, Winn 2018; sections 1 to 5 read)
- https://arxiv.org/abs/1703.10375 (radius gap, Fulton et al. 2017; all but the interpretation section read)
- https://arxiv.org/abs/1603.08614 (mass and radius, Chen & Kipping 2017; Table 1 and sections IV to VI read)
- https://arxiv.org/abs/1105.4616 (large moons of rocky planets; abstract read)
- https://www.nature.com/articles/nature04860.pdf (giant moon systems; search summary only)
- https://www.cambridge.org/core/journals/international-journal-of-astrobiology/article/abs/longevity-of-moons-around-habitable-planets/1F08D00B87F4C1282A0C7369B1961318 (moon lifetimes; search summary only)
- https://eos.org/geofizz/oddballs-of-the-exoplanet-realm
- https://arxiv.org/abs/astro-ph/9409051 (natural wormholes, Cramer et al. 1995; abstract read in part)
- https://arxiv.org/abs/0809.0907 (traversable wormholes, Visser 1989; abstract read in part)
- https://academic.oup.com/mnras/article/480/3/3942/5066191 (white dwarfs within 20 pc; search summary only)
- https://arxiv.org/pdf/1007.0414 (multiplicity of Sun-like stars; search summary only)
- https://arxiv.org/abs/2312.03639 (census within 20 pc, star to brown dwarf ratio; abstract read)

These are summaries. Each world's own rules need a primary source when they are written.
