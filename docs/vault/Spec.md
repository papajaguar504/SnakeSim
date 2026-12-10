# SnakeSim: Spec

**Status:** FIRST DRAFT, updated 2026-12-04. Section 2 is decided. Everything marked TBD is open. Nothing here is invented as a decision.

## 1. Purpose
Turn the spherical Snake game (fork of kevinAlbs/SphericalSnake) into a space game in the spirit of Master of Orion 2. Keep the core spherical physics, generalized so the player flies through the volume of a huge sphere. The game is turn-based. The player flies a ship, fights alien ships, discovers planets and founds colonies.

## 2. Decided (Commander, 2026-12-04)
These come from the Commander's own words and nothing else.
- D1. Keep the core spherical physics of the original game.
- D2. Scale the sense of sphere up massively, so the player flies around a huge, enormous spherical space.
- D3. The player flies through space in a ship. The snake is gone as the player character.
- D4. The player fights alien spaceships.
- D5. The player discovers new planets.
- D6. The player makes colonies.
- D7. The feel is a throwback to Master of Orion 2 (1990s PC game).
- D8. Specifics and physics are to be worked out later, together.
- D9. Git: direct commit and push to master, no branches or PRs (standing rule, 2026-12-04).
- D10. The ship flies through the VOLUME of the sphere, not over its surface. Commander's reason, 2026-12-04: it is closer to real outer space. The current code only moves points on the skin of a sphere, so that surface model must be generalized to 3D movement inside the sphere. How that generalization works is not decided; the open sub-questions are under 5.1.
- D11. The game is turn-based. Commander's reason, 2026-12-04: it is easier to develop. What a turn contains, and how combat is resolved, is still TBD (see 5.6).

## 3. What the code does today (facts)
Summary only. Details and file references are in [[01-Projects/SnakeSim/Code-Notes|Code-Notes]].
- Unit vectors on a radius-1 sphere. The head is fixed at screen centre, the world rotates around it.
- Movement is rotate Z, rotate Y, rotate Z back, once per fixed 15 ms tick.
- Steering is a heading angle changed by 0.08 rad per tick. Speed is constant (1.75x while space is held).
- Collision is chord distance between unit vectors.
- Drawing is a hand-written perspective projection on a 2D canvas.
- Scale is changed by changing object angles, not the radius.
This is a surface model. Under D10 it must be generalized. Which details are kept is TBD, see section 5.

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

## 5. TBD design areas
Each is open except where a decision is noted. The questions behind them are in [[01-Projects/SnakeSim/Backlog|Backlog]].
- 5.1 Space model: decided (D10). The ship flies through the volume of the sphere. Open sub-questions:
  - How is a position inside the ball stored (for example, ordinary x,y,z with a radius limit)?
  - What happens when a ship reaches the outer boundary?
  - How is the camera set: follow the ship inside the volume, or still show the whole sphere?
  - How is the original rotation-on-a-sphere maths kept or extended, so D1 and D10 both hold?
  - Do planets and stars sit anywhere in the volume, or on some inner surface or layer?
- 5.2 Scale: how big, and how it is shown (zoom, layers, nested spheres). TBD.
- 5.3 Time model: decided (D11). The game is turn-based. What a turn consists of is still TBD.
- 5.4 Ship: handling (steering only or thrust and drift), weapons, ship design or fixed ships. TBD.
- 5.5 Aliens: factions, AI behaviour, diplomacy or only enemies. TBD.
- 5.6 Combat: a tactical screen, automatic resolution, or another turn-based form. TBD. (Real-time dogfights are out, because the game is turn-based.)
- 5.7 Planets: types, how they are discovered, what is on them. TBD.
- 5.8 Colonies: how they are founded, what they produce, how they are managed. TBD.
- 5.9 Tech and economy: research tree, resources, upkeep. TBD.
- 5.10 Goal and win or lose conditions. TBD.
- 5.11 What is kept from Snake (tail, pellets, growth, self-collision). TBD.
- 5.12 Controls and platforms (keyboard, touch, phone). TBD.
- 5.13 Tech stack (plain JS and canvas, WebGL, a game library, TypeScript). TBD.
- 5.14 Saves, hosting, and whether to have a leaderboard of our own later. TBD. The Commander ordered the original author's analytics, reCAPTCHA and server leaderboard calls removed (2026-12-04). Done in commit a5e2ea7.
- 5.15 Art, names, lore, and any link to the Commander's other universes. TBD.

## 6. Constraints (facts)
- The fork keeps the upstream MIT licence. The copyright notice "Copyright (c) 2026 Kevin Albertson" must stay with the inherited code.
- The repo is public. Nothing private goes in it.
- Master of Orion 2 is someone else's game. Use it as inspiration only. No assets, names, text or tables copied.
- Personal project.

## 7. Build rules
- Code changes follow the standing Git rule: direct push to master, no branches or PRs.
- Design decisions are recorded here only after the Commander says so. Anything proposed is labelled PROPOSAL.

## 8. Phases
Not decided. A proposed phase plan is in [[01-Projects/SnakeSim/Roadmap|Roadmap]].
