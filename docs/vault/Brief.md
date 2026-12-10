# SnakeSim: Brief

**Status:** Concept set by the Commander on 2026-12-04, with volume and turn-based decided the same day. Code is still the original spherical Snake game (surface movement, real-time). No new game code written yet.

## Links
- Spec (first draft): [[01-Projects/SnakeSim/Spec|Spec]]
- Open questions: [[01-Projects/SnakeSim/Open-Questions|Open-Questions]]
- Roadmap (proposal only): [[01-Projects/SnakeSim/Roadmap|Roadmap]]
- Code notes (how the spherical physics works today): [[01-Projects/SnakeSim/Code-Notes|Code-Notes]]
- Repo list: [[05-Reference/Repos|Repos]]

## What it is
SnakeSim began as a 3D spherical version of Snake: a snake crawls over the surface of a sphere, eats pellets, grows, and dies if it hits itself. The Commander forked it because he likes how its spherical movement feels.

## Vision (the Commander's words, 2026-12-04)
"It began as just a 3D spherical version of Snake. We are going to need to keep the core spherical physics of that idea and change it to where the player is, instead, flying through space and fighting alien spaceships and discovering new planets and making colonies. Like a kind of throwback to that old game on PC in the 90s, Master of Orion 2. I used to love that game. But I really like the physics of how that SnakeSim spherical model worked. So, we may want to massively scale that sense of sphere up, so the player is flying around a huge, enormous spherical space. We can drill down into that later in the specifics and physics."

Later the same day, he decided the ship flies through the volume of that sphere, not over its surface, because that is closer to real outer space; and that the game is turn-based, because that is easier to develop.

In plain words: keep the sphere-movement feel, generalize it so the player flies a ship through the volume of a huge sphere, and fill that space with alien ships, undiscovered planets and colonies to found. Play is turn-based, in the spirit of Master of Orion 2.

## Inspiration: Master of Orion 2
Master of Orion II: Battle at Antares (Simtex, MicroProse, 1996) is a turn-based space 4X game: explore star systems, colonize planets, research technology, deal with other empires, and fight with ships. Short summary and sources are in the Spec. It is inspiration only. No art, names, text or data from that game will be copied.

## Goals
1. Keep the core spherical physics of the original, generalized from surface movement to flight through the volume of the sphere.
2. Scale that sphere up into a huge space the player flies through.
3. The player flies a ship, not a snake.
4. Alien spaceships to fight.
5. New planets to discover.
6. Colonies to found.
7. A feel in the spirit of Master of Orion 2.
8. The game is turn-based.

How deep the colony side goes, and the other open design questions, are in Open-Questions.

## Current state of the code
- The repo is a working browser game: plain HTML + JavaScript (`index.html`, `snake.js`) drawn on a 2D canvas. No build step, no dependencies in the files read.
- Core model, in one paragraph: everything is a unit vector on a sphere. The head stays fixed at the centre of the screen and the whole world is rotated around it each tick. Steering changes a heading angle; movement is three rotations (rotate Z, rotate Y, rotate Z back). Full detail: Code-Notes. This is still a surface model; it must be generalized for volume flight (Spec D10).
- Upstream tracking was removed on 2026-12-04 in commit `a5e2ea7` (pushed directly to master): Google Analytics, reCAPTCHA, and server leaderboard calls are gone from `index.html`, `leaderboard.js` and `leaderboard/submit.php`. `leaderboard.js` still keeps a local high score in the browser. The unused PHP files in `leaderboard/` remain in the tree; `submit.php` now only replies that the leaderboard is disabled.
- The fork has the Commander's two colour commits from 2026-03-26 ("red" and "more red") and the tracking-removal commit `a5e2ea7` (2026-12-04) on top of upstream.
- Known upstream rough edge: `index.html` contains leftover merge-conflict markers near the end of the file.
- `README.md` is the original two lines plus the gameplay GIF. No project docs live in the repo.

## Repo
- Repo URL: https://github.com/papajaguar504/SnakeSim (public)
- Fork of: https://github.com/kevinAlbs/SphericalSnake (Kevin Albertson, MIT licence, "Copyright (c) 2026 Kevin Albertson"). Original game: https://kevinalbs.com/spherical_snake
- Owner type: personal (papajaguar504 is a GitHub User, not an organization)
- Default branch: master
- Local path: none recorded
- Branch protection on master: no (verified 2026-12-04; GitHub Free, none by choice)
- Date connected: 2026-12-04
- Last verified: 2026-12-04, 5:45 PM CT. Head is `a5e2ea7`, last push 2026-12-04, 5:45 PM CT.
- Notes: THE REPO IS PUBLIC. Anything pushed is visible to anyone. No secrets, keys or private notes go in the repo. The design lives in this vault, the code lives in the repo. Keep the upstream MIT licence and copyright notice when the code is changed.

## Tech / Tools
- Today: plain JavaScript, HTML, 2D canvas. The inherited online leaderboard is disabled.
- Future stack: TBD. See Open-Questions.

## Next Up
1. A small prototype of the ship flying through the volume of the scaled-up sphere, with turn-based movement (Roadmap phase 1 is a proposal only). The open sub-questions in Spec 5.1 should be settled, or tried in the prototype.
2. Commander decides the remaining open questions (scale, what the sphere holds, colonies, combat).

## Open Questions
The full list is in [[01-Projects/SnakeSim/Open-Questions|Open-Questions]]. Volume vs surface, and turn-based vs real-time, are decided. The big ones still open:
- How the volume physics and camera work (the sub-questions under Spec 5.1).
- How deep is the colony and economy side?
- Stay with plain JavaScript and canvas, or move to WebGL / a game library?
- Keep the repo public?

## Rules
- Git: commit and push directly to the default branch (master for this repo). No branches or pull requests. Pushing is part of any code order and needs no extra step (Commander's order, 2026-12-04).
- No force-push or history rewrites (same as the other project Briefs).
- Report before spending money.
- Report before deleting anything or doing anything that can't be undone.
- The repo is public: nothing private goes into it.
- Personal project only.
