# SnakeSim: Spec

**Status:** updated 2026-12-13. Only the Commander's decisions are recorded as decided. Older versions are in git history.

## 1. Purpose
A real-time space game of exploration, factions and colonies, grown from a fork of kevinAlbs/SphericalSnake.

## 2. Decided (Commander)
- D1 to D9 (2026-12-04): fly a ship through the volume of a huge space; fight alien ships; discover planets; found colonies; a throwback to Master of Orion 2; commit and push to master.
- D10 (2026-12-04): the ship flies through the volume of space. Built.
- D11 (2026-12-04): turn-based. **Replaced 2026-12-11: real-time.**
- D12 (2026-12-12): everything rests on real science; departures are approved and recorded.
- D13 (2026-12-13): the game goes beyond one star system, to many generated systems.
- D14 (2026-12-13): five factions; the player joins one (Factions.md).
- D15 (2026-12-13): generation rules are canon, settled before systems are generated (Generation-Rules.md).
- D16 (2026-12-13): rare worlds are hidden until scanned, and claimed after a choice (Anomaly-Spec.md).

## 3. What the code does today
See Code-Notes.md.

## 4. Master of Orion 2: reference for inspiration only
Facts about the inspiration game, from public sources. Not requirements.
- Turn-based space 4X (explore, expand, exploit, exterminate), published by MicroProse in 1996. Source: Wikipedia, "Master of Orion II: Battle at Antares".
- Six pillars: colonization, economy, science, diplomacy, espionage, war. Source: gamer.ru game description, and the original manual.
- Star systems can hold several planets, and food is part of the economy. Source: Wikipedia.
- Colonies get population assigned to food, industry and research. Source: StrategyWiki gameplay page, original manual.
- Research is in eight categories (Construction, Power, Chemistry, Sociology, Computers, Biology, Physics, Force Fields). Source: official game manual, section 7.
- Ships are designed and refitted as tech improves. Combat is tactical or automatic, in orbit over a planet or at a system's edge. Ships move and fire individually. Source: StrategyWiki gameplay page.
- Victory by conquest, by being elected leader of the galaxy, or by assaulting the Antaran homeworld. The Antarans send raids against players. Source: Wikipedia.
Links:
- https://en.wikipedia.org/wiki/Master_of_Orion_II:_Battle_at_Antares
- https://strategywiki.org/wiki/Master_of_Orion_II:_Battle_at_Antares/Gameplay
- https://moo2mod.com/patch/GAME_MANUAL.PDF
- https://www.gamer.ru/en/games/master-of-orion-ii-battle-at-antares/info

## 5. Design areas
- Space model, scale, flight and time: decided and built (Code-Notes.md, CONTROLS.md).
- Planets and stars: being decided (Generation-Rules.md).
- Factions: decided in outline (Factions.md).
- Discovery: decided in outline (Anomaly-Spec.md).
- Open: combat, colonies, resources and research, goal and win conditions, ship design, saves, platforms. Questions in Backlog.md.
- Tech: three.js, no build step.

## 6. Constraints (facts)
- The fork keeps the upstream MIT licence. The copyright notice "Copyright (c) 2026 Kevin Albertson" must stay with the inherited code.
- The repo is public. Nothing private goes in it.
- Master of Orion 2 is someone else's game. Use it as inspiration only. No assets, names, text or tables copied.
- Personal project.

## 7. Build rules
- Code changes follow the standing Git rule: direct push to master, no branches or PRs.
- Design decisions are recorded here only after the Commander says so. Anything proposed is labelled PROPOSAL.

## 8. Phases
See Roadmap.md.
