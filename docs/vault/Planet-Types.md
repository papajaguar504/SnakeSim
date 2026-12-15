# Planet types (draft for the Commander to mark up)
2026-12-12. Written for generator v2: planet numbers, spacing, sizes and the habitable zone changed in v3 (2026-12-13). Elsewhere it describes today's generator; the rules for new systems are in Generation-Rules.md. Built in generator v2, now v3 (`space/core/planets.js`, `space/core/system.js`); the Commander can still change any of it. Rule: **everything flows from the star type.**

Marks: **[S]** from a source below, **[C]** calculated here from a source, **[K]** Claude's general knowledge (not checked this session), **[G]** a game choice, open to change.

## 1. The stars
1 AU = the Earth to Sun distance.

| Star | Typical | Mass (Sun = 1) | Size (Sun = 1) | Brightness (Sun = 1) | Habitable zone, AU | Snow line, AU |
|---|---|---|---|---|---|---|
| M red dwarf | M3 | 0.37 | 0.36 | 0.016 | 0.12 to 0.21 | 0.34 |
| K orange dwarf | K2 | 0.82 | 0.78 | 0.37 | 0.6 to 1.0 | 1.6 |
| G yellow dwarf | G2 | 1.00 | 1.01 | 1.0 | 0.95 to 1.7 | 2.7 |
| F yellow-white | F5 | 1.33 | 1.47 | 3.6 | 1.8 to 3.2 | 5.1 |
| A white | A5 | 1.88 | 1.79 | 12 | 3.3 to 5.9 | 9.5 |

- Mass, size and brightness: **[S]** Mamajek table.
- Habitable zone (liquid water possible) and snow line (beyond it water is ice): **[C]** both scaled by the square root of brightness. This is a simplification.
- A stars live only about a billion years, so their systems are young. **[K]**

The game uses these values since generator v2.

## 2. Planet types
Commander (2026-12-12): many distinct types, each with its own resources, all driven by the star type, fixed when the system is generated from its seed. Includes a game-only Utopia world.

"Zone": HZ is the habitable zone, and the snow line is where water turns to ice. Both move with the star.

| Type | What it is | Zone | Main resources [G] | Large moons [G] |
|---|---|---|---|---|
| Lava | molten surface | very close to the star | metals, rare metals | 0 |
| Barren rock | dead, airless rock | inside the snow line | metals, silicates | 0 to 1 |
| Toxic | thick poison air, like Venus | inner edge of HZ and just inside | chemicals, silicates | 0 |
| Desert | dry, thin air, like Mars | HZ and just outside | silicates, metals | 0 to 2 (small) |
| Temperate | Earth-like | HZ | food, water, metals | 0 to 1 |
| Jungle | warm, wet, thick life | warm side of HZ | food, organic compounds, water | 0 to 1 |
| Ocean | water world | HZ | water, food | 0 to 1 |
| Utopia | game invention: everything | HZ only, very rare | all of them | 1 to 2 |
| Barren ice | frozen, airless | beyond the snow line | water, gas fuel | 0 to 1 |
| Ice giant | cold, thick gas and ices | beyond the snow line | gas fuel, chemicals, water | 2 to 5 |
| Gas giant | hydrogen and helium | near or beyond the snow line; rarely migrated close in ("hot", no moons) | gas fuel, exotics | 3 to 6 |

- Sizes: rocky types about 0.4 to 2 Earths, ocean up to 3, ice giants about 4, gas giants about 7 to 12, following their mass (Generation-Rules.md). **[K]**
- Where lava, desert, toxic and ice worlds sit follows temperature. **[K]** Jungle and Utopia are game types. **[G]**
- Moons of giants are ice-rich, with inner ones rockier; Uranus's are about half rock and half ice. **[S]** Large moons of rocky planets mostly come from giant impacts, and are not the normal case. **[S]** Small captured rocks are not counted. **[K]**
- A moon gets a type too: barren rock, barren ice, or lava (like Jupiter's Io). **[K]**
- For comparison, EVE has eight types with resources (barren, gas, ice, lava, oceanic, plasma, storm, temperate) and a shattered type without. **[S]** Our types and resources are our own.

## Resources (draft) [G]
Metals, rare metals, silicates, water, food, organic compounds, chemicals, gas fuel, exotics. Asteroid belts would add metals and rare metals.

## Seeds
The star type and every planet, moon and resource come from the seed. The same seed gives the same system on every visit, on the same generator version. **[K, how the code works today]** A system does not need every type; the galaxy as a whole does. **[G]**

## 3. How common, by star
**Living and special worlds, by star [G]:**

| | M | K | G | F | A |
|---|---|---|---|---|---|
| Temperate | rare (one face always to the star) | common | common | some | very rare (young system) |
| Jungle | very rare | some | some | rare | none |
| Ocean | some | some | some | some | rare |
| Utopia | none | very rare | very rare | extremely rare | none |

The other types follow from the zones and these physics trends:

| | M | K | G | F | A |
|---|---|---|---|---|---|
| Small planets (1 to 4 Earths) | very many | many | medium | fewer | unknown |
| Gas giants | rare | low | medium | higher | highest |
| Cold debris belt found | about 2% | about 13% | about 14% | about 24% | about 25 to 33% |

- Small planets: about twice as common around M as around G, about three times as around F. **[S]** For A stars the surveys say little, so it is a **[G]** choice.
- Gas giants: more common the heavier the star. **[S]**
- Debris belts: **[S]**, but these are detections of dusty outer belts. M-star belts are hard to see, and corrected figures are higher. It is not a count of asteroid belts like ours.
- Asteroid belts are thought to sit near the snow line, just inside a giant planet. **[S]** So: a giant beyond the snow line means a belt inside it. **[G]** To get "most systems have a belt", the game would also give some systems without giants a belt. **[G]**

## 4. Moons depend on where the planet is
- A planet can only hold moons within about half its "Hill sphere", the region where its gravity beats the star's. **[S]**
- Hill sphere = planet's distance from the star × cube root of (planet mass ÷ 3 × star mass). **[K]**
- So a planet close to its star keeps few or no moons. Around M stars, where everything is close in, moons should be rare. **[S] for the stability limit, [C] for the rest**
- This comes on top of the moon spacing rule in System-Concepts.md: moons that do not fit inside the limit are not created.

## Not settled
1. Real distances cannot fit the game, so they need one compression rule that keeps the order and the proportions by star.
2. Game sizes of stars and planets (today compressed) need the same treatment.
3. The moon counts above are large moons only, chosen for play.

## Sources
- Stars: https://www.pas.rochester.edu/~emamajek/EEM_dwarf_UBVIJHK_colors_Teff.txt (version 2022.04.16)
- Habitable zone: https://arxiv.org/abs/1301.6674
- Small planets by star: https://arxiv.org/abs/1406.7356
- Giants by star: https://arxiv.org/html/1805.00023v2
- Debris discs: https://arxiv.org/html/1803.00072 , https://arxiv.org/pdf/2502.03584
- Asteroid belts: https://arxiv.org/pdf/1211.0023
- EVE planet types: https://wiki.eveuniversity.org/Planet
- Moons: https://arxiv.org/pdf/2311.05390 , https://arxiv.org/html/1405.1455 , https://en.wikipedia.org/wiki/Icy_moon
- Moon stability: https://arxiv.org/pdf/0806.2882
