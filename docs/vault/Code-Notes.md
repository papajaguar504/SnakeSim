# SnakeSim: Code Notes

Snapshot of how the spherical model works in the repo as of master `a5e2ea7` (re-read 2026-12-04, read-only; commit confirmed as current master). This describes the code. It is not a design. Files: `snake.js` (406 lines, unchanged in a5e2ea7), `index.html`, `leaderboard.js`, `notes.md`. The PHP files in `leaderboard/` were listed; `submit.php` is now a stub.

## File map
| File | What it does |
| --- | --- |
| `index.html` | Page, CSS, one 1078x1080 canvas, on-screen left/right buttons, pellet slider, score box. Loads `leaderboard.js` then `snake.js`. Ends with leftover merge-conflict markers (see below). |
| `snake.js` | The whole game: state, input, update loop, rotation maths, collision, drawing. |
| `leaderboard.js` | Local best score in `localStorage` only. No online submit, no reCAPTCHA. |
| `leaderboard/` | `index.php`, `submit.php` (stub: returns "Leaderboard disabled" and exits), `secrets.php.example`. Unused leftover. Deletion needs Commander yes. |
| `notes.md` | Author's note on the rotation trick (below). |
| `README.md`, `LICENSE`, `gameplay.gif`, `favicon.png`, `left.png`, `right.png`, `.gitignore` | Docs, MIT licence, art. The README is still the upstream short note (play link to kevinalbs.com); a project README note is still outstanding. |

## The model
1. **Coordinates.** A position is a unit vector `{x, y, z}` on a sphere of radius 1. `pointFromSpherical(theta, phi)` builds one from two angles. There is no separate "latitude/longitude" state for the snake. Only unit vectors.
2. **The world moves, not the player.** The head sits at `(0, 0, -1)`, the point nearest the viewer, and stays there. Each tick the whole world (grid dots, pellets, snake nodes) is rotated the opposite way. This is why the sphere appears to roll under the snake.
3. **Heading.** One variable, `direction`, is the screen-space heading angle in radians. Left/right keys or buttons change it by 0.08 rad per tick (`update`). The white line in `render` shows it.
4. **Moving along the sphere.** Moving a point along a great circle in direction `a` by angle `v` is three rotations: `rotateZ(-a)`, `rotateY(v)`, `rotateZ(a)` (spin the heading onto a fixed axis, rotate, spin back). `notes.md` describes the same idea. `rotateZ` and `rotateY` are hand-written 2x2 rotations applied to the unit vectors. If no point is passed, they rotate every point in the game (`allPoints()`).
5. **Speed.** `snakeVelocity = NODE_ANGLE * 2 / (NODE_QUEUE_SIZE + 1)`, times 1.75 while space is held. `NODE_ANGLE` is 1 degree, `NODE_QUEUE_SIZE` is 9, so the snake moves 0.2 degrees per tick. A fixed 15 ms timestep with an accumulator runs the physics (at most 4 steps per frame, so slow machines slow the game down instead of jumping).
6. **The tail.** Each node keeps a queue of its last 9 positions. Node `i` takes its next position from the oldest entry of the node ahead of it (`applySnakeRotation`). So the body follows the head's exact path, 2 degrees apart per node.
7. **Collision.** Straight-line (chord) distance between two unit vectors, compared with `collisionDistance = 2 * sin(NODE_ANGLE)` (`collision`, `checkCollisions`). Head vs node 2 and beyond means game over. Head vs a pellet means: new random pellet, add a node, score +1. The pellet count is a slider from 1 to 1000.
8. **Rendering.** 2D canvas, hand-written perspective projection (`drawPoint`). The sphere centre is pushed to `z = 2`, x and y are divided by depth and scaled by `focalLength`, dot size scales with depth and opacity fades with depth. A 30 x 30 lattice of 900 dots is the "globe". The outline circle radius `0.58 * focalLength` was "determined experimentally" according to a TODO in the code. Both hemispheres are drawn, the far side is just fainter.
9. **Scaling the sphere.** The author's own comment on `NODE_ANGLE` says it was "reduced by 3x to make the playable sphere diameter 3x larger". So the sphere is always radius 1 and a "bigger world" means smaller objects (smaller angles). The same trick is the obvious route for a huge space.

## Things to know before scaling up (observations, not decisions)
- Pellet placement draws `theta` and `phi` uniformly, which bunches points near the poles. It is not uniform over the sphere.
- Unit vectors are rotated thousands of times and never re-normalized in the code read. Small errors can add up over a long session. Re-normalizing is cheap.
- Every tick builds a new array of all points to rotate them (`allPoints`), twice per tick. Fine for a few hundred objects, wasteful for a large universe.
- The model is a 2D surface. Objects cannot be "above" or "below" the sphere. Whether that is kept is still open (see Backlog.md).
- Fixed constants in one file (no config, no modules, no tests).
- Steering is one heading angle at constant speed, like a car on a globe. A ship with thrust or drift would need a velocity vector instead.

## Tracking and leftovers (as of a5e2ea7)
- Removed in a5e2ea7 (2026-12-04): the Google Analytics tag and reCAPTCHA script in `index.html`, the online score-submit UI, and all reCAPTCHA and `leaderboard/submit.php` calls in `leaderboard.js`. Local best score is still stored in `localStorage` and shown on the page.
- `leaderboard/submit.php` is now a stub that returns "Leaderboard disabled" and exits. `index.php` and `secrets.php.example` remain. The folder is unused by the game. Deletion needs Commander yes.
- `index.html` still ends with leftover merge-conflict markers (`<<<<<<< HEAD`, `=======`, `>>>>>>> cf1d1fb (rollback)`) that show as stray text.
