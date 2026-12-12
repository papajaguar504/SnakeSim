# Planet types (draft for the Commander to mark up)
2026-12-12. Concept only, nothing built. Rule: **everything flows from the star type.**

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

**The game today is far off:** it gives brightness 0.5 to 1.8 across these five. The real spread is about 0.016 to 12.

## 2. Planet types
"Zone" is relative to the habitable zone (HZ) and snow line, so it moves with the star by itself.

| Type | Forms | Size (Earth = 1) | Large moons [G] | Moon makeup |
|---|---|---|---|---|
| Scorched rock | well inside HZ | 0.4 to 1.5 | 0 | none |
| Rocky | inside the snow line | 0.5 to 1.5 | 0 to 1 | rock (from a giant impact) |
| Super-Earth | inside the snow line | 1.5 to 2 | 0 to 1 | rock |
| Ocean or temperate | in HZ | 0.8 to 2 | 0 to 1 | rock |
| Sub-Neptune | anywhere, often close in | 2 to 4 | 0 to 2 | rock and ice |
| Ice giant | beyond the snow line | about 4 | 2 to 5 | about half rock, half ice |
| Gas giant | near or beyond the snow line | 9 to 12 | 3 to 6 | ice-rich; inner ones rockier |
| Hot Jupiter (rare) | migrated close to the star | 10 to 14 | 0 | stripped |
| Frozen dwarf | outer edge | under 0.5 | 0 to 1 | ice and rock |

- Size ranges: **[K]**.
- Moon makeup: regular moons of giants are ice-rich, with the inner ones rockier; Uranus's are about half rock and half ice. **[S]** Large moons of rocky planets mostly come from giant impacts, and are not the normal case. **[S]**
- Small captured rocks can orbit any planet (like the Mars moons) and are not counted above. **[K]**

## 3. How common, by star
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
- Moons: https://arxiv.org/pdf/2311.05390 , https://arxiv.org/html/1405.1455 , https://en.wikipedia.org/wiki/Icy_moon
- Moon stability: https://arxiv.org/pdf/0806.2882
