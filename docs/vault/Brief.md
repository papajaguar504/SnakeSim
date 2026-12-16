# SnakeSim: Brief
Updated 2026-12-13. Older versions are in git history.

## What it is
A browser-based 3D space game about exploration: real-time flight, star systems built on real space science with sci-fi wonder on top, five factions, and rare worlds to discover, scan and claim. Flavour of EVE Online for scale and Master of Orion 2 for planets and colonies; inspiration only, nothing copied.

## Philosophy
Talked through 2026-12-13.

**Decided (Commander)**
- An homage to EVE Online, out of love for it, and not a copy of it. Our own names, art and rules.
- Quick: open it in a browser, fly, zoom around. In spirit closer to the Trade Wars BBS game than to a large online world.
- Its own factions (Factions.md). They matter to the Commander and give the game its identity.

**Proposed (Commander, not yet decided)**
- A persistent galaxy of your own: one is generated, stays as the default and is there every time you come back. A "Generate Galaxy" button replaces it, and the old one is gone. This grew out of a first idea of a rogue-lite, so that the map is not already familiar, unlike the fixed worlds of EVE Online and World of Warcraft.
- The point of coming back is to continue your own galaxy.
- Friends come along in it. For later (Commander, 2026-12-13): nothing is to be designed for it now.

**Decided (Commander, 2026-12-15)**
- The galaxy holds 8,000 systems at most (about the size of EVE Online, from general knowledge), so discovery lasts a very long time. See Generation-Rules.md.

**Open**
- Whether a game ends (won, lost or reset), and whether anything carries over to the next one.
- Multiplayer: perhaps one day. Nothing is being built for it (Roadmap.md).

## Where it is going
The first stage was one star system to fly around; that is playable. The game is now moving beyond it: many generated systems, a player who belongs to a faction, and discovery that changes the game. See Roadmap.md.

## The Commander's first vision (2026-12-04)
"It began as just a 3D spherical version of Snake. We are going to need to keep the core spherical physics of that idea and change it to where the player is, instead, flying through space and fighting alien spaceships and discovering new planets and making colonies. Like a kind of throwback to that old game on PC in the 90s, Master of Orion 2."

He first chose turn-based play; on 2026-12-11 the game became real-time.

## Today
- Code: `space/` (three.js, no build step). Play: https://papajaguar504.github.io/SnakeSim/space/
- Public repo: https://github.com/papajaguar504/SnakeSim, a fork of https://github.com/kevinAlbs/SphericalSnake (Kevin Albertson, MIT; keep the notice). The original Snake code is in git history only.

## Rules
- Commit and push to master. No force-push or history rewrites.
- Report before spending money or deleting anything.
- Nothing private goes into the repo. Personal project.

## Documents
Index in README.md (this folder).
